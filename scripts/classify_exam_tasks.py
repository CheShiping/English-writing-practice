"""Classify each writing task in public/data/exam-bank.json by genre, then compute
the cross-province exam-pattern statistics that drive AI question generation.

The classification is rule-based on the Chinese task wording (the signal the real
papers use: 书信/邮件/邀请信/投诉信/演讲稿/通知/议论文 …). Each task is tagged with

  - genre      : one of the app's genres (invitation / letter subtypes / speech / notice / argument …)
  - kind       : "practical" (应用文) | "argument" (议论文)
  - outline    : the numbered content requirements extracted from the prompt
  - wordLimit  : the word-count requirement, if stated
  - givenOpening: the opening the paper already supplies, if any
  - hints      : 参考词汇 lines

Statistics written to public/data/exam-stats.json:
  - byGenre        : count + provinces + years per genre
  - byProvince     : practical vs argument split per province
  - conventions    : frequency of each shared feature (format-given opening, word limit,
                     numbered outline, 参考词汇, title given, …)

Run: python scripts/classify_exam_tasks.py
"""
from __future__ import annotations

import json
import pathlib
import re
import sys
from collections import Counter, defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[1]
BANK = ROOT / "public" / "data" / "exam-bank.json"
OUT = ROOT / "public" / "data" / "exam-stats.json"

# ---------------------------------------------------------------- genre rules
# "strong" cues name the genre outright ("写一封邀请信"); "weak" cues only hint at it
# and must not appear inside the outline (an outline may mention 感谢 / 求职 without
# the task itself being a thank-you letter or a job application).
GENRE_RULES: list[tuple[str, str, list[str], bool]] = [
    ("invitation", "practical", [r"邀请信", r"邀请.{0,8}(参加|出席|到场|莅临)", r"诚邀", r"邀请外教", r"邀请.{0,6}教授"], True),
    ("complaint", "practical", [r"投诉信", r"投诉"], True),
    ("apology", "practical", [r"道歉信", r"道歉"], True),
    ("speech", "practical", [r"演讲稿", r"演讲词", r"发言稿", r"欢迎词", r"开幕词", r"致辞", r"欢迎辞", r"演讲比赛", r"作文比赛", r"英语演讲", r"以.{0,12}为题.{0,14}(演讲|作文|比赛)", r"参赛作文"], True),
    ("thanks", "practical", [r"感谢信", r"写信感谢", r"写一封.{0,4}感谢"], True),
    ("help", "practical", [r"求助信", r"寻求帮助", r"向你求助", r"请求.{0,4}帮助"], True),
    ("recommendation", "practical", [r"推荐信", r"写一封推荐", r"推荐你喜欢的"], True),
    ("application", "practical", [r"写一封求职信", r"求职信", r"写一封申请信", r"申请信", r"应聘", r"申请担任", r"申请加入", r"申请.{0,6}志愿", r"谋求.{0,6}职业"], True),
    ("suggestion", "practical", [r"写一封建议信", r"建议信", r"给.{0,6}建议", r"询问你的建议"], True),
    ("introduction", "practical", [r"介绍信", r"介绍.{0,10}景点", r"介绍.{0,10}(景区|名胜|地方)", r"推荐.{0,4}景点", r"景点介绍", r"推荐游览"], True),
    ("notice", "practical", [r"通知", r"启事"], True),
    ("letter", "practical", [r"书信", r"一封信", r"写封信", r"回信", r"邮件", r"email", r"E-mail", r"投稿", r"写信", r"短信", r"给.{0,8}写", r"回复.{0,8}邮件"], True),
]

