#!/usr/bin/env python3
"""
Generate personalized outreach drafts from a CSV of leads.

How to use:
1) Copy scripts/leads.example.csv to scripts/leads.csv and edit it.
2) Run: python3 scripts/generate_outreach.py
3) Review drafts in scripts/outreach_emails/ and send manually.

Notes:
- No external dependencies (standard library only).
- This does NOT send emails. It only generates drafts.
"""

from __future__ import annotations

import csv
import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Dict


ROOT = Path(__file__).resolve().parent
LEADS_CSV = ROOT / "leads.csv"
LEADS_EXAMPLE_CSV = ROOT / "leads.example.csv"
TEMPLATES_DIR = ROOT / "templates"
OUTPUT_DIR = ROOT / "outreach_emails"


@dataclass(frozen=True)
class Lead:
    business_name: str
    contact_name: str
    city: str
    website: str
    email: str
    personalization_note: str


def slugify(value: str) -> str:
    value = value.strip().lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    value = re.sub(r"-+", "-", value).strip("-")
    return value or "lead"


def load_template(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def render(template: str, ctx: Dict[str, str]) -> str:
    # Very small, explicit templating: replace {{key}} tokens.
    out = template
    for k, v in ctx.items():
        out = out.replace("{{" + k + "}}", v)
    return out


def read_leads(path: Path) -> list[Lead]:
    with path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        missing = {c for c in ["business_name", "contact_name", "city", "website", "email", "personalization_note"] if c not in (reader.fieldnames or [])}
        if missing:
            raise ValueError(f"Missing CSV columns: {', '.join(sorted(missing))}")

        leads: list[Lead] = []
        for row in reader:
            leads.append(
                Lead(
                    business_name=(row.get("business_name") or "").strip(),
                    contact_name=(row.get("contact_name") or "").strip() or "there",
                    city=(row.get("city") or "").strip(),
                    website=(row.get("website") or "").strip(),
                    email=(row.get("email") or "").strip(),
                    personalization_note=(row.get("personalization_note") or "").strip(),
                )
            )
        return leads


def main() -> int:
    sender_name = os.environ.get("SENDER_NAME", "Your Name").strip() or "Your Name"

    leads_path = LEADS_CSV if LEADS_CSV.exists() else LEADS_EXAMPLE_CSV
    if leads_path == LEADS_EXAMPLE_CSV:
        print("No scripts/leads.csv found; using scripts/leads.example.csv (copy it to leads.csv to customize).")

    initial_tpl = load_template(TEMPLATES_DIR / "email_initial.txt")
    follow_tpl = load_template(TEMPLATES_DIR / "email_followup.txt")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    leads = read_leads(leads_path)
    if not leads:
        print("No leads found in CSV.")
        return 0

    for lead in leads:
        ctx = {
            "business_name": lead.business_name or "your business",
            "contact_name": lead.contact_name or "there",
            "city": lead.city,
            "website": lead.website,
            "email": lead.email,
            "personalization_note": lead.personalization_note or "(add a quick note here)",
            "sender_name": sender_name,
        }

        base = slugify(f"{lead.business_name}-{lead.city}") if (lead.business_name or lead.city) else slugify(lead.email)

        initial_out = OUTPUT_DIR / f"{base}__initial.txt"
        follow_out = OUTPUT_DIR / f"{base}__followup.txt"

        initial_out.write_text(render(initial_tpl, ctx).strip() + "\n", encoding="utf-8")
        follow_out.write_text(render(follow_tpl, ctx).strip() + "\n", encoding="utf-8")

    print(f"Generated {len(leads) * 2} drafts in: {OUTPUT_DIR}")
    print("Tip: set SENDER_NAME env var, e.g. SENDER_NAME='Alex' python3 scripts/generate_outreach.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

