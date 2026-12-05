import os
from typing import List
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from image_utils import process_uploaded_file
from extractor import extract_passport_data
from schemas import PassportExtractionResponse
from mrz_utils import parse_td3_mrz

load_dotenv()

app = FastAPI(
    title="Passport Extraction AI API",
    description="Extracts biographical, MRZ, supplementary, visas, and stamps from passports using AI.",
    version="1.0.0",
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "passport-extraction-api",
    }


@app.post("/api/extract", response_model=PassportExtractionResponse)
async def extract_passport(files: List[UploadFile] = File(...)):
    """
    Upload one or multiple passport files (Images or PDFs).
    Aggregates all pages (e.g. front bio photo, back address photo, visa pages)
    and sends them into a single unified AI extraction pass.
    """
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded.")

    all_pages = []

    try:
        for file in files:
            filename = file.filename or ""
            extension = os.path.splitext(filename)[1].lower()

            if extension not in ALLOWED_EXTENSIONS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported file format '{extension}' in '{filename}'. Please upload JPG, PNG, WEBP, or PDF.",
                )

            content = await file.read()
            if len(content) == 0:
                continue

            # Convert and optimize page(s)
            pages = process_uploaded_file(content, filename)
            all_pages.extend(pages)

        if not all_pages:
            raise HTTPException(
                status_code=400,
                detail="Could not process any readable pages from the uploaded file(s).",
            )

        # Run multi-page AI extraction
        result = extract_passport_data(all_pages)
        # Automatically parse MRZ and calculate check-digit verifications
        if result.mrz_data and result.mrz_data.raw_line_1 and result.mrz_data.raw_line_2:
            result.mrz_data.parsed = parse_td3_mrz(
                result.mrz_data.raw_line_1, result.mrz_data.raw_line_2
            )
        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Extraction failed: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host=host, port=port, reload=True)

    uvicorn.run("main:app", host=host, port=port, reload=True)