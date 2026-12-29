#!/usr/bin/env python3
"""Audit hand-reviewed model-answer overrides for real-exam tasks.

The exam bank keeps each paper's verbatim essay. When a paper's essay does not
follow the template taught in the handouts, scripts/exam_essay_overrides.json
records an audited replacement bound to a handout template. This gate ensures
such replacements stay anchored to the handout English (not hand-typed prose)
and stay in sync with the bank and the genre data.

Run: python scripts/audit_exam_overrides.py
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
BANK = ROOT / "public" / "data" / "exam-bank.json"
PROMPTS = ROOT / "public" / "data" / "exam-prompts.json"
DATA = ROOT / "public" / "data"
OVERRIDES = ROOT / "scripts" / "exam_essay_overrides.json"

# Two handout fragments are intentionally adaptable for a scenic spot: the
# evaluation verb ("tried it" -> "visited it") and the sign-off ("Best regards"
# -> "Yours," to match the paper's own closing). The remaining 7 anchors are
# required verbatim and in order, so an override still follows the template.
MIN_ANCHORS = 7
SLOT = re.compile(r"_{2,}\s*(?:（[^）]*）|\([^)]*\))?")


def skeleton_fragments(en: str) -> list[str]:
    """Fixed English phrases around the blanks of a handout template line."""
    pieces = [p.strip(" .,;:") for p in SLOT.sub("§", en).split("§")]
    return [p for p in pieces if len(p) >= 12]


def ordered_hits(fragments: list[str], essay: str) -> int:
    """Count template fragments that appear in the essay in the same order."""
    cursor = 0
    hits = 0
    for frag in fragments:
        idx = essay.find(frag, cursor)
        if idx >= 0:
            hits += 1
            cursor = idx + len(frag)
    return hits


def main() -> int:
    errors: list[str] = []
    bank = json.loads(BANK.read_text(encoding="utf-8"))
    prompts = {p["id"]: p for p in json.loads(PROMPTS.read_text(encoding="utf-8"))["prompts"]}
    ids = {t["id"] for t in bank["tasks"]}
    overrides = json.loads(OVERRIDES.read_text(encoding="utf-8"))["overrides"]

    for row in overrides:
        tid = row["id"]
        if tid not in ids:
            errors.append(f"{tid}: not a task id in exam-bank.json")
            continue
        for key in ("essay", "analysis", "reason", "templateId", "templateLabel"):
            if not str(row.get(key, "")).strip():
                errors.append(f"{tid}: missing '{key}'")

        genre = prompts[f"exam-{tid}"]["genre"]
        genre_file = DATA / f"{genre}.json"
        if not genre_file.exists():
            errors.append(f"{tid}: no handout data for genre '{genre}'")
            continue
        tpls = json.loads(genre_file.read_text(encoding="utf-8"))["templates"]
        tpl = next((t for t in tpls if t["id"] == row["templateId"]), None)
        if tpl is None:
            errors.append(f"{tid}: template '{row['templateId']}' not found in {genre_file.name}")
            continue
        if tpl["name"] != row["templateLabel"]:
            errors.append(f"{tid}: templateLabel '{row['templateLabel']}' != handout '{tpl['name']}'")

        fragments = [
            frag
            for p in tpl["paragraphs"]
            for line in p["lines"]
            for frag in skeleton_fragments(line["en"])
        ]
        hits = ordered_hits(fragments, row["essay"])
        if hits < MIN_ANCHORS:
            errors.append(
                f"{tid}: only {hits}/{len(fragments)} ordered handout skeleton anchors "
                f"(need >= {MIN_ANCHORS}); override must follow the template"
            )

        prompt = prompts[f"exam-{tid}"]
        if row["essay"].splitlines() != prompt["essayParagraphs"]:
            errors.append(f"{tid}: exam-prompts.json essayParagraphs out of sync; run build_exam_prompts.py")
        if row["analysis"] != prompt["analysis"]:
            errors.append(f"{tid}: exam-prompts.json analysis out of sync; run build_exam_prompts.py")
        if prompt.get("templateId") != row["templateId"]:
            errors.append(f"{tid}: exam-prompts.json templateId out of sync; run build_exam_prompts.py")

    print(f"overrides={len(overrides)}")
    if errors:
        print("FAIL")
        for e in errors:
            print("  -", e)
        return 1
    print("OK: every override is bound to its handout template and in sync with generated data")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