# Argument subtypes, matched on the prompt outline.
ARGUMENT_RULES: list[tuple[str, list[str]]] = [
    ("proverb", [r"谚语", r"俗语", r"格言"]),
    ("picture-chart", [r"图表", r"下图", r"根据.{0,4}图", r"如图", r"数据.{0,6}反映"]),
    ("pros-cons", [r"利弊", r"好处和坏处", r"优点和缺点", r"利与弊", r"好处.{0,4}坏处", r"有利.{0,4}弊"]),
    ("cause", [r"原因", r"导致", r"为何"]),
    ("problem-solution", [r"解决", r"对策", r"如何.{0,8}(做|改进|提高)", r"解决办法", r"采取措施", r"应该.{0,6}(做|采取)"]),
    ("opinion", [r"你的观点", r"你的看法", r"观点选择", r"有人认为.{0,20}有人认为", r"有人说.{0,20}有人说", r"表明你的态度", r"你的态度"]),
    ("narrative", [r"记叙", r"描述你", r"叙述", r"的故事", r"介绍你.{0,6}(一天|生活)"]),
]

NUMBERED = re.compile(r"^\s*(?:[（(]?\d{1,2}[)）.、：:]|[①-⑩])\s*")
# A single line can carry several items: "1. 景点介绍；2. 推荐理由；3. 注意事项。"
INLINE_ITEM = re.compile(r"[（(]?([0-9①-⑩]{1,2})[)）.、]\s*")
# The paper's own question number, e.g. "46. 你是李华。…". Always two or three
# digits — the outline markers are single digits — so the two never collide.
QUESTION_NO = re.compile(r"^\s*\d{2,3}\.\s*")
WORD_LIMIT = re.compile(r"(?:不少于|不超过|约|大约|around|about|no less than|no more than)\s*(\d{2,3})\s*(?:词|words|word)", re.I)
GIVEN_OPENING_MARK = re.compile(r"(?:开头|首句|开头结尾|开头和结尾|首段).{0,12}(?:已(?:给出|写好|经给出)|给出|写好)")
REFS = re.compile(r"^参考词汇|^Words for Reference|^Suggested words|^参考单词", re.I)


def classify(prompt: str, outline: list[str]) -> tuple[str, str]:
    """Return (genre, kind) for one task prompt.

    The genre cue is looked for in the *task statement* (everything before the
    numbered outline), not in the outline itself. An outline may say "向他表示感谢"
    inside a job-application letter without making the task a thank-you letter.
    """
    p = prompt.replace("　", " ")
    statement = p
    if outline:
        # The outline starts at the first line that carries a numbered marker.
        for line in p.split("\n"):
            if NUMBERED.match(QUESTION_NO.sub("", line.strip())):
                statement = p[: p.find(line)]
                break

    for genre, kind, keys, _ in GENRE_RULES:
        for k in keys:
            if re.search(k, statement):
                return genre, kind

    for sub, keys in ARGUMENT_RULES:
        if any(re.search(k, p) for k in keys):
            return sub, "argument"
    return "argument", "argument"


def split_inline_items(text: str) -> list[str]:
    """Split "景点介绍；2. 推荐理由；3. 注意事项。" into the parts after each marker.

    The leading part (before the first marker) is the first item — the caller has
    already stripped the "1." prefix.
    """
    marks = list(INLINE_ITEM.finditer(text))
    if len(marks) < 2:
        return [text.strip()]
    out: list[str] = []
    lead = text[: marks[0].start()].strip(" ；;。.，,、")
    if lead:
        out.append(lead)
    for i, m in enumerate(marks):
        start = m.end()
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        piece = text[start:end].strip(" ；;。.，,、")
        if piece:
            out.append(piece)
    return out


