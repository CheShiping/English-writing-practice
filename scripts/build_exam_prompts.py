"""Turn the classified real-exam tasks into app-ready practice prompts.

For every essay task in public/data/exam-bank.json this produces a
PracticePrompt-shaped record that the site can render in 套写 / 模拟实战:

  id             stable id (province-year)
  source         "四川 2023 真题" style label
  isSichuanReal  true for the 四川 papers
  title          a short Chinese title derived from the prompt
  scenario       the Chinese task statement (verbatim from the paper)
  requirements   the numbered outline items (verbatim)
  hints          参考词汇, when the paper gives them
  wordLimit      the word count the paper asks for
  givenOpening   the opening the paper supplies
  genreReason    why the task was put in its genre (from exam_reviewed.json)
  essay          the paper's own model answer (English, verbatim)

The model essay is split into paragraphs and kept separate from the prompt so the
site can show it only after the learner has written.

Output: public/data/exam-prompts.json
Run: python scripts/build_exam_prompts.py
"""
from __future__ import annotations

import json
import pathlib
import re
import sys
from collections import defaultdict

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from exam_classify import (  # noqa: E402
    GENRE_LABEL, analyze, load_essay_overrides, load_reviewed, split_task,
)

ROOT = pathlib.Path(__file__).resolve().parents[1]
STATS = ROOT / "public" / "data" / "exam-stats.json"
BANK = ROOT / "public" / "data" / "exam-bank.json"
OUT = ROOT / "public" / "data" / "exam-prompts.json"
INSIGHTS_SRC = ROOT / "scripts" / "exam_insights.json"
INSIGHTS_OUT = ROOT / "public" / "data" / "exam-insights.json"

def split_essay(essay: str) -> list[str]:
    """Split the model answer into paragraphs."""
    parts = [p.strip() for p in re.split(r"\n\s*\n|\n", essay) if p.strip()]
    return parts


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}; run scripts/extract_exam_bank.py first")
    bank = json.loads(BANK.read_text(encoding="utf-8"))
    reviewed = load_reviewed()
    overrides = load_essay_overrides()

    prompts: list[dict] = []
    for raw_task in bank["tasks"]:
        t = {**raw_task, **analyze(raw_task["prompt"], raw_task["id"], reviewed)}
        ov = overrides.get(raw_task["id"], {})
        row = {
            **split_task(t),
            "genreLabel": GENRE_LABEL.get(t["genre"], t["genre"]),
            "kind": t["kind"],
            "genreReason": t["genreReason"],
            "source": f"{t['province']} {t['year']} 真题",
            "isSichuanReal": t["province"] == "四川",
            "essayParagraphs": split_essay(ov.get("essay", t["essay"])),
            "analysis": ov.get("analysis", t["analysis"]),
        }
        if ov:
            row["templateId"] = ov.get("templateId", "")
            row["templateLabel"] = ov.get("templateLabel", "")
        prompts.append(row)

    payload = {
        "source": "docx/英语真题Word（StudyFlow 专升本真题题库导出）",
        "total": len(prompts),
        "prompts": prompts,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    if INSIGHTS_SRC.exists():
        # Hand-reviewed 考情 summaries live beside the review table and ship as-is.
        INSIGHTS_OUT.write_text(INSIGHTS_SRC.read_text(encoding="utf-8"), encoding="utf-8")

    by_genre: dict[str, int] = defaultdict(int)
    for p in prompts:
        by_genre[f"{GENRE_LABEL.get(p['genre'], p['genre'])}"] += 1
    n_practical = sum(1 for p in prompts if p["kind"] == "practical")
    n_argument = sum(1 for p in prompts if p["kind"] == "argument")
    n_other = sum(1 for p in prompts if p["kind"] == "other")
    print(f"wrote {OUT.name}: {len(prompts)} prompts")
    print(f"  应用文 {n_practical} · 议论文 {n_argument} · 非作文 {n_other}")
    for k, v in sorted(by_genre.items(), key=lambda kv: -kv[1]):
        print(f"    {k}: {v}")


if __name__ == "__main__":
    main()
