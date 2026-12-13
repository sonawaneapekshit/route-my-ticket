"""Read one screenshot in memory and return editable English text."""
from importlib.util import find_spec
from io import BytesIO
import subprocess
import sys

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

router = APIRouter()
MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 16_000_000
FORMATS = {"image/png": "PNG", "image/jpeg": "JPEG"}


class ScreenshotError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code


def decode_pixels(data: bytes, expected_format: str) -> bytes:
    try:
        from PIL import Image, ImageOps, UnidentifiedImageError
    except ImportError as exc:
        raise ScreenshotError(503, "ocr_unavailable", "Install the backend screenshot dependencies or type the text.") from exc

    try:
        with Image.open(BytesIO(data), formats=[expected_format]) as image:
            if image.width * image.height > MAX_PIXELS:
                raise ScreenshotError(413, "image_too_large", "Crop the screenshot to 16 megapixels or less.")
            # Decode and send only pixels to OCR. Flatten transparent screenshots on white.
            oriented = ImageOps.exif_transpose(image).convert("RGBA")
            gray = Image.new("L", oriented.size, 255)
            gray.paste(oriented.convert("L"), mask=oriented.getchannel("A"))
            pixels = BytesIO()
            gray.save(pixels, format="PPM")
            return pixels.getvalue()
    except Image.DecompressionBombError as exc:
        raise ScreenshotError(413, "image_too_large", "Crop the screenshot to 16 megapixels or less.") from exc
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        raise ScreenshotError(422, "invalid_image", "Choose a readable PNG or JPEG screenshot.") from exc


def run_reader(command: list[str], pixels: bytes, timeout: int) -> str | None:
    """None means the engine failed. An empty string means it found no text."""
    try:
        result = subprocess.run(command, input=pixels, capture_output=True, timeout=timeout, check=True)
    except (OSError, subprocess.SubprocessError):
        return None
    return result.stdout.decode("utf-8", errors="replace").strip()


def read_text(data: bytes, expected_format: str) -> dict:
    pixels = decode_pixels(data, expected_format)
    primary = run_reader(["tesseract", "stdin", "stdout", "-l", "eng", "--psm", "11"], pixels, 20)
    secondary = None
    if find_spec("rapidocr") is not None:
        secondary = run_reader([sys.executable, "-m", "app.rapid_reader"], pixels, 35)

    if primary and secondary:
        if primary.split() == secondary.split():
            return {"text": primary, "engine": "Tesseract", "comparison": "agree"}
        return {"text": primary, "engine": "Tesseract", "comparison": "differ", "alternate_text": secondary}
    if primary or secondary:
        return {"text": primary or secondary, "engine": "Tesseract" if primary else "RapidOCR", "comparison": "single"}
    if primary == "" or secondary == "":
        raise ScreenshotError(422, "no_text", "No readable text found. Review the image and enter any relevant details.")
    raise ScreenshotError(503, "ocr_unavailable", "Neither reader returned a result. Enter the relevant text or check the backend OCR setup.")


@router.post("/api/screenshot-text")
async def screenshot_text(request: Request):
    mime = request.headers.get("content-type", "").partition(";")[0].strip().lower()
    try:
        if mime not in FORMATS:
            raise ScreenshotError(415, "invalid_format", "Choose a PNG or JPEG screenshot.")
        data = bytearray()
        async for chunk in request.stream():
            if len(data) + len(chunk) > MAX_BYTES:
                raise ScreenshotError(413, "image_too_large", "Choose a screenshot of 5 MiB or less.")
            data.extend(chunk)
        return await run_in_threadpool(read_text, bytes(data), FORMATS[mime])
    except ScreenshotError as exc:
        return JSONResponse(status_code=exc.status, content={"error": {"code": exc.code, "message": str(exc)}})
