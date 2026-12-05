from typing import List, Optional
from pydantic import BaseModel, Field


class BiographicalData(BaseModel):
    passport_type: Optional[str] = Field(
        None, description="Document type identifier, e.g., P, PO, PD"
    )
    country_code: Optional[str] = Field(
        None, description="3-letter ISO issuing country code, e.g., USA, GBR, IND"
    )
    issuing_country: Optional[str] = Field(
        None, description="Full issuing country name"
    )
    passport_number: Optional[str] = Field(
        None, description="Unique passport or booklet document number"
    )
    surname: Optional[str] = Field(
        None, description="Primary family name or surname"
    )
    given_names: Optional[str] = Field(
        None, description="Given names, first name, and middle names"
    )
    nationality: Optional[str] = Field(
        None, description="Nationality of the passport holder"
    )
    date_of_birth: Optional[str] = Field(
        None, description="Date of birth in YYYY-MM-DD format if readable, else as printed"
    )
    place_of_birth: Optional[str] = Field(
        None, description="City, state, or country of birth"
    )
    sex: Optional[str] = Field(
        None, description="Sex / Gender designation: M, F, or X"
    )
    date_of_issue: Optional[str] = Field(
        None, description="Issue date in YYYY-MM-DD format if readable, else as printed"
    )
    date_of_expiry: Optional[str] = Field(
        None, description="Expiration date in YYYY-MM-DD format if readable, else as printed"
    )
    issuing_authority: Optional[str] = Field(
        None, description="Authority or office that issued the passport"
    )
    national_id_number: Optional[str] = Field(
        None, description="Personal identification number or national ID if present"
    )
    perforated_passport_number: Optional[str] = Field(
        None, description="Passport number read from needle/laser punch-hole perforations on margins or visa pages"
    )
    dob_in_words: Optional[str] = Field(
        None, description="Date of birth year or date written in words, e.g. '(Sixty Eight)'"
    )
    passport_era: Optional[str] = Field(
        None, description="Document generation: 'Pre-MRP (Old Handwritten/Dot-Matrix)', 'MRP (Machine Readable)', or 'e-Passport'"
    )


class ParsedMRZ(BaseModel):
    document_type: Optional[str] = Field(None, description="Document code, e.g., 'P' for passport")
    issuing_country: Optional[str] = Field(None, description="3-letter issuing country code, e.g., 'USA', 'IND'")
    surname: Optional[str] = Field(None, description="Primary identifier / Surname from MRZ")
    given_names: Optional[str] = Field(None, description="Secondary identifier / Given names from MRZ")
    document_number: Optional[str] = Field(None, description="Passport document number")
    document_number_check_digit: Optional[str] = Field(None, description="Check digit for document number")
    document_number_valid: Optional[bool] = Field(None, description="True if document number check digit matches")
    nationality: Optional[str] = Field(None, description="3-letter nationality code")
    date_of_birth: Optional[str] = Field(None, description="Date of birth in YYYY-MM-DD format parsed from MRZ")
    dob_check_digit: Optional[str] = Field(None, description="Check digit for date of birth")
    dob_valid: Optional[bool] = Field(None, description="True if DOB check digit matches")
    sex: Optional[str] = Field(None, description="Sex indicator: M, F, or X")
    date_of_expiry: Optional[str] = Field(None, description="Expiry date in YYYY-MM-DD format parsed from MRZ")
    expiry_check_digit: Optional[str] = Field(None, description="Check digit for expiry date")
    expiry_valid: Optional[bool] = Field(None, description="True if expiry check digit matches")
    optional_data: Optional[str] = Field(None, description="Personal identification number or optional data")
    overall_check_digit: Optional[str] = Field(None, description="Composite check digit")
    overall_valid: Optional[bool] = Field(None, description="True if overall composite check digit matches")


