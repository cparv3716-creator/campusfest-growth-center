#!/usr/bin/env python3
"""Export original attendee workbook tables without cleaning away source evidence.

The application performs deduplication and dated filtering at query time. Keeping
duplicate import rows here makes that behavior inspectable and testable.
"""

import argparse
import datetime as dt
import json
from pathlib import Path


def serialize(value):
    if isinstance(value, dt.datetime):
        return value.isoformat(sep=" ", timespec="seconds")
    if isinstance(value, dt.date):
        return value.isoformat()
    return value


def read_workbook(path):
    import openpyxl

    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    result = {}
    for sheet in workbook.worksheets:
        rows = (row for row in sheet.iter_rows(values_only=True) if any(v is not None for v in row))
        first = next(rows, ())
        columns = [(index, name) for index, name in enumerate(first) if name is not None]
        result[sheet.title] = [
            {name: serialize(row[index] if index < len(row) else None) for index, name in columns}
            for row in rows
        ]
    workbook.close()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--input", type=Path, help="Original .xlsx workbook (requires openpyxl)")
    source.add_argument("--json-source", type=Path, help="Previously extracted original table JSON")
    parser.add_argument("--output", type=Path, default=Path("public/data/source-data.json"))
    args = parser.parse_args()
    data = read_workbook(args.input) if args.input else json.loads(args.json_source.read_text(encoding="utf-8"))
    required = {"Read me", "Field guide", "Event", "Targets", "Campaigns", "Daily Marketing", "People", "Interest and Engagement", "Registrations", "Registration History", "Check-ins"}
    if set(data) != required or not all(isinstance(rows, list) for rows in data.values()):
        raise ValueError("Expected the eleven original workbook tables, preserving their names and fields")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(args.output), "rows": {name: len(rows) for name, rows in data.items()}}))


if __name__ == "__main__":
    main()
