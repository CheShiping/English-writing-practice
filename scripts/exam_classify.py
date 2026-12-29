"""Shared classification rules for the exam bank.

Both `classify_exam_tasks.py` (statistics) and `build_exam_prompts.py` (practice
prompts) need to read the same fields out of a Chinese task statement. Keeping
the rules here means the two scripts can never drift apart.

A task's genre is decided in two steps:

1. `exam_reviewed.json` — the hand-reviewed verdict for every task that has been
   read. A paper that only says "写一封信" does not name its genre; the genre is
   the letter's *purpose* (invite, apply, complain, …), which has to be read out
   of the content. That reading is recorded there, one line per task, with the
   reason, so the classification can be audited line by line.
2. The keyword rules below — only for a task that has not been reviewed yet
   (e.g. a paper newly added to docx/). A task the rules cannot place is
   reported by `scripts/audit_exam_genre.py` so it gets reviewed, instead of
   being dropped into a generic "letter" bucket.

There is deliberately no catch-all "letter" genre: a bucket that means "some
kind of letter" makes the exam statistics meaningless, because a thank-you
note and a job application would be counted as the same thing.
"""
from __future__ import annotations

import json
import pathlib
import re

_HERE = pathlib.Path(__file__).resolve().parent
REVIEWED_FILE = _HERE / "exam_reviewed.json"
ESSAY_OVERRIDES_FILE = _HERE / "exam_essay_overrides.json"

# The 10 practical genres, in the display order used across the site.
# 介绍信 is folded into 推荐信 (shown as 推荐信（介绍信）), so there is no 11th bar.
PRACTICAL_GENRES = [
    "invitation", "recommendation", "notice", "application", "speech",
    "suggestion", "thanks", "complaint", "help", "apology",
]
# The top three in that order are the high-frequency types.
HIGH_FREQ_GENRES = PRACTICAL_GENRES[:3]
# A task that is not essay writing at all (résumé, form filling).
OTHER_GENRE = "other"


def load_reviewed() -> dict[str, dict]:
    """task id -> {genre, reason} for every hand-reviewed task."""
    if not REVIEWED_FILE.exists():
        return {}
    rows = json.loads(REVIEWED_FILE.read_text(encoding="utf-8"))
    return {r["id"]: r for r in rows}


def load_essay_overrides() -> dict[str, dict]:
    """task id -> hand-reviewed model-answer override.

    The exam bank keeps each paper's verbatim model answer. For a paper whose
    answer does not follow the handout template the course actually teaches,
    exam_essay_overrides.json records an audited replacement plus its template
    binding and Chinese analysis. Both the prompt builder and the audit read
    this one file so data and validation can never drift apart.
    """
    if not ESSAY_OVERRIDES_FILE.exists():
        return {}
    rows = json.loads(ESSAY_OVERRIDES_FILE.read_text(encoding="utf-8"))
    return {r["id"]: r for r in rows["overrides"]}


def reviewed_genre(task_id: str, reviewed: dict[str, dict]) -> tuple[str, str]:
    """Return (genre or "", reason) from the review table; ("", "") if unreviewed."""
    row = reviewed.get(task_id)
    if not row:
        return "", ""
    return row["genre"], row.get("reason", "")


def reviewed_title_genre(task_id: str, reviewed: dict[str, dict]) -> str:
    """Genre used for the task title, so a merged category keeps its original wording.

    E.g. 介绍信 tasks are counted under 推荐信（介绍信）, but a paper that asks to
    introduce Sichuan sights is still titled 介绍信 rather than 推荐信.
    """
    return reviewed.get(task_id, {}).get("titleGenre", "")