def extract_outline(prompt: str) -> list[str]:
    """Pull the numbered content requirements out of the prompt.

    The requirement list is the run of consecutive numbered lines. It ends at the
    first non-numbered line that is not a continuation of the current item, so the
    trailing "注意：字数 100 词左右" notes never leak into the outline.
    """
    lines = [l.strip() for l in prompt.split("\n") if l.strip()]
    out: list[str] = []
    for raw in lines:
        l = QUESTION_NO.sub("", raw)
        if NUMBERED.match(l):
            body = NUMBERED.sub("", l).strip()
            out.extend(split_inline_items(body) or [body])
            continue
        # A lettered sub-item "(1) ..." counts as its own requirement.
        m = re.match(r"^[（(]?([a-zA-Z])[)）.]\s*(.+)$", l)
        if m and out:
            out.append(m.group(2).strip())
            continue
        # Continuation of the previous item (the same line wrapped) — only if the
        # previous item does not already end with a terminator.
        if out and out[-1] and not out[-1].endswith(("。", ".", "；", ";", "，", ",")):
            if REFS.match(l) or SECTION_END.match(l):
                break
            out[-1] = f"{out[-1]} {l}".strip()
            continue
        # Otherwise the requirement list has ended.
        if out:
            break
    return [o for o in out if o]


# Lines that close the requirement list even when they look like a continuation.
# The colon is required, so an outline item such as "注意事项。" is not mistaken
# for the trailing "注意：字数 100 词左右" block.
SECTION_END = re.compile(r"^(注意|Notes?|要求|参考词汇|参考单词|Words for Reference|Suggested words)\s*[:：]")


def clean_outline(outline: list[str]) -> list[str]:
    """Drop anything that leaked in from a trailing 参考词汇 / 注意 block."""
    cleaned: list[str] = []
    for o in outline:
        if SECTION_END.match(o):
            break
        cleaned.append(o)
    return cleaned


def extract_given_opening(prompt: str) -> str:
    """Return the opening lines the paper hands the candidate."""
    lines = [l.strip() for l in prompt.split("\n") if l.strip()]
    for i, l in enumerate(lines):
        if re.match(r"^(Dear|Hi|Hello|Hey|To:|From:|Subject:|各位|同学们|各位同学|Good morning|Good afternoon)", l):
            # the opening may span the next 1-2 lines
            chunk = [l]
            for nxt in lines[i + 1 : i + 3]:
                if re.match(r"^(Directions|注意|要求|参考|字数|\d)", nxt):
                    break
                if len(nxt) < 60 and not nxt.endswith(("。", ".", "?")):
                    chunk.append(nxt)
                else:
                    break
            return " ".join(chunk)
    return ""


def extract_hints(prompt: str) -> list[str]:
    hints: list[str] = []
    for l in prompt.split("\n"):
        s = l.strip()
        if REFS.match(s):
            body = re.sub(r"^[^：:]*[：:]", "", s)
            for part in re.split(r"[；;]", body):
                part = part.strip()
                if part:
                    hints.append(part)
    return hints


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}; run scripts/extract_exam_bank.py first")
    data = json.loads(BANK.read_text(encoding="utf-8"))
    tasks = data["tasks"]

    enriched: list[dict] = []
    for t in tasks:
        prompt = t["prompt"]
        outline = clean_outline(extract_outline(prompt))
        genre, kind = classify(prompt, outline)
        enriched.append({
            **t,
            "genre": genre,
            "kind": kind,
            "outline": outline,
            "wordLimit": (WORD_LIMIT.search(prompt).group(1) if WORD_LIMIT.search(prompt) else ""),
            "givenOpening": extract_given_opening(prompt),
            "hints": extract_hints(prompt),
            "hasGivenOpening": bool(GIVEN_OPENING_MARK.search(prompt)),
        })

    # ---- statistics
    by_genre: dict[str, dict] = {}
    gmap: dict[str, list[dict]] = defaultdict(list)
    for t in enriched:
        gmap[t["genre"]].append(t)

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

    by_province: dict[str, dict] = {}
    pmap: dict[str, list[dict]] = defaultdict(list)
    for t in enriched:
        pmap[t["province"]].append(t)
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

    n = len(enriched)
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
        "source": "docx/英语真题Word（StudyFlow 专升本真题题库导出）",
        "totalTasks": n,
        "provinces": len(by_province),
        "byGenre": dict(order),
        "byProvince": dict(sorted(by_province.items(), key=lambda kv: -kv[1]["total"])),
        "conventions": conventions,
        "tasks": enriched,
    }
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
