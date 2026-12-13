"""HTTP contract checks use an injected predictor, never the model download."""
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from app.main import create_app
from app.model import InputTooLong, PredictionFailed


class FakeModel:
    model_id = "test-model"
    revision = "test-revision"

    def __init__(self):
        self.failure = None
        self.messages = []

    def classify(self, message):
        self.messages.append(message)
        if self.failure:
            raise self.failure
        return {
            "team": "technical",
            "probabilities": {"billing": 0.1, "technical": 0.85, "sales": 0.05},
            "inference_ms": 12.5,
            "model_id": self.model_id,
            "model_revision": self.revision,
        }


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.model = FakeModel()
        self.loads = 0

        def loader():
            self.loads += 1
            return self.model

        self.client = self.enterContext(TestClient(create_app(model_loader=loader)))

    def test_classifies_trimmed_input_and_reuses_loaded_model(self):
        first = self.client.post("/api/classify", json={"message": "  Upload fails.  "})
        second = self.client.post("/api/classify", json={"message": "Login fails."})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json()["team"], "technical")
        self.assertEqual(first.json()["probabilities"]["technical"], 0.85)
        self.assertEqual(self.model.messages, ["Upload fails.", "Login fails."])
        self.assertEqual(self.loads, 1)
        self.assertEqual(self.client.get("/api/health").json()["model_revision"], "test-revision")

    def test_invalid_requests_do_not_reach_the_predictor(self):
        for body in [{}, {"message": ""}, {"message": " \n "}, {"message": 42}, {"message": None}]:
            with self.subTest(body=body):
                result = self.client.post("/api/classify", json=body)
                self.assertEqual(result.status_code, 422)
                self.assertEqual(result.json()["error"]["code"], "invalid_message")
        self.assertEqual(self.model.messages, [])

    def test_truncation_and_inference_error_preserve_a_working_api(self):
        for failure, status, code in [(InputTooLong(), 422, "input_too_long"), (PredictionFailed(), 500, "prediction_failed")]:
            with self.subTest(failure=failure):
                self.model.failure = failure
                result = self.client.post("/api/classify", json={"message": "A ticket"})
                self.assertEqual(result.status_code, status)
                self.assertEqual(result.json()["error"]["code"], code)
        self.model.failure = None
        self.assertEqual(self.client.post("/api/classify", json={"message": "Try again"}).status_code, 200)

    def test_combines_ticket_fields_for_the_predictor(self):
        result = self.client.post("/api/classify", json={"title": " Receipt ", "screenshot_text": "ERR 404"})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.model.messages, ["Receipt\n\nERR 404"])

    def test_screenshot_route_errors_use_the_api_error_shape(self):
        cases = [
            ({"content-type": "image/gif"}, b"GIF89a", 415, "invalid_format"),
            ({"content-type": "image/png"}, b"x" * (5 * 1024 * 1024 + 1), 413, "image_too_large"),
            ({"content-type": "image/png"}, b"not an image", 422, "invalid_image"),
        ]
        for headers, body, status, code in cases:
            with self.subTest(code=code):
                result = self.client.post("/api/screenshot-text", content=body, headers=headers)
                self.assertEqual(result.status_code, status)
                self.assertEqual(result.json()["error"]["code"], code)
                self.assertTrue(result.json()["error"]["message"])

    def test_screenshot_route_returns_the_reading(self):
        reading = {"text": "ERR 404", "engine": "Tesseract", "comparison": "single"}
        with patch("app.screenshots.read_text", return_value=reading) as read:
            result = self.client.post("/api/screenshot-text", content=b"png", headers={"content-type": "image/png; charset=x"})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json(), reading)
        read.assert_called_once_with(b"png", "PNG")
        self.assertEqual(self.model.messages, [])

    def test_serves_the_teaching_slides_locally(self):
        result = self.client.get("/slides/")
        self.assertEqual(result.status_code, 200)
        self.assertIn("text/html", result.headers["content-type"])


if __name__ == "__main__":
    unittest.main()
