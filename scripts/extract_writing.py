"""Extract writing handouts (docx) into src/data/*.json for the practice site.

All English and Chinese strings are copied verbatim from the source docx files.
Only structural metadata is declared here (in genres/*.py): where a template
starts, how many English lines each paragraph has, and the paragraph role.

Run:  python scripts/extract_writing.py
"""
import importlib
import json
import pathlib
import re
import sys

import docx

ROOT = pathlib.Path(__file__).resolve().parents[1]
DOCX = ROOT / "docx"
OUT = ROOT / "public" / "data"
CJK = re.compile(r"[\u4e00-\u9fff]")
HINT = re.compile(r"[（(][^（）()]*[\u4e00-\u9fff][^（）()]*[）)]")


def load(rel: str) -> list[str]:
    d = docx.Document(str(DOCX / rel))
    return [p.text.strip() for p in d.paragraphs if p.text.strip()]


def is_en(s: str) -> bool:
    """English handout line.

    Template lines embed Chinese hints in brackets (______（活动名称）); strip those first.
    A line is English when it starts with a Latin letter or, after removing hints, has no Chinese.
    """
    if s == "Notice":
        return True
    bare = HINT.sub("", s)
    if re.match(r"^[A-Za-z]", bare):
        return True
    return not CJK.search(bare) and bool(re.search(r"[A-Za-z]{2,}", bare))


def is_marker(s: str) -> bool:
    return s in {"翻译：", "中文翻译：", "中文翻译；"} or s.startswith("中文翻译")


def index_of(lines: list[str], prefix: str, after: int = -1, nth: int = 0) -> int:
    hits = [i for i in range(after + 1, len(lines)) if lines[i].startswith(prefix)]
    if len(hits) <= nth:
        raise SystemExit(f"not found: {prefix!r} (nth={nth}, after={after}) in {lines[0][:30]}")
    return hits[nth]


def english_block(lines: list[str], start: int) -> list[str]:
    out = []
    i = start
    while i < len(lines) and is_en(lines[i]):
        out.append(lines[i])
        i += 1
    return out


def chinese_block_after(lines: list[str], start: int) -> list[str]:
    """Chinese translation lines following the English block that ends just before `start`.

    Skips the translation marker (翻译： / 中文翻译：) and any blank heading lines so the first
    Chinese line lines up with the first English line.
    """
    i = start
    while i < len(lines) and (is_marker(lines[i]) or is_en(lines[i])):
        i += 1
    out = []
    while i < len(lines) and not is_en(lines[i]) and not is_marker(lines[i]) and CJK.search(lines[i]):
        out.append(lines[i])
        i += 1
    return out

def pair(en: list[str], zh: list[str], where: str) -> list[dict]:
    if len(zh) < len(en):
        print(f"  ! {where}: zh shorter than en ({len(zh)}<{len(en)}), padding", file=sys.stderr)
    return [{"en": e, "zh": zh[i] if i < len(zh) else ""} for i, e in enumerate(en)]


def template(lines, name, when, first_line, parts, zh_offset=0, nth=0, max_lines=None):
    """A template: English block from `first_line`, paired with its Chinese translation block.

    parts: list of (role, label, n_lines) in order; the sum of n_lines == number of English lines.
    zh_offset: number of leading Chinese lines (e.g. a salutation the handout omitted in English)
               to skip before aligning.
    nth: which occurrence of `first_line` to use (handouts repeat 'Dear XXX,' for every template).
    max_lines: cap the English block when the handout runs a template and its sample essay together
               with no translation marker in between.
    """
    start = index_of(lines, first_line, nth=nth)
    en = english_block(lines, start)
    if max_lines:
        en = en[:max_lines]
    zh = chinese_block_after(lines, start + len(en))
    if zh_offset:
        zh = zh[zh_offset:]
    rows = pair(en, zh, name)
    if sum(n for _, _, n in parts) != len(rows):
        raise SystemExit(f"{name}: parts sum {sum(n for _,_,n in parts)} != {len(rows)} english lines\n" + "\n".join(en))
    paragraphs, c = [], 0
    for role, label, n in parts:
        paragraphs.append({"role": role, "label": label, "lines": rows[c:c + n]})
        c += n
    return {"name": name, "when": when, "paragraphs": paragraphs}


