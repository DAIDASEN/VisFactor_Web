import json
from pathlib import Path

from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[1]
XLSX_PATH = ROOT / "Results.xlsx"
OUTPUT_PATH = ROOT / "static" / "results_data.json"
OUTPUT_JS_PATH = ROOT / "static" / "results_data.js"


def main() -> None:
    wb = load_workbook(XLSX_PATH, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    header = list(rows[0])

    entries = []
    for row in rows[1:]:
        if not row or not row[0]:
            continue

        item = {}
        for key, value in zip(header, row):
            if value is None:
                item[key] = None
            elif key == "Model":
                item[key] = str(value)
            else:
                item[key] = float(value)
        entries.append(item)

    entries.sort(key=lambda x: x["Total Score"], reverse=True)
    subtests = [h for h in header if h not in ("Model", "Total Score")]

    payload = {
        "source": str(XLSX_PATH),
        "modelCount": len(entries),
        "subtests": subtests,
        "bestModel": entries[0]["Model"] if entries else None,
        "bestScore": entries[0]["Total Score"] if entries else None,
        "results": entries,
    }
    OUTPUT_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    OUTPUT_JS_PATH.write_text(
        "window.VISFACTOR_RESULTS = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Updated {OUTPUT_PATH}")
    print(f"Updated {OUTPUT_JS_PATH}")


if __name__ == "__main__":
    main()
