"""Contract tests for our translation of a model decision, without model weights."""
import copy
import unittest

from app.model import InputTooLong, PredictionFailed, TicketModel


class FakeAgent:
    def __init__(self, response):
        self.response = response
        self.messages = []

    def predict(self, state, questions):
        self.messages.append(state)
        return copy.deepcopy(self.response)


def response():
    return {
        "answers": {
            "department": {
                "choice": "billing",
                "probabilities": {"billing": 0.8, "technical": 0.15, "sales": 0.05},
                "confidence": 0.6,
                "answer_confidence": 0.7,
            }
        },
        "usage": {"truncated": False},
    }


class TicketModelTests(unittest.TestCase):
    def model(self, raw=None):
        self.agent = FakeAgent(response() if raw is None else raw)
        return TicketModel(self.agent, "test-revision")

    def test_returns_option_probabilities_not_other_confidence_fields(self):
        result = self.model().classify("I was charged twice.")
        self.assertEqual(result["team"], "billing")
        self.assertEqual(result["probabilities"], {"billing": 0.8, "technical": 0.15, "sales": 0.05})
        self.assertEqual(result["model_revision"], "test-revision")
        self.assertGreaterEqual(result["inference_ms"], 0)

    def test_keeps_the_submitted_text_for_inference(self):
        self.model().classify("My upload fails.")
        self.assertEqual(self.agent.messages, ["My upload fails."])

    def test_rejects_truncated_input_instead_of_serving_partial_prediction(self):
        raw = response()
        raw["usage"]["truncated"] = True
        with self.assertRaises(InputTooLong):
            self.model(raw).classify("A very long ticket")

    def test_rejects_incomplete_or_invalid_model_output(self):
        for change in [
            lambda r: r["answers"]["department"].update(choice="other"),
            lambda r: r["answers"]["department"]["probabilities"].pop("sales"),
            lambda r: r["answers"]["department"]["probabilities"].update(sales=float("nan")),
            lambda r: r["answers"]["department"]["probabilities"].update(billing=1.5),
            lambda r: r["answers"]["department"]["probabilities"].update(billing=0.1),
            lambda r: r.pop("usage"),
        ]:
            with self.subTest(change=change):
                raw = response()
                change(raw)
                with self.assertRaises(PredictionFailed):
                    self.model(raw).classify("A ticket")


if __name__ == "__main__":
    unittest.main()
