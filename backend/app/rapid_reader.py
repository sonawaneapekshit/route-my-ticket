"""One isolated RapidOCR pass, bounded by the caller's timeout."""
from contextlib import redirect_stdout
import sys


def main():
    # Keep library diagnostics separate from the transcript on stdout.
    with redirect_stdout(sys.stderr):
        import numpy as np
        from PIL import Image
        from rapidocr import RapidOCR

        with Image.open(sys.stdin.buffer, formats=["PPM"]) as image:
            result = RapidOCR()(np.asarray(image.convert("RGB")))
        lines = result.txts or ()
    sys.stdout.buffer.write("\n".join(lines).encode("utf-8"))


if __name__ == "__main__":
    main()
