"""Classify every writing task in public/data/exam-bank.json by genre, then compute
the cross-province exam-pattern statistics shown on the 真题考情 page.

The per-task classification lives in exam_classify.py so that this script and
build_exam_prompts.py can never drift apart. The genre of each reviewed task
comes from exam_reviewed.json (see that file); only unreviewed tasks fall back
to keyword rules.

Statistics written to public/data/exam-stats.json:
  - byGenre        : count + provinces + years per genre, **plus the list of
                     tasks that make up the count** (`tasks`), so every bar in
                     the chart can be opened to show its evidence
  - byProvince     : practical vs argument split per province
  - conventions    : frequency of each shared feature (format-given opening, word
                     limit, numbered outline, 参考词汇, title given, …)

Run: python scripts/classify_exam_tasks.py
"""
from __future__ import annotations

import json
import pathlib
import sys
from collections import Counter, defaultdict

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from exam_classify import (  # noqa: E402
    GENRE_LABEL, HIGH_FREQ_GENRES, PRACTICAL_GENRES, analyze, kind_of, load_reviewed, split_task,
)

ROOT = pathlib.Path(__file__).resolve().parents[1]
BANK = ROOT / "public" / "data" / "exam-bank.json"
OUT = ROOT / "public" / "data" / "exam-stats.json"

SOURCE = "docx/英语真题Word（StudyFlow 专升本真题题库导出）"


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}; run scripts/extract_exam_bank.py first")
    data = json.loads(BANK.read_text(encoding="utf-8"))
    reviewed = load_reviewed()

    enriched = [{**t, **analyze(t["prompt"], t["id"], reviewed)} for t in data["tasks"]]
    n = len(enriched)

    # ---- statistics
    gmap: dict[str, list[dict]] = defaultdict(list)
    for t in enriched:
        gmap[t["genre"]].append(t)

    def brief(t: dict) -> dict:
        """The task as the chart shows it: identity, text and verdict.

        The prompt text fields come from the same functions build_exam_prompts.py
        uses (split_task), so the evidence shown under a bar is the very text the
        learner sees when they open that task in 模拟实战.
        """
        out = split_task(t)
        out.update({
            "genreLabel": GENRE_LABEL.get(t["genre"], t["genre"]),
            "kind": t["kind"],
            "source": f"{t['province']} {t['year']} 真题",
            "genreReason": t["genreReason"],
        })
        return out

    by_genre: dict[str, dict] = {}
    for g, items in gmap.items():
        provs = Counter(x["province"] for x in items)
        years = sorted({x["year"] for x in items}, reverse=True)
        by_genre[g] = {
            "count": len(items),
            "kind": kind_of(g),
            "label": GENRE_LABEL.get(g, g),
            "highFreq": g in HIGH_FREQ_GENRES,
            "provinces": len(provs),
            "topProvinces": provs.most_common(6),
            "years": years,
            "latestYear": years[0] if years else "",
            "tasks": [brief(x) for x in sorted(items, key=lambda x: (-int(x["year"]), x["province"]))],
        }

    pmap: dict[str, list[dict]] = defaultdict(list)
    for t in enriched:
        pmap[t["province"]].append(t)

    by_province: dict[str, dict] = {}
    for p, items in pmap.items():
        prac = sum(1 for x in items if x["kind"] == "practical")
        essays = [x for x in items if x["kind"] != "other"]
        by_province[p] = {
            "total": len(items),
            "practical": prac,
            "argument": sum(1 for x in items if x["kind"] == "argument"),
            "other": len(items) - len(essays),
            "practicalRatio": round(prac / len(essays), 2) if essays else 0,
            "genres": Counter(x["genre"] for x in essays).most_common(),
            "years": sorted({x["year"] for x in items}, reverse=True),
        }

    # Conventions describe essay papers only: a résumé form has no outline or
    # word limit and would drag the averages down for no reason.
    essays = [x for x in enriched if x["kind"] != "other"]
    ne = len(essays)
    conventions = {
        "应用文占比": round(sum(1 for x in essays if x["kind"] == "practical") / ne, 3),
        "议论文占比": round(sum(1 for x in essays if x["kind"] == "argument") / ne, 3),
        "给出开头结尾比例": round(sum(1 for x in essays if x["hasGivenOpening"]) / ne, 3),
        "明确字数要求比例": round(sum(1 for x in essays if x["wordLimit"]) / ne, 3),
        "带编号提纲比例": round(sum(1 for x in essays if x["outline"]) / ne, 3),
        "提供参考词汇比例": round(sum(1 for x in essays if x["hints"]) / ne, 3),
        "平均提纲条数": round(sum(len(x["outline"]) for x in essays) / ne, 2),
        "最常见词数要求": Counter(x["wordLimit"] for x in essays if x["wordLimit"]).most_common(6),
        "平均题面长度(字)": int(sum(len(x["prompt"]) for x in essays) / ne),
    }

    # Practical genres in handout order, then argument subtypes by count, then
    # the non-essay bucket last.
    prac_order = {g: i for i, g in enumerate(PRACTICAL_GENRES)}

    def sort_key(kv: tuple[str, dict]) -> tuple:
        g, s = kv
        if g in prac_order:
            return (0, prac_order[g], 0)
        if s["kind"] == "argument":
            return (1, -s["count"], 0)
        return (2, 0, 0)

    order = sorted(by_genre.items(), key=sort_key)
    payload = {
        "source": SOURCE,
        "totalTasks": n,
        "essayTasks": ne,
        "otherTasks": n - ne,
        "provinces": len(by_province),
        "byGenre": dict(order),
        "byProvince": dict(sorted(by_province.items(), key=lambda kv: -kv[1]["total"])),
        "conventions": conventions,
    }

    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"tasks={n} essays={ne} other={n - ne} provinces={len(by_province)}")
    print("\n== 按文体 ==")
    for g, s in order:
        print(f"  {g:14s} {s['count']:3d}  {s['kind']:10s} 覆盖{s['provinces']:2d}省  最早{s['years'][-1]}")
    print("\n== 跨省共性 ==")
    for k, v in conventions.items():
        print(f"  {k}: {v}")
    print("\n== 各省应用文占比 ==")
    for p, s in sorted(by_province.items(), key=lambda kv: -kv[1]["practicalRatio"])[:12]:
        print(f"  {p:6s} {s['practicalRatio']:.0%}  ({s['practical']}/{s['total']})  {s['genres'][:4]}")


if __name__ == "__main__":
    main()
