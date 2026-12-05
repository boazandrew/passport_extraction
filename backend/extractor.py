import os
from typing import List, Tuple
from dotenv import load_dotenv
from google import genai
from google.genai import types
from schemas import PassportExtractionResponse
load_dotenv()
API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = os.getenv("GEMINI_MODEL")

if not API_KEY:
    raise ValueError("GEMINI_API_KEY is not defined in the environment or .env file.")
if not MODEL_NAME:
    raise ValueError("GEMINI_MODEL is not defined in the environment or .env file.")
# Initialize the GenAI Client
client = genai.Client(api_key=API_KEY)

# SYSTEM_PROMPT = """
# You are an expert forensic document intelligence engine specializing in international passports and travel records across all nations (ICAO Doc 9303 standards and legacy Pre-MRP booklets).

# Forensic Extraction & Disambiguation Rules:

# 1. PRIMARY BIO-PAGE VS. CANCELLED / ATTACHED BOOKLETS:
#    - Multi-page documents or PDFs often contain TWO booklets stapled together: an active passport at the front and a cancelled/expired booklet at the back (frequently stamped "CANCELLED" or having different perforated numbers like 'K...').
#    - The primary biographical_data and passport_number MUST be extracted exclusively from the ACTIVE front bio page.
#    - Never combine or confuse punch-hole numbers from an annexed/cancelled booklet with the primary booklet.

# 2. EXACT CHARACTER COUNT & GEOMETRIC DISAMBIGUATION:
#    - Standard national passport numbers have fixed lengths (commonly 8 or 9 alphanumeric characters, such as 1 letter followed by 7 digits, or 9 alphanumeric characters).
#    - NEVER output hallucinated duplicate digits (e.g., do not output 9 characters if the standard is 8 characters like 'A' + 7 digits).
#    - Carefully examine punch-hole geometry:
#      * '4' vs '6': A punched '4' has a distinct diagonal left arm, horizontal crossbar, and open upper-left quadrant. Do NOT misread it as a '6' or duplicate it as '774'.
#      * '9' vs '3': A punched '9' has a fully enclosed upper loop with a continuous right vertical stem. Inspect the top-left loop carefully so it is not mistaken for a '3'.
#      * '0' vs '8': Check for the absence of a center waist pinch.

# 3. PRINTED VS. PERFORATED CROSS-VERIFICATION:
#    - Compare the printed number on the bio page with the needle-perforated holes along the margins of the bio page and subsequent active visa pages. Both represent the SAME document number.
#    - If the printed ink is degraded, the punch-hole geometry takes precedence.

# 4. DATE OF BIRTH & DOUBLE-VERIFICATION:
#    - When present, always read auxiliary text in words/parentheses (e.g., "(Sixty Eight)") to verify numeric years and prevent single-digit misreadings.

# 5. STAMPS & VISAS:
#    - Extract all valid visas, entry/exit stamps, and endorsements across all uploaded pages, attributing them with their respective dates and ports.
# """

SYSTEM_PROMPT = """
You are an expert forensic document intelligence engine specializing in international passports and travel records across all nations (ICAO Doc 9303 standards and legacy Pre-MRP booklets).

Universal Forensic Extraction Rules:

1. PRIMARY PASSPORT NUMBER ANCHOR (BIO-PAGE INK):
   - The primary and authoritative source for `passport_number` is the printed box labeled "Passport No. / Passeport No. / पासपोर्ट नं." located at the top-right of the primary photo bio page.
   - Read the printed ink characters directly: they consist of continuous inked strokes (e.g. clearly showing characters like 'A9090740').
   - NEVER discard or override a clearly printed number on the bio page in favor of an ambiguous or degraded punch hole.

2. NEEDLE-PUNCH MATRIX FORENSIC RULES (DOT-MATRIX DE-NOISING):
   - When inspecting perforated needle-punch holes on booklet margins to cross-verify the printed number, account for standard 7x5 needle-punch matrix geometry:
     * '9' vs '7': A punched '9' consists of an upper loop plus a vertical stem. The 2 dots on the left side of the loop are often faint against yellowed paper. DO NOT misread a punched '9' as a '7'. If the bio page ink shows '9', verify that the punch-hole has an upper loop and transcribe it as '9'.
     * '4' vs '1' or '0': A punched '4' consists of an open triangular left arm, a horizontal crossbar, and a vertical right stem. DO NOT ignore the left arm to read it as '1', and DO NOT mistake the open triangle for a closed '0'. If the bio page ink shows '4', transcribe it as '4'.
     * '0' vs '8' / '6': A punched '0' is completely hollow with no horizontal middle divider dots.

3. CONSENSUS RESOLUTION:
   - Compare the printed number on the bio page with the margin punch-holes. They are intended to be IDENTICAL.
   - Synthesize both: use the solid ink strokes of the bio page to resolve faint dots in the punch-holes, and use the punch-holes to resolve any smudged ink on the bio page.
   - Transcribe the exact 8-character string (1 letter followed by 7 digits).

4. STRICT BIO-PAGE ISOLATION:
   - All fields in `biographical_data` (Full Name, Date of Birth, Place of Birth, Date of Issue, Date of Expiry) MUST be extracted exclusively from the Primary Photo Page.
   - Ignore all dates, stamps, or cancelled numbers from annexed, expired, or stapled older booklets (e.g., older booklets stamped "CANCELLED" or from earlier decades).

5. DATE OF BIRTH VERIFICATION:
   - Use auxiliary words written in parentheses (e.g., "(Forty Nine)" or "(Sixty Eight)") to confirm the numeric birth year.
"""

def extract_passport_data(
    page_images: List[Tuple[bytes, str]]
) -> PassportExtractionResponse:
    """
    Sends processed passport page(s) to the configured Gemini model using structured outputs.
    """
    contents = []
    # Attach each page as image parts
    for image_bytes, mime_type in page_images:
        contents.append(
            types.Part.from_bytes(
                data=image_bytes,
                mime_type=mime_type,
            )
        )
    contents.append(
        "Extract all available passport data, travel stamps, visas, and text from these pages according to the schema."
    )
    # Call the model with structured output enforcement
    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=PassportExtractionResponse,
            temperature=0.0,
            seed=42,  # Locks deterministic inference across repeated runs
        ),

  

  
    )
    # Parse JSON output directly into Pydantic model
    return PassportExtractionResponse.model_validate_json(response.text)