# ---------------------------------------------------------------- genre rules
# "strong" cues name the genre outright ("写一封邀请信"); generic cues like
# 书信 must not fire on a mention inside the outline.
GENRE_RULES: list[tuple[str, str, list[str]]] = [
    ("invitation", "practical", [r"邀请信", r"邀请.{0,8}(参加|出席|到场|莅临)", r"诚邀", r"邀请外教", r"邀请.{0,6}教授"]),
    ("complaint", "practical", [r"投诉信", r"投诉"]),
    ("apology", "practical", [r"道歉信", r"道歉"]),
    ("speech", "practical", [r"演讲稿", r"演讲词", r"发言稿", r"欢迎词", r"开幕词", r"致辞", r"欢迎辞", r"演讲比赛", r"作文比赛", r"英语演讲", r"以.{0,12}为题.{0,14}(演讲|作文|比赛)", r"参赛作文"]),
    ("thanks", "practical", [r"感谢信", r"写信感谢", r"写一封.{0,4}感谢"]),
    ("help", "practical", [r"求助信", r"寻求帮助", r"向你求助", r"请求.{0,4}帮助"]),
    ("recommendation", "practical", [r"推荐信", r"写一封推荐", r"推荐你喜欢的", r"介绍信", r"介绍.{0,10}景点", r"介绍.{0,10}(景区|名胜|地方)", r"推荐.{0,4}景点", r"景点介绍", r"推荐游览"]),
    ("application", "practical", [r"写一封求职信", r"求职信", r"写一封申请信", r"申请信", r"应聘", r"申请担任", r"申请加入", r"申请.{0,6}志愿", r"谋求.{0,6}职业"]),
    ("suggestion", "practical", [r"写一封建议信", r"建议信", r"给.{0,6}建议", r"询问你的建议"]),
    ("notice", "practical", [r"通知", r"启事"]),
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
WORD_LIMIT = re.compile(
    r"(?:不少于|不超过|约|大约|around|about|no less than|no more than)\s*(\d{2,3})\s*(?:词|words|word)",
    re.I,
)
GIVEN_OPENING_MARK = re.compile(r"(?:开头|首句|开头结尾|开头和结尾|首段).{0,12}(?:已(?:给出|写好|经给出)|给出|写好)")
REFS = re.compile(r"^参考词汇|^Words for Reference|^Suggested words|^参考单词", re.I)
# Lines that close the requirement list even when they look like a continuation.
# The colon is required, so an outline item such as "注意事项。" is not mistaken
# for the trailing "注意：字数 100 词左右" block.
SECTION_END = re.compile(r"^(注意|Notes?|要求|参考词汇|参考单词|Words for Reference|Suggested words)\s*[:：]")


def split_inline_items(text: str) -> list[str]:
    """Split "景点介绍；2. 推荐理由；3. 注意事项。" into the parts after each marker."""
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


def clean_outline(outline: list[str]) -> list[str]:
    """Drop anything that leaked in from a trailing 参考词汇 / 注意 block."""
    cleaned: list[str] = []
    for o in outline:
        if SECTION_END.match(o):
            break
        cleaned.append(o)
    return cleaned


KIND_BY_GENRE: dict[str, str] = {g: "practical" for g in PRACTICAL_GENRES}
KIND_BY_GENRE[OTHER_GENRE] = "other"
KIND_BY_GENRE["unsorted"] = "other"


def kind_of(genre: str) -> str:
    """practical / argument / other for a genre id."""
    if genre in KIND_BY_GENRE:
        return KIND_BY_GENRE[genre]
    return "argument"


def classify(prompt: str, outline: list[str], task_id: str = "") -> tuple[str, str]:
    """Return (genre, kind) for one task prompt.

    The hand-reviewed verdict wins when the task has one. Otherwise the keyword
    rules run; a task they cannot place comes back as "unsorted" so that
    scripts/audit_exam_genre.py lists it for review.
    """
    reviewed = load_reviewed()
    return classify_with(prompt, outline, task_id, reviewed)


def classify_with(
    prompt: str, outline: list[str], task_id: str, reviewed: dict[str, dict]
) -> tuple[str, str]:
    genre, _ = reviewed_genre(task_id, reviewed)
    if genre:
        return genre, kind_of(genre)

    p = prompt.replace("　", " ")
    statement = p
    if outline:
        # The outline starts at the first line that carries a numbered marker.
        for line in p.split("\n"):
            if NUMBERED.match(QUESTION_NO.sub("", line.strip())):
                statement = p[: p.find(line)]
                break

    for genre, kind, keys in GENRE_RULES:
        for k in keys:
            if re.search(k, statement):
                return genre, kind

    for sub, keys in ARGUMENT_RULES:
        if any(re.search(k, p) for k in keys):
            return sub, "argument"
    # A paper that mentions no genre cue and no argument cue is almost always an
    # essay topic (my hobby, my plan); label it as a generic argument essay and
    # let the audit flag it. It must NOT become a catch-all "letter".
    return "argument", "argument"


def analyze(prompt: str, task_id: str = "", reviewed: dict[str, dict] | None = None) -> dict:
    """All the fields read out of one task statement."""
    if reviewed is None:
        reviewed = load_reviewed()
    outline = clean_outline(extract_outline(prompt))
    genre, kind = classify_with(prompt, outline, task_id, reviewed)
    _, reason = reviewed_genre(task_id, reviewed)
    m = WORD_LIMIT.search(prompt)
    return {
        "genre": genre,
        "kind": kind,
        "genreReason": reason,
        "titleGenre": reviewed_title_genre(task_id, reviewed) or genre,
        "outline": outline,
        "wordLimit": m.group(1) if m else "",
        "givenOpening": extract_given_opening(prompt),
        "hints": extract_hints(prompt),
        "hasGivenOpening": bool(GIVEN_OPENING_MARK.search(prompt)),
    }


def extract_given_opening(prompt: str) -> str:
    """Return the opening lines the paper hands the candidate."""
    lines = [l.strip() for l in prompt.split("\n") if l.strip()]
    for i, l in enumerate(lines):
        if re.match(r"^(Dear|Hi|Hello|Hey|To:|From:|Subject:|各位|同学们|各位同学|Good morning|Good afternoon)", l):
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



# ---------------------------------------------------------------- prompt text
# The fields below turn a raw paper into what the site shows. They live here, not
# in build_exam_prompts.py, because the exam statistics need the same title and
# task text: the evidence under a chart bar must be the very text the learner
# sees when they open that task.

GENRE_LABEL = {
    "invitation": "邀请信",
    "complaint": "投诉信",
    "apology": "道歉信",
    "thanks": "感谢信",
    "help": "求助信",
    "recommendation": "推荐信（介绍信）",
    "application": "申请信",
    "suggestion": "建议信",
    "introduction": "介绍信",
    "speech": "演讲稿",
    "notice": "通知",
    "argument": "议论文",
    "opinion": "观点选择型议论文",
    "cause": "原因分析型议论文",
    "pros-cons": "利弊型议论文",
    "problem-solution": "问题解决型议论文",
    "proverb": "谚语类议论文",
    "picture-chart": "图片图表类议论文",
    "narrative": "记叙类议论文",
    OTHER_GENRE: "简历 / 表格",
}

# Cue words that hint the genre, used to build a readable Chinese title.
TITLE_CUE = [
    ("invitation", "邀请"),
    ("complaint", "投诉"),
    ("apology", "道歉"),
    ("thanks", "感谢"),
    ("help", "求助"),
    ("recommendation", "推荐"),
    ("application", "申请"),
    ("suggestion", "建议"),
    ("introduction", "介绍"),
    ("speech", "演讲"),
    ("notice", "通知"),
]

PRONOUN = re.compile(r"(你|我|他|她|他们|她们|我们|您|某人)")


def strip_directions(prompt: str) -> str:
    """Remove the English boilerplate "Directions: ..." so the Chinese statement stands alone."""
    out = []
    for line in prompt.split("\n"):
        s = line.strip()
        if re.match(r"^Directions?\s*[:：]", s, re.I):
            continue
        out.append(line)
    text = "\n".join(out).strip()
    # Drop a leading question number like "46. "
    text = re.sub(r"^\s*\d{2,3}\.\s*", "", text)
    return text


def extract_topic(prompt: str) -> str:
    """Best-effort topic phrase. Returns "" when nothing can be read out of the text."""
    m = re.search(r"(?:主题为|题为|题目是|以)\s*[“\"']([^”\"']{2,40})[”\"']", prompt)
    if m:
        return m.group(1)
    m = re.search(r"[“\"']([^”\"']{2,24})[”\"']", prompt)
    if m and re.search(r"[一-鿿]", m.group(1)):
        return m.group(1)
    m = re.search(r"(?:举办|组织|进行|举行)(?:的)?([^，。；,;]{2,12}?(?:会|活动|比赛|晚会|讲座|仪式|课程))", prompt)
    if m:
        act = m.group(1).strip("的")
        if not PRONOUN.search(act):
            return act
    return ""


def build_title(genre: str, prompt: str) -> str:
    """Title = genre label (+ topic when the paper names one)."""
    cue = ""
    for g, word in TITLE_CUE:
        if genre == g:
            cue = word
            break
    if not cue:
        return GENRE_LABEL.get(genre, genre)
    base = f"{cue}信" if cue in ("邀请", "投诉", "道歉", "感谢", "求助", "推荐", "申请", "建议", "介绍") else cue

    topic = extract_topic(prompt)
    if topic and topic not in base and len(topic) <= 20:
        return f"{base}：{topic}"
    return base


# A requirement line that is a writing instruction rather than a content point.
# "注意事项" IS a numbered content point in several real papers (四川 2022/2023,
# 贵州 2024), so only bare "注意：" / "请注意" may be dropped here.
NOT_A_CONTENT_POINT = re.compile(r"^(字数|词数|可以适当|适当增加|请适当|行文|不得|注意[:：]|请注意|请用|格式|必须)")


def split_task(t: dict) -> dict:
    """The paper as PracticePrompt-shaped fields: title, scenario, requirements, word limit.

    `t` is a bank task merged with analyze(); nothing here is hand-written.
    """
    scenario = strip_directions(t["prompt"])
    # The Chinese statement = everything before the numbered outline.
    head = scenario
    for line in scenario.split("\n"):
        s = line.strip()
        if NUMBERED.match(QUESTION_NO.sub("", s)):
            head = scenario[: scenario.find(line)]
            break
    head = head.strip()
    word = t["wordLimit"]
    return {
        "id": f"exam-{t['id']}",
        "province": t["province"],
        "year": t["year"],
        "genre": t["genre"],
        "title": build_title(t.get("titleGenre") or t["genre"], t["prompt"]),
        "scenario": head,
        "requirements": [r for r in t["outline"] if not NOT_A_CONTENT_POINT.match(r)],
        "hints": t["hints"],
        "wordLimit": f"约 {word} 词" if word else "100 词左右",
        "givenOpening": t["givenOpening"],
    }
