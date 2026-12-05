import io
from typing import List, Tuple
import pymupdf
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

MAX_DIMENSION = 2048
JPEG_QUALITY = 95


def optimize_image(image: Image.Image) -> bytes:
    """Optimize image preserving maximum pixel fidelity for needle-punch dots."""
    # Auto-correct phone camera orientation
    image = ImageOps.exif_transpose(image)

    if image.mode in ("RGBA", "P"):
        image = image.convert("RGB")

    width, height = image.size
    # Only downscale if larger than MAX_DIMENSION (never downscale already-small phone images)
    if max(width, height) > MAX_DIMENSION:
        scale = MAX_DIMENSION / float(max(width, height))
        new_size = (int(width * scale), int(height * scale))
        image = image.resize(new_size, Image.Resampling.LANCZOS)

    output = io.BytesIO()
    # Save with high quality (98) and no aggressive subsampling to keep 2-pixel needle dots crisp
    image.save(output, format="JPEG", quality=98, subsampling=0)
    return output.getvalue()


def process_uploaded_file(file_bytes: bytes, filename: str) -> List[Tuple[bytes, str]]:
    """
    Accepts raw file bytes (image or PDF).
    Returns a list of tuples: (optimized_jpeg_bytes, mime_type) for each page.
    """
    lower_filename = filename.lower()
    processed_pages: List[Tuple[bytes, str]] = []

    if lower_filename.endswith(".pdf"):
        # Extract pages using PyMuPDF
        pdf_doc = pymupdf.open(stream=file_bytes, filetype="pdf")
        for page_index in range(len(pdf_doc)):
            page = pdf_doc[page_index]
            # Render page at 2x resolution (~144 dpi) for crisp text
            pix = page.get_pixmap(matrix=pymupdf.Matrix(2.0, 2.0))
            img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            optimized_bytes = optimize_image(img)
            processed_pages.append((optimized_bytes, "image/jpeg"))
        pdf_doc.close()
    else:
        # Standard image (JPEG, PNG, WEBP, etc.)
        img = Image.open(io.BytesIO(file_bytes))
        optimized_bytes = optimize_image(img)
        processed_pages.append((optimized_bytes, "image/jpeg"))

    return processed_pages