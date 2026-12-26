"""Turn the classified real-exam tasks into app-ready practice prompts.

For every practical (应用文) task in public/data/exam-stats.json this produces a
PracticePrompt-shaped record that the site can render in 套写 / 模拟实战:

  id           stable id (province-year)
  source       "四川 2023 真题" style label
  isSichuanReal  true for the 四川 papers
  title        a short Chinese title derived from the prompt
  scenario     the Chinese task statement (verbatim from the paper)
  requirements the numbered outline items (verbatim)
  hints        参考词汇, when the paper gives them
  wordLimit    the word count the paper asks for
  givenOpening the opening the paper supplies
  essay        the paper's own model answer (English, verbatim)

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
from exam_classify import analyze  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
STATS = ROOT / "public" / "data" / "exam-stats.json"
BANK = ROOT / "public" / "data" / "exam-bank.json"
OUT = ROOT / "public" / "data" / "exam-prompts.json"

# Genre label shown in the UI, mapped to the site's existing genre ids where possible.
GENRE_LABEL = {
    "invitation": "邀请信",
    "complaint": "投诉信",
    "apology": "道歉信",
    "thanks": "感谢信",
    "help": "求助信",
    "recommendation": "推荐信",
    "application": "申请信",
    "suggestion": "建议信",
    "introduction": "介绍信",
    "speech": "演讲稿",
    "notice": "通知",
    "letter": "书信",
    "argument": "议论文",
    "opinion": "观点选择型议论文",
    "cause": "原因分析型议论文",
    "pros-cons": "利弊型议论文",
    "problem-solution": "问题解决型议论文",
    "proverb": "谚语类议论文",
    "picture-chart": "图片图表类议论文",
    "narrative": "记叙类议论文",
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


PRONOUN = re.compile(r"(你|我|他|她|他们|她们|我们|您|某人)")


def extract_topic(prompt: str) -> str:
    """Best-effort topic phrase. Returns "" when nothing can be read out of the text.

    Sources, in order: a quoted topic, a quoted activity name, or the activity
    noun that follows 举办/介绍.
    """
    # Quoted topic that is clearly the essay topic.
    m = re.search(r"(?:主题为|题为|题目是|以)\s*[“\"']([^”\"']{2,40})[”\"']", prompt)
    if m:
        return m.group(1)
    # Quoted name of the activity / topic (中文引号内容优先).
    m = re.search(r"[“\"']([^”\"']{2,24})[”\"']", prompt)
    if m and re.search(r"[一-鿿]", m.group(1)):
        return m.group(1)
    # A named activity: 举办的国际交流会 / 组织的登山活动
    m = re.search(r"(?:举办|组织|进行|举行)(?:的)?([^，。；,;]{2,12}?(?:会|活动|比赛|晚会|讲座|仪式|课程))", prompt)
    if m:
        act = m.group(1).strip("的")
        if not PRONOUN.search(act):
            return act
    return ""


def build_title(task: dict) -> str:
    """Title = genre label (+ topic when the paper names one)."""
    cue = ""
    for genre, word in TITLE_CUE:
        if task["genre"] == genre:
            cue = word
            break
    if not cue:
        return GENRE_LABEL.get(task["genre"], task["genre"])
    base = f"{cue}信" if cue in ("邀请", "投诉", "道歉", "感谢", "求助", "推荐", "申请", "建议") else cue

    topic = extract_topic(task["prompt"])
    if topic and topic not in base and len(topic) <= 20:
        return f"{base}：{topic}"
    return base


def split_essay(essay: str) -> list[str]:
    """Split the model answer into paragraphs."""
    parts = [p.strip() for p in re.split(r"\n\s*\n|\n", essay) if p.strip()]
    return parts


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}; run scripts/extract_exam_bank.py first")
    bank = json.loads(BANK.read_text(encoding="utf-8"))

    prompts: list[dict] = []
    for raw_task in bank["tasks"]:
        t = {**raw_task, **analyze(raw_task["prompt"])}
        scenario = strip_directions(t["prompt"])
        # The Chinese statement = everything before the numbered outline.
        head = scenario
        for line in scenario.split("\n"):
            s = line.strip()
            if re.match(r"^\s*(?:[（(]?\d{1,2}[)）.、：:]|[①-⑩])\s*", s):
                head = scenario[: scenario.find(line)]
                break
        head = head.strip()

        # Requirements: keep only genuine content points. "字数约 100 词" and
        # "可以适当增加细节" are writing instructions, not content points.
        requirements = [
            r for r in t["outline"]
            if not re.match(r"^(字数|词数|可以适当|适当增加|请适当|行文|不得|注意|请注意|请用|格式|必须)", r)
        ]

        genre_label = GENRE_LABEL.get(t["genre"], t["genre"])
        word = t["wordLimit"]
        word_limit = f"约 {word} 词" if word else "100 词左右"

        prompts.append({
            "id": f"exam-{t['id']}",
            "province": t["province"],
            "year": t["year"],
            "genre": t["genre"],
            "genreLabel": genre_label,
            "kind": t["kind"],
            "source": f"{t['province']} {t['year']} 真题",
            "isSichuanReal": t["province"] == "四川",
            "title": build_title(t),
            "scenario": head,
            "requirements": requirements,
            "hints": t["hints"],
            "wordLimit": word_limit,
            "givenOpening": t["givenOpening"],
            "essayParagraphs": split_essay(t["essay"]),
            "analysis": t["analysis"],
        })

    payload = {
        "source": "docx/英语真题Word（StudyFlow 专升本真题题库导出）",
        "total": len(prompts),
        "prompts": prompts,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    by_genre: dict[str, int] = defaultdict(int)
    for p in prompts:
        by_genre[p["genreLabel"]] += 1
    print(f"wrote {OUT.name}: {len(prompts)} prompts")
    print("  应用文:", sum(v for k, v in by_genre.items() if k not in (
        "议论文", "观点选择型议论文", "原因分析型议论文", "利弊型议论文",
        "问题解决型议论文", "谚语类议论文", "图片图表类议论文", "记叙类议论文")))
    for k, v in sorted(by_genre.items(), key=lambda kv: -kv[1]):
        print(f"    {k}: {v}")


if __name__ == "__main__":
    main()
