from extract_writing import load, template, essay, vocab, meta, prompt

REL = "应用文/书信/建议信/建议信模板.docx"


def build():
    L = load(REL)
    return {
        "meta": meta(
            "suggestion", "建议信", "Letter of Suggestion", "💡", "letter",
            "题目出现 suggestion / advice / 建议（就某个问题提建议，或回复他人求助）", 7,
            [
                ("第一段", "说明来意：就______提出建议（一定要点明是建议信）"),
                ("第二段", "针对问题类：问题 + 不良影响；回复求助类：表达理解 + 给出实质建议"),
                ("第三段", "解决办法 1/2/3 + 每条建议带来的好处"),
                ("第四段", "总结 + 期待对方考虑 / 期待来信"),
            ],
            [
                "第一段一定要说明信件类型：I'm writing to offer some suggestions on...",
                "每条建议后面跟一句“好处”，句子立刻变长且有逻辑",
                "针对问题提建议和回复他人求助是两个模板，审题时先判断是哪一种",
            ],
            [
                "四川近年未单独考查；与 2026 年“给大一新生的一封信”同属劝告/建议语气，可迁移",
                "建议信是各省高频应用文，务必准备",
            ],
        ),
        "templates": [
            template(
                L, "模板一 · 针对问题提建议", "向机构/负责人指出问题并提出改进方案",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "目的：就某事提建议", 1),
                    ("body", "问题 + 不良影响", 1),
                    ("detail", "建议 1/2/3 + 各自的好处", 1),
                    ("closing", "总结 + 期待采纳", 1),
                    ("sign-off", "落款", 2),
                ],
                nth=0,
            ),
            template(
                L, "模板二 · 回复他人求助", "朋友/同学来信求助，你给出建议",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "理解对方 + 表明给建议", 1),
                    ("detail", "建议的具体做法 1/2/3", 1),
                    ("closing", "相信建议有用 + 随时联系", 1),
                    ("sign-off", "祝福 + 落款", 3),
                ],
                nth=1,
            ),
        ],
        "essays": [
            essay(L, "suggestion-t1", "suggestion-2", "Dear Rebecca,"),
            essay(L, "suggestion-t2", "suggestion-1", "Dear International Olympic Committee,"),
        ],
        "phraseGroups": [
            vocab(L, "对方求助的方面", 89, 92),
            vocab(L, "解决方式", 93, 100),
            vocab(L, "国际赛事/会议 · 常见问题", 102, 107),
            vocab(L, "国际赛事/会议 · 解决方式", 108, 113),
        ],
        "prompts": [
            prompt(
                "suggestion-t1", "专项题型突破 P130", False,
                "回复笔友 Rebecca 的焦虑求助",
                "你的笔友 Rebecca 在来信中表示，自从进入高中以来一直在为学习生活中遇到很多不顺心的事情十分焦虑、烦恼不已。请你给她写一封 E-mail。",
                ["表示理解和安慰", "提出建议", "表达希望"],
                "100 词左右",
            ),
            prompt(
                "suggestion-t2", "模拟题", False,
                "向国际奥委会建议奥运文化传播方案",
                "为更好地通过奥运会传播主办国文化、促进各国运动员与观众的文化交流，国际奥委会面向全球征集建议。请你以李华身份写一封建议信。",
                ["说明写信目的", "指出当前问题", "提出具体的文化传播与交流方案"],
                "不少于 100 词",
            ),
        ],
    }
