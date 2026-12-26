"""Classify every writing task in public/data/exam-bank.json by genre, then compute
the cross-province exam-pattern statistics that drive AI question generation.

The per-task classification lives in exam_classify.py so that this script and
build_exam_prompts.py can never drift apart.

Statistics written to public/data/exam-stats.json:
  - byGenre        : count + provinces + years per genre
  - byProvince     : practical vs argument split per province
  - conventions    : frequency of each shared feature (format-given opening, word limit,
                     numbered outline, 参考词汇, title given, …)

Run: python scripts/classify_exam_tasks.py [--with-tasks]
"""
from __future__ import annotations

import json
import pathlib
import sys
from collections import Counter, defaultdict

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from exam_classify import analyze  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
BANK = ROOT / "public" / "data" / "exam-bank.json"
OUT = ROOT / "public" / "data" / "exam-stats.json"

SOURCE = "docx/英语真题Word（StudyFlow 专升本真题题库导出）"


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}; run scripts/extract_exam_bank.py first")
    data = json.loads(BANK.read_text(encoding="utf-8"))

    enriched = [{**t, **analyze(t["prompt"])} for t in data["tasks"]]
    n = len(enriched)

    # ---- statistics
    gmap: dict[str, list[dict]] = defaultdict(list)
    for t in enriched:
        gmap[t["genre"]].append(t)

    by_genre: dict[str, dict] = {}
    for g, items in gmap.items():
        provs = Counter(x["province"] for x in items)
        years = sorted({x["year"] for x in items}, reverse=True)
        by_genre[g] = {
            "count": len(items),
            "kind": items[0]["kind"],
            "provinces": len(provs),
            "topProvinces": provs.most_common(6),
            "years": years,
            "latestYear": years[0] if years else "",
        }

    pmap: dict[str, list[dict]] = defaultdict(list)
    for t in enriched:
        pmap[t["province"]].append(t)

    by_province: dict[str, dict] = {}
    for p, items in pmap.items():
        prac = sum(1 for x in items if x["kind"] == "practical")
        by_province[p] = {
            "total": len(items),
            "practical": prac,
            "argument": len(items) - prac,
            "practicalRatio": round(prac / len(items), 2),
            "genres": Counter(x["genre"] for x in items).most_common(),
            "years": sorted({x["year"] for x in items}, reverse=True),
        }

    conventions = {
        "应用文占比": round(sum(1 for x in enriched if x["kind"] == "practical") / n, 3),
        "议论文占比": round(sum(1 for x in enriched if x["kind"] == "argument") / n, 3),
        "给出开头结尾比例": round(sum(1 for x in enriched if x["hasGivenOpening"]) / n, 3),
        "明确字数要求比例": round(sum(1 for x in enriched if x["wordLimit"]) / n, 3),
        "带编号提纲比例": round(sum(1 for x in enriched if x["outline"]) / n, 3),
        "提供参考词汇比例": round(sum(1 for x in enriched if x["hints"]) / n, 3),
        "平均提纲条数": round(sum(len(x["outline"]) for x in enriched) / n, 2),
        "最常见词数要求": Counter(x["wordLimit"] for x in enriched if x["wordLimit"]).most_common(6),
        "平均题面长度(字)": int(sum(len(x["prompt"]) for x in enriched) / n),
    }

    order = sorted(by_genre.items(), key=lambda kv: -kv[1]["count"])
    payload = {
        "source": SOURCE,
        "totalTasks": n,
        "provinces": len(by_province),
        "byGenre": dict(order),
        "byProvince": dict(sorted(by_province.items(), key=lambda kv: -kv[1]["total"])),
        "conventions": conventions,
    }
    # The per-task detail lives in exam-prompts.json; keeping a second copy here
    # would double the payload for a file the site only reads statistics from.
    if "--with-tasks" in sys.argv:
        payload["tasks"] = enriched

    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"tasks={n} provinces={len(by_province)}")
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