def meta(id, name, english_name, emoji, group, cue, priority, structure, tips, exam_history) -> dict:
    return {
        "id": id,
        "name": name,
        "englishName": english_name,
        "emoji": emoji,
        "group": group,
        "cue": cue,
        "priority": priority,
        "structure": [{"label": a, "desc": b} for a, b in structure],
        "tips": tips,
        "examHistory": exam_history,
    }


def prompt(id, source, is_sichuan_real, title, scenario, requirements, word_limit, hints=None, given_opening=None) -> dict:
    p = {
        "id": id,
        "source": source,
        "isSichuanReal": is_sichuan_real,
        "title": title,
        "scenario": scenario,
        "requirements": requirements,
        "wordLimit": word_limit,
    }
    if hints:
        p["hints"] = hints
    if given_opening:
        p["givenOpening"] = given_opening
    return p


def number_templates(data: dict, genre: str) -> dict:
    """Give templates stable ids `genre-N` so essays can reference them by `genre-N`."""
    for i, t in enumerate(data["templates"], start=1):
        t["id"] = f"{genre}-{i}"
    # every essay must point at an existing prompt and template
    prompt_ids = {p["id"] for p in data.get("prompts", [])}
    template_ids = {t["id"] for t in data["templates"]}
    for e in data["essays"]:
        if e["promptId"] not in prompt_ids:
            raise SystemExit(f"{genre}: essay references unknown prompt {e['promptId']!r}")
        if e["templateId"] not in template_ids:
            raise SystemExit(f"{genre}: essay references unknown template {e['templateId']!r}")
    # prompts with a model essay can be used for guided drafting; others are mock-exam only
    essay_prompt_ids = {e["promptId"] for e in data["essays"]}
    for p in data.get("prompts", []):
        p["hasEssay"] = p["id"] in essay_prompt_ids
    return data


def essay(lines, prompt_id, template_id, first_line, zh_marker="中文翻译", nth=0, max_lines=None, zh_offset=0):
    """A model essay: English block from `first_line` paired with the Chinese block after `zh_marker`.

    max_lines: cap the English block (used when a sample essay is followed directly by another
               English block with no translation marker in between).
    zh_offset: leading Chinese lines to skip (e.g. the essay's Chinese title line).
    """
    start = index_of(lines, first_line, nth=nth)
    en = english_block(lines, start)
    if max_lines:
        en = en[:max_lines]
    # some handouts give the English essay only, with no translation marker
    try:
        m = index_of(lines, zh_marker, start)
    except SystemExit:
        return {"promptId": prompt_id, "templateId": template_id,
                "paragraphs": [{"en": e, "zh": ""} for e in en]}
    zh = chinese_block_after(lines, m)
    if zh_offset:
        zh = zh[zh_offset:]
    rows = pair(en, zh, prompt_id)
    return {"promptId": prompt_id, "templateId": template_id, "paragraphs": rows}


def vocab_pairs(lines, title, start, end) -> dict:
    """Vocabulary written as an English line followed by its Chinese line (two-line format)."""
    items = []
    i = start
    while i < end:
        if is_en(lines[i]) and i + 1 < end and not is_en(lines[i + 1]) and CJK.search(lines[i + 1]):
            items.append({"en": lines[i].lstrip("- ").strip(), "zh": lines[i + 1].strip()})
            i += 2
        else:
            i += 1
    return {"title": title, "items": items}

def phrases(lines, title, first_line, count):
    """`count` consecutive EN/ZH pairs starting at `first_line`."""
    start = index_of(lines, first_line)
    items = []
    i = start
    while len(items) < count:
        if is_en(lines[i]):
            zh = lines[i + 1] if i + 1 < len(lines) and not is_en(lines[i + 1]) and CJK.search(lines[i + 1]) else ""
            items.append({"en": lines[i], "zh": zh})
            i += 2 if zh else 1
        else:
            i += 1
    return {"title": title, "items": items}


