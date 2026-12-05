from datetime import datetime
from typing import Optional
from schemas import ParsedMRZ


def icao_calculate_check_digit(chars: str) -> str:
    """Calculates ICAO Doc 9303 modulus 10 check digit using 7-3-1 weighting."""
    weights = [7, 3, 1]
    total = 0
    for idx, ch in enumerate(chars):
        if ch == "<":
            val = 0
        elif ch.isdigit():
            val = int(ch)
        elif ch.isalpha():
            val = ord(ch.upper()) - 55  # 'A'=10, 'Z'=35
        else:
            val = 0
        total += val * weights[idx % 3]
    return str(total % 10)


def parse_yy_mm_dd(date_str: str) -> Optional[str]:
    """Converts YYMMDD into YYYY-MM-DD with standard century split."""
    if not date_str or len(date_str) != 6 or not date_str.isdigit():
        return None
    yy = int(date_str[:2])
    mm = date_str[2:4]
    dd = date_str[4:6]
    current_year = datetime.now().year % 100
    century = 1900 if yy > current_year + 10 else 2000
    return f"{century + yy}-{mm}-{dd}"


def parse_td3_mrz(line1: str, line2: str) -> Optional[ParsedMRZ]:
    """Parses standard 2-line (44 character) ICAO TD3 passport MRZ."""
    line1 = line1.strip().replace(" ", "").upper()
    line2 = line2.strip().replace(" ", "").upper()

    # Auto-pad missing trailing filler characters (<) up to standard 44 length
    if len(line1) >= 30:
        line1 = line1.ljust(44, "<")[:44]
    if len(line2) >= 30:
        line2 = line2.ljust(44, "<")[:44]

    if len(line1) != 44 or len(line2) != 44:
        return None

    # Line 1 parsing
    doc_type = line1[0:2].replace("<", "")
    issuing_country = line1[2:5].replace("<", "")
    name_section = line1[5:44]
    name_parts = name_section.split("<<")
    surname = name_parts[0].replace("<", " ").strip() if len(name_parts) > 0 else ""
    given_names = name_parts[1].replace("<", " ").strip() if len(name_parts) > 1 else ""

    # Line 2 parsing
    doc_num = line2[0:9].replace("<", "")
    doc_num_check = line2[9]
    calc_doc_check = icao_calculate_check_digit(line2[0:9])
    doc_valid = doc_num_check == calc_doc_check

    nationality = line2[10:13].replace("<", "")

    dob_raw = line2[13:19]
    dob_check = line2[19]
    calc_dob_check = icao_calculate_check_digit(dob_raw)
    dob_valid = dob_check == calc_dob_check
    dob_formatted = parse_yy_mm_dd(dob_raw)

    sex_raw = line2[20]
    sex = "M" if sex_raw == "M" else ("F" if sex_raw == "F" else "X")

    expiry_raw = line2[21:27]
    expiry_check = line2[27]
    calc_expiry_check = icao_calculate_check_digit(expiry_raw)
    expiry_valid = expiry_check == calc_expiry_check
    expiry_formatted = parse_yy_mm_dd(expiry_raw)

    optional_data = line2[28:42].replace("<", "").strip() or None
    overall_check = line2[43] if len(line2) >= 44 else None

    # Composite check digit covers: doc_num + check + dob + check + expiry + check + optional + opt_check
    composite_input = line2[0:10] + line2[13:20] + line2[21:43]
    calc_overall = icao_calculate_check_digit(composite_input)
    overall_valid = (overall_check == calc_overall) if overall_check else None

    return ParsedMRZ(
        document_type=doc_type or "P",
        issuing_country=issuing_country,
        surname=surname or None,
        given_names=given_names or None,
        document_number=doc_num,
        document_number_check_digit=doc_num_check,
        document_number_valid=doc_valid,
        nationality=nationality,
        date_of_birth=dob_formatted,
        dob_check_digit=dob_check,
        dob_valid=dob_valid,
        sex=sex,
        date_of_expiry=expiry_formatted,
        expiry_check_digit=expiry_check,
        expiry_valid=expiry_valid,
        optional_data=optional_data,
        overall_check_digit=overall_check,
        overall_valid=overall_valid,
    )