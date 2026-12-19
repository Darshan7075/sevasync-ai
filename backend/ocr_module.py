"""
OCR Module for SevaSync AI.
Extracts text from images of paper surveys using Tesseract OCR.
Falls back to basic image analysis if Tesseract is not installed.
"""

import io
from PIL import Image


def extract_text_from_image(image_bytes: bytes) -> str:
    """
    Extract text from an image using Tesseract OCR.
    Falls back to a placeholder if Tesseract is not available.
    """
    try:
        import pytesseract
        image = Image.open(io.BytesIO(image_bytes))

        # Preprocess image for better OCR
        image = image.convert("L")  # Grayscale

        # Extract text
        text = pytesseract.image_to_string(image, lang="eng")
        return text.strip()
    except ImportError:
        return _fallback_extract(image_bytes)
    except Exception as e:
        return f"OCR Error: {str(e)}. Please enter data manually."


def _fallback_extract(image_bytes: bytes) -> str:
    """Fallback when Tesseract is not installed."""
    try:
        image = Image.open(io.BytesIO(image_bytes))
        width, height = image.size
        return (
            f"[Image uploaded: {width}x{height}px] "
            "OCR processing requires Tesseract installation. "
            "Please install Tesseract OCR or enter the data manually."
        )
    except Exception:
        return "Unable to process image. Please enter data manually."
