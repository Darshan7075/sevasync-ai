"""
PDF text extraction for SevaSync AI.

Primary approach:
- Use PyMuPDF (fitz) to extract embedded text from PDFs.

If the PDF is scanned (no embedded text), this returns an empty string.
The caller can decide whether to ask for manual entry or attempt OCR.
"""

from __future__ import annotations


def extract_text_from_pdf(pdf_bytes: bytes, max_chars: int = 20000) -> str:
    try:
        import fitz  # PyMuPDF
    except Exception:
        return "PDF extraction requires PyMuPDF. Please install dependencies or enter data manually."

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        parts = []
        for page in doc:
            txt = page.get_text("text") or ""
            if txt.strip():
                parts.append(txt)
            if sum(len(p) for p in parts) >= max_chars:
                break
        text = "\n".join(parts).strip()
        if len(text) > max_chars:
            text = text[:max_chars].rstrip()
        return text
    except Exception as e:
        return f"PDF Error: {str(e)}. Please enter data manually."