def _split_pair(s: str) -> tuple[str, str]:
    """Split a vocabulary line into (english, chinese).

    Handout lines come in three shapes:
      'scratches 划痕'              english first, separated by space / colon
      '和父母/老师交流 talk to...'   chinese first
      'vomit呕吐'                   no separator
      'promotion on work'           english only
    """
    sep = re.compile(r"[ \t\u3000]+|[：:]+")
    # position of first Chinese run and first Latin run
    first_cjk = CJK.search(s)
    first_latin = re.search(r"[A-Za-z]", s)
    if not first_cjk:
        return s.strip(), ""
    if not first_latin:
        return "", s.strip()
    if first_cjk.start() < first_latin.start():
        head, tail = s[: first_latin.start()], s[first_latin.start():]
        return tail.strip(" \t：:—-"), head.strip(" \t：:—-")
    # english first: english part ends where Chinese begins (allowing a separator)
    head, tail = s[: first_cjk.start()], s[first_cjk.start():]
    return head.strip(" \t：:—-"), tail.strip(" \t：:—-")


def vocab(lines, title, start, end) -> dict:
    """Topic vocabulary: lines[start:end], each line an English/Chinese pair in either order."""
    items = []
    for raw in lines[start:end]:
        s = raw.strip()
        if not s or is_marker(s):
            continue
        en, zh = _split_pair(s)
        if en or zh:
            items.append({"en": en, "zh": zh})
    return {"title": title, "items": items}


def emit(name: str, data) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    n = json.dumps(data, ensure_ascii=False)
    print(f"wrote {name}.json  ({len(n):,} chars)")


ADDITIONS = ROOT / "scripts" / "genre_additions.json"


def apply_additions(data: dict, genre: str) -> dict:
    """Merge hand-reviewed add-on prompts/essays/phraseGroups into a genre dataset.

    Per AGENTS.md, exercises reuse existing handout templates (flexible slot
    filling, no new templates), so genre_additions.json normally carries only
    prompts, essays and phraseGroups with full EN/ZH pairs.
    """
    if not ADDITIONS.exists():
        return data
    rows = json.loads(ADDITIONS.read_text(encoding="utf-8"))["entries"]
    entry = next((r for r in rows if r["genre"] == genre), None)
    if not entry:
        return data
    for i, t in enumerate(entry.get("templates", []), start=len(data["templates"]) + 1):
        t["id"] = f"{genre}-{i}"
        data["templates"].append(t)
    by_name = {t["name"]: t["id"] for t in entry.get("templates", [])}
    for e in entry.get("essays", []):
        e["templateId"] = by_name.get(e["templateId"], e["templateId"])
        data["essays"].append(e)
    data["prompts"].extend(entry.get("prompts", []))
    data["phraseGroups"].extend(entry.get("phraseGroups", []))
    return data


def build(module_name: str, out_name: str) -> None:
    sys.path.insert(0, str(ROOT / "scripts" / "genres"))
    mod = importlib.import_module(module_name)
    data = apply_additions(mod.build(), out_name)
    data = number_templates(data, out_name)
    emit(out_name, data)


if __name__ == "__main__":
    targets = sys.argv[1:] or [
        "invitation", "suggestion", "thanks", "complaint", "recommendation",
        "help", "application", "apology", "speech", "notice",
        "pros-cons", "cause", "problem-solution", "opinion", "picture-chart", "proverb",
    ]
    for t in targets:
        if t in ("pros-cons", "cause", "problem-solution", "opinion", "picture-chart", "proverb"):
            sys.path.insert(0, str(ROOT / "scripts" / "genres"))
            import argument
            # Argumentative genres stay lean (范文 + 结构 + 题目), but a hand-reviewed
            # exercise may still be added through the same additions pipeline.
            emit(t, number_templates(apply_additions(argument.build_arg(t), t), t))
        else:
            build(t, t)
