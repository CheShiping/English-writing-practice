"""Extract every writing task from the province exam bank in docx/英语真题Word/*.docx.

Document layout (StudyFlow export):
    cover -> year index -> per-year blocks -> sections (词汇语法 / 阅读理解 / ... / 写作)

Inside a writing section the layout is:
    <题目正文 + 中文要求 + 参考词汇 + 题目给出的开头>
    【答案】
    <范文段落 ...>
    【解析】
    <解析正文>

So one year = one writing task = (prompt, essay, analysis). Some papers carry two
writing tasks (e.g. 翻译 + 写作); those are split on a repeated prompt marker.

Output: public/data/exam-bank.json
Run: python scripts/extract_exam_bank.py
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

import docx

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / "docx" / "英语真题Word"
OUT = ROOT / "public" / "data" / "exam-bank.json"

YEAR_RE = re.compile(r"(19|20)\d{2}\s*年")
WRITE_RE = re.compile(r"^(?:[一二三四五六七八九十]+、)?\s*(?:短文)?写作\s*$")
NUM_SECTION_RE = re.compile(r"^[一二三四五六七八九十]+、")
ANSWER_RE = re.compile(r"^【答案】")
ANALYSIS_RE = re.compile(r"^【解析】")

# Province label = text before "专升本" / "专插本"
PROV_RE = re.compile(r"^(.+?)(?:专升本|专插本)")


def paragraphs_of(path: pathlib.Path) -> list[str]:
    d = docx.Document(str(path))
    out = [p.text.strip() for p in d.paragraphs]
    for t in d.tables:
        for row in t.rows:
            cells = [c.text.strip() for c in row.cells]
            if any(cells):
                out.append(" ".join(c for c in cells if c))
    return out


def province_of(filename: str) -> str:
    m = PROV_RE.match(filename)
    name = m.group(1) if m else filename[:2]
    # "广东专插本" -> 广东 ; "宁夏回族自治区" -> 宁夏
    for suffix in ("回族自治区", "维吾尔自治区", "壮族自治区", "自治区", "省", "市"):
        if name.endswith(suffix):
            name = name[: -len(suffix)]
            break
    return name


def split_years(lines: list[str]) -> list[tuple[str, int, int]]:
    marks: list[tuple[int, str]] = []
    for i, t in enumerate(lines):
        if len(t) > 40:
            continue
        m = YEAR_RE.search(t)
        if m and ("真题" in t or "试卷" in t or t.strip().endswith("年真题")):
            marks.append((i, m.group(0)[:4]))
    spans: list[tuple[str, int, int]] = []
    for k, (idx, year) in enumerate(marks):
        end = marks[k + 1][0] if k + 1 < len(marks) else len(lines)
        spans.append((year, idx, end))
    return spans


def writing_block(lines: list[str], start: int, end: int) -> list[str]:
    write_at = -1
    for i in range(start, end):
        if WRITE_RE.match(lines[i]):
            write_at = i
            break
    if write_at < 0:
        return []
    block: list[str] = []
    for i in range(write_at + 1, end):
        t = lines[i]
        if NUM_SECTION_RE.match(t):
            break
        block.append(t)
    return [t for t in (x.strip() for x in block) if t]


def split_sections(block: list[str]) -> tuple[list[str], list[str], list[str]]:
    """Split a writing block into (prompt, essay, analysis) paragraph lists."""
    prompt: list[str] = []
    essay: list[str] = []
    analysis: list[str] = []
    mode = "prompt"
    for t in block:
        if ANSWER_RE.match(t):
            mode = "essay"
            continue
        if ANALYSIS_RE.match(t):
            mode = "analysis"
            continue
        {"prompt": prompt, "essay": essay, "analysis": analysis}[mode].append(t)
    return prompt, essay, analysis


def main() -> None:
    if not SRC.exists():
        raise SystemExit(f"missing source dir: {SRC}")
    files = sorted(SRC.glob("*.docx"))
    if not files:
        raise SystemExit(f"no docx under {SRC}")

    tasks: list[dict] = []
    provinces: list[dict] = []

    for path in files:
        prov = province_of(path.name)
        lines = paragraphs_of(path)
        per_year: dict[str, list[dict]] = {}

        for year, s, e in split_years(lines):
            block = writing_block(lines, s, e)
            if not block:
                continue
            prompt, essay, analysis = split_sections(block)
            if not prompt and not essay:
                continue
            tid = f"{prov}-{year}"
            per_year[year] = [{
                "id": tid,
                "province": prov,
                "year": year,
                "prompt": "\n".join(prompt),
                "essay": "\n".join(essay),
                "analysis": "\n".join(analysis),
            }]

        if per_year:
            provinces.append({"province": prov, "years": sorted(per_year.keys(), reverse=True)})
            tasks.extend(t for y in sorted(per_year, reverse=True) for t in per_year[y])
            print(f"{prov:8s} " + " ".join(sorted(per_year.keys(), reverse=True)))

    payload = {
        "source": "docx/英语真题Word（StudyFlow 专升本真题题库导出）",
        "provinces": provinces,
        "tasks": tasks,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nwrote {OUT.name}: {len(provinces)} provinces, {len(tasks)} writing tasks")


if __name__ == "__main__":
    main()
