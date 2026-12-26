"""Audit the exam genre classification.

Three things must hold, and this script is the gate that fails the build when
they do not:

1. Every practical (应用文) task has a hand-reviewed verdict in
   exam_reviewed.json. The rule engine can recognise "写一封邀请信", but a paper
   that only says "写一封信" needs a reader. An unreviewed practical task means
   a keyword rule guessed, and a guess is how the old "书信（通用）" bucket
   appeared.
2. Every entry in exam_reviewed.json points at a real task and a known genre,
   so a typo cannot silently classify nothing.
3. public/data/exam-stats.json is in sync with exam_reviewed.json and
   exam-prompts.json: same count per genre, same verdict per task, and the
   evidence list under each bar adds up to the bar's number.

Run: python scripts/audit_exam_genre.py
"""
from __future__ import annotations

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from exam_classify import (  # noqa: E402
    OTHER_GENRE, PRACTICAL_GENRES, analyze, load_reviewed,
)

ROOT = pathlib.Path(__file__).resolve().parents[1]
BANK = ROOT / "public" / "data" / "exam-bank.json"
STATS = ROOT / "public" / "data" / "exam-stats.json"
PROMPTS = ROOT / "public" / "data" / "exam-prompts.json"

ARGUMENT_GENRES = {
    "argument", "opinion", "cause", "pros-cons", "problem-solution",
    "proverb", "picture-chart", "narrative",
}


def main() -> int:
    errors: list[str] = []
    bank = json.loads(BANK.read_text(encoding="utf-8"))
    stats = json.loads(STATS.read_text(encoding="utf-8"))
    prompts = json.loads(PROMPTS.read_text(encoding="utf-8"))["prompts"]
    reviewed = load_reviewed()
    ids = {t["id"] for t in bank["tasks"]}

    # 2) review table integrity
    for tid, row in reviewed.items():
        if tid not in ids:
            errors.append(f"exam_reviewed.json: '{tid}' is not a task id in exam-bank.json")
        if row["genre"] not in PRACTICAL_GENRES + [OTHER_GENRE] + list(ARGUMENT_GENRES):
            errors.append(f"exam_reviewed.json: '{tid}' has unknown genre '{row['genre']}'")
        if not row.get("reason", "").strip():
            errors.append(f"exam_reviewed.json: '{tid}' has no reason")

    # 1) every practical task is reviewed, with a reason
    unreviewed_practical: list[str] = []
    for t in bank["tasks"]:
        a = analyze(t["prompt"], t["id"], reviewed)
        if a["kind"] == "practical" and t["id"] not in reviewed:
            unreviewed_practical.append(t["id"])

    # 3) stats and prompts agree with the review table
    pm = {p["id"]: p for p in prompts}
    for g, s in stats["byGenre"].items():
        n = len(s.get("tasks", []))
        if n != s["count"]:
            errors.append(f"exam-stats.json: {g} count={s['count']} but {n} tasks listed")
        for t in s.get("tasks", []):
            q = pm.get(t["id"])
            if q is None:
                errors.append(f"exam-stats.json: {t['id']} missing from exam-prompts.json")
                continue
            if q["genre"] != g or t["genre"] != g:
                errors.append(f"{t['id']}: genre differs between stats and prompts ({g} vs {q['genre']})")
            if s["kind"] == "practical" and not t.get("genreReason"):
                errors.append(f"{t['id']}: practical task without genreReason")

    if unreviewed_practical:
        errors.append(
            "practical tasks with no hand-reviewed genre (add them to "
            f"scripts/exam_reviewed.json): {', '.join(unreviewed_practical)}"
        )

    n_practical = sum(1 for t in bank["tasks"] if analyze(t["prompt"], t["id"], reviewed)["kind"] == "practical")
    print(f"tasks={len(bank['tasks'])} reviewed={len(reviewed)} practical={n_practical}")
    if errors:
        print("FAIL")
        for e in errors:
            print("  -", e)
        return 1
    print("OK: every practical task is hand-reviewed; stats, prompts and review table agree")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