class MRZData(BaseModel):
    raw_line_1: Optional[str] = Field(
        None, description="First line of Machine Readable Zone (44 characters for TD3)"
    )
    raw_line_2: Optional[str] = Field(
        None, description="Second line of Machine Readable Zone (44 characters for TD3)"
    )
    raw_line_3: Optional[str] = Field(
        None, description="Third line of Machine Readable Zone (if TD1/ID format)"
    )
    parsed: Optional[ParsedMRZ] = Field(
        None, description="Structured parsed data and ICAO 9303 check-digit validations"
    )


class SupplementaryDetails(BaseModel):
    father_name: Optional[str] = Field(
        None, description="Father or legal guardian name if recorded"
    )
    mother_name: Optional[str] = Field(
        None, description="Mother name if recorded"
    )
    spouse_name: Optional[str] = Field(
        None, description="Spouse name if recorded"
    )
    address: Optional[str] = Field(
        None, description="Permanent address or residence details"
    )
    old_passport_number: Optional[str] = Field(
        None, description="Reference to previous or cancelled passport number"
    )
    file_or_application_number: Optional[str] = Field(
        None, description="Internal file, docket, or application tracking number"
    )


class VisaItem(BaseModel):
    issuing_country: Optional[str] = Field(
        None, description="Country that granted the visa"
    )
    visa_type: Optional[str] = Field(
        None, description="Visa category or type, e.g., Tourist, Business, Student"
    )
    visa_number: Optional[str] = Field(
        None, description="Visa foil/sticker serial number"
    )
    valid_from: Optional[str] = Field(
        None, description="Start date of visa validity"
    )
    valid_until: Optional[str] = Field(
        None, description="Expiration date of visa"
    )
    number_of_entries: Optional[str] = Field(
        None, description="Number of entries permitted: SINGLE, DOUBLE, MULTIPLE"
    )
    duration_of_stay: Optional[str] = Field(
        None, description="Permitted stay period (e.g. 30 Days, 90 Days)"
    )


class TravelStamp(BaseModel):
    stamp_type: Optional[str] = Field(
        None, description="Movement type: ENTRY, EXIT, or UNKNOWN"
    )
    country_or_port: Optional[str] = Field(
        None, description="Immigration post, airport code, or country named on stamp"
    )
    date: Optional[str] = Field(
        None, description="Date stamped by immigration control"
    )
    additional_notes: Optional[str] = Field(
        None, description="Any vehicle, flight number, or officer remarks visible"
    )


class PassportExtractionResponse(BaseModel):
    extraction_audit: str = Field(
        ..., 
        description=(
            "Step-by-step forensic verification: "
            "1. Identify the primary active bio page (ignore cancelled/annexed booklets). "
            "2. Read the printed passport number and count its exact characters. "
            "3. Cross-examine each digit with margin needle-punch holes, explicitly verifying "
            "confusable shapes (e.g., 9 vs 3, 4 vs 6, 8 vs 0, 1 vs 7). "
            "4. Verify that the character length matches standard national conventions (e.g., 8 or 9 alphanumeric chars)."
        )
    )
    document_detected: bool = Field(
        ..., description="True if a valid passport or travel document page is present"
    )
    confidence_note: Optional[str] = Field(
        None, description="Short summary of image legibility and detected elements"
    )
    biographical_data: Optional[BiographicalData] = Field(
        None, description="Identity and document fields from the visual zone"
    )
    mrz_data: Optional[MRZData] = Field(
        None, description="Machine readable lines extracted verbatim"
    )
    supplementary_details: Optional[SupplementaryDetails] = Field(
        None, description="Details from supplementary/address/family pages"
    )
    visas: List[VisaItem] = Field(
        default_factory=list, description="All visa foils or stickers detected"
    )
    travel_stamps: List[TravelStamp] = Field(
        default_factory=list, description="All entry/exit border control stamps detected"
    )
    observations_and_endorsements: List[str] = Field(
        default_factory=list, description="Official remarks, amendments, or endorsements"
    )