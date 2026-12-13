from importlib.util import find_spec
from io import BytesIO
from itertools import combinations
import shutil
import subprocess
from unittest.mock import patch

import pytest
from PIL import Image, ImageDraw, ImageFont
from pydantic import ValidationError

from app.schemas import ClassifyRequest
from app.screenshots import read_text, ScreenshotError


def screenshot(fmt):
    image = Image.new("RGB", (480, 100), "white")
    ImageDraw.Draw(image).text((20, 20), "ERROR 404", fill="black", font=ImageFont.load_default(size=48))
    data = BytesIO()
    image.save(data, format=fmt)
    return data.getvalue()


def test_independent_ticket_fields():
    fields = {"title": " Receipt ", "message": " Link broken ", "screenshot_text": " Error 404 "}
    for count in (1, 2, 3):
        for keys in combinations(fields, count):
            request = ClassifyRequest(**{key: fields[key] for key in keys})
            assert request.combined_text == "\n\n".join(fields[key].strip() for key in keys)
    with pytest.raises(ValidationError):
        ClassifyRequest(title=" ", screenshot_text="\n")


@pytest.mark.parametrize("fmt", ["PNG", "JPEG"])
def test_image_decoding_and_ocr_handoff(fmt):
    completed = subprocess.CompletedProcess([], 0, stdout=b" ERROR 404\n")
    with patch("app.screenshots.find_spec", return_value=None), patch("app.screenshots.subprocess.run", return_value=completed) as run:
        assert read_text(screenshot(fmt), fmt) == {"text": "ERROR 404", "engine": "Tesseract", "comparison": "single"}
        assert run.call_args.kwargs["input"].startswith(b"P5")
    with pytest.raises(ScreenshotError, match="readable PNG or JPEG"):
        read_text(screenshot(fmt), "JPEG" if fmt == "PNG" else "PNG")


def test_blank_output_and_missing_runtime():
    data = screenshot("PNG")
    with patch("app.screenshots.subprocess.run", return_value=subprocess.CompletedProcess([], 0, stdout=b"\n")):
        with pytest.raises(ScreenshotError, match="No readable text"):
            read_text(data, "PNG")
    with patch("app.screenshots.subprocess.run", side_effect=FileNotFoundError()):
        with pytest.raises(ScreenshotError, match="Neither reader"):
            read_text(data, "PNG")


@pytest.mark.skipif(shutil.which("tesseract") is None, reason="Tesseract CLI is required for real OCR")
@pytest.mark.parametrize("fmt", ["PNG", "JPEG"])
def test_real_ocr(fmt):
    with patch("app.screenshots.find_spec", return_value=None):
        assert "404" in read_text(screenshot(fmt), fmt)["text"]


@pytest.mark.parametrize(("primary", "secondary", "comparison"), [
    ("ERROR 404", "ERROR\n404", "agree"),
    ("ERROR 404", "ERROR 404\nAccount locked", "differ"),
    ("Total $19", "Total $79", "differ"),
    ("Login failed", None, "single"),
    (None, "Download failed", "single"),
    ("", "Download failed", "single"),
])
def test_uses_independent_readings(primary, secondary, comparison):
    with patch("app.screenshots.find_spec", return_value=True), patch(
        "app.screenshots.run_reader", side_effect=[primary, secondary]
    ):
        result = read_text(screenshot("PNG"), "PNG")
    assert result["comparison"] == comparison
    assert result["engine"] == ("Tesseract" if primary else "RapidOCR")
    assert result["text"] == (primary or secondary)
    assert result.get("alternate_text") == (secondary if comparison == "differ" else None)


@pytest.mark.skipif(find_spec("rapidocr") is None, reason="Install the ocr extra to exercise RapidOCR")
def test_real_rapidocr_fallback(monkeypatch, tmp_path):
    # Both subprocess calls are real. Only the absolute Python executable is reachable.
    monkeypatch.setenv("PATH", str(tmp_path))
    result = read_text(screenshot("PNG"), "PNG")
    assert result["engine"] == "RapidOCR"
    assert result["comparison"] == "single"
    assert "404" in result["text"]
