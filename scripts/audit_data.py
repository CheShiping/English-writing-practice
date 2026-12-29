#!/usr/bin/env python3
"""Validate the extracted writing data in public/data/*.json.

This is the project's content gate: every English line must come from the docx
handouts via scripts/extract_writing.py, never hand-typed. Run after `npm run extract`.

Exit code 0 = healthy. Any finding below is printed and fails the run.
"""
from __future__ import annotations

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"

GENRES = [
    "invitation", "speech", "suggestion", "recommendation", "thanks",
    "complaint", "help", "application", "apology", "notice",
    "pros-cons", "problem-solution", "opinion", "picture-chart", "cause", "proverb",
]

# Argumentative handouts are intentionally lighter: no cloze vocabulary, and one
# handout (opinion) ships without a Chinese translation.
ARGUMENT = {"pros-cons", "problem-solution", "opinion", "picture-chart", "cause", "proverb"}

problems: list[str] = []
warnings: list[str] = []
stats: list[str] = []
totals = {"templates": 0, "essays": 0, "prompts": 0, "sichuan": 0, "vocab": 0}

missing = [g for g in GENRES if not (DATA / f"{g}.json").exists()]
if missing:
    problems.append(f"missing data files: {', '.join(missing)}")

for name in GENRES:
    path = DATA / f"{name}.json"
    if not path.exists():
        continue
    data = json.loads(path.read_text(encoding="utf-8"))

    for key in ("meta", "templates", "essays", "prompts", "phraseGroups"):
        if key not in data:
            problems.append(f"{name}: missing key '{key}'")

    meta = data.get("meta", {})
    if meta.get("id") != name:
        problems.append(f"{name}: meta.id mismatch ({meta.get('id')})")

    template_ids = {t.get("id") for t in data.get("templates", [])}
    prompt_ids = {p.get("id") for p in data.get("prompts", [])}

    # every essay must resolve to an existing prompt + template
    for essay in data.get("essays", []):
        if essay.get("promptId") not in prompt_ids:
            problems.append(f"{name}: essay -> unknown prompt {essay.get('promptId')!r}")
        if essay.get("templateId") not in template_ids:
            problems.append(f"{name}: essay -> unknown template {essay.get('templateId')!r}")

    # practical writing must keep the full Chinese translation; argumentative may be lighter
    empty = 0
    line_blocks: list[list[dict]] = [
        p.get("lines", []) for t in data.get("templates", []) for p in t.get("paragraphs", [])
    ]
    line_blocks += [e.get("paragraphs", []) for e in data.get("essays", [])]
    for lines in line_blocks:
        for line in lines:
            if not line.get("en", "").strip():
                problems.append(f"{name}: empty English line")
            elif not line.get("zh", "").strip():
                empty += 1
    if name not in ARGUMENT and empty:
        problems.append(f"{name}: {empty} line(s) missing Chinese translation")

    # blanks should carry a Chinese hint; the handouts occasionally leave them bare
    # (e.g. "Dear _____," or "you'd better ________") which is fine, so this is a warning.
    for t in data.get("templates", []):
        for p in t.get("paragraphs", []):
            for line in p.get("lines", []):
                if "___" in line.get("en", "") and "（" not in line.get("en", ""):
                    warnings.append(f"{name}: {t['id']} blank without hint — {line['en'][:60]}")

    vocab = sum(len(g.get("items", [])) for g in data.get("phraseGroups", []))
    sichuan = sum(1 for p in data.get("prompts", []) if p.get("isSichuanReal"))
    totals["templates"] += len(data.get("templates", []))
    totals["essays"] += len(data.get("essays", []))
    totals["prompts"] += len(data.get("prompts", []))
    totals["vocab"] += vocab
    totals["sichuan"] += sichuan
    stats.append(
        f"{name:16s} templates={len(data.get('templates', [])):2d} essays={len(data.get('essays', [])):2d} "
        f"prompts={len(data.get('prompts', [])):2d} sichuan={sichuan} vocab={vocab:3d}"
    )

# Hand-reviewed add-ons (genre_additions.json) must actually make it into the
# generated JSON, so a silent merge failure cannot ship a half-built exercise.
ADDITIONS = ROOT / "scripts" / "genre_additions.json"
if ADDITIONS.exists():
    for entry in json.loads(ADDITIONS.read_text(encoding="utf-8"))["entries"]:
        g = entry["genre"]
        path = DATA / f"{g}.json"
        if not path.exists():
            problems.append(f"additions: missing genre data {g}.json")
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        names = {t["name"] for t in data.get("templates", [])}
        pids = {p["id"] for p in data.get("prompts", [])}
        groups = {pg["title"] for pg in data.get("phraseGroups", [])}
        for t in entry.get("templates", []):
            if t["name"] not in names:
                problems.append(f"additions: template '{t['name']}' missing from {g}.json")
        for p in entry.get("prompts", []):
            if p["id"] not in pids:
                problems.append(f"additions: prompt '{p['id']}' missing from {g}.json")
        for pg in entry.get("phraseGroups", []):
            if pg["title"] not in groups:
                problems.append(f"additions: phraseGroup '{pg['title']}' missing from {g}.json")

print("\n".join(stats))
print(
    f"TOTAL templates={totals['templates']} essays={totals['essays']} prompts={totals['prompts']} "
    f"sichuan-real={totals['sichuan']} vocab={totals['vocab']}"
)

if warnings:
    print("\nWARNING (informational, not blocking):")
    for w in warnings:
        print(f"  ~ {w}")

if problems:
    print("\nFAIL:")
    for p in problems:
        print(f"  - {p}")
    sys.exit(1)

print("\nOK: writing data is consistent")
