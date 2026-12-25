from extract_writing import load, template, essay, vocab, meta, prompt

REL = "应用文/书信/感谢信/感谢信模板.docx"


def build():
    L = load(REL)
    return {
        "meta": meta(
            "thanks", "感谢信", "Letter of Thanks", "🎀", "letter",
            "题目出现 thank / gratitude / 感谢（感谢老师、寄宿家庭、朋友的帮助或款待）", 6,
            [
                ("第一段", "表明写信目的——表达感谢"),
                ("第二段", "① 描述对方给予的具体帮助 ② 此帮助带来的直观好处 + 心理上的好处"),
                ("第三段", "再次诚挚地表达感谢 + 期盼得到回复"),
            ],
            [
                "一定要在第一段说明信件类型",
                "开头必须有顶格的称呼，结尾必须有署名",
                "常见感谢对象：寄宿家庭 / 教授老师 / 推荐人",
                "感谢的内容可从生活上 / 工作上 / 学业上三个方向展开",
            ],
            ["各省常考应用文，近年四川未考，属于“隔几年可能出现”的类型"],
        ),
        "templates": [
            template(
                L, "模板一", "通用感谢：感谢某人的具体帮助或支持",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "目的：表达感谢", 1),
                    ("body", "对方给予的帮助 + 带来的好处", 1),
                    ("closing", "再次感谢", 1),
                    ("sign-off", "落款", 2),
                ],
                nth=0,
            ),
            template(
                L, "模板二", "感谢款待/关心：突出对方的善意与自己的收获",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "目的：表达诚挚感谢", 1),
                    ("body", "没有对方的帮助就不会有……（具体事例）", 1),
                    ("closing", "再次感谢 + 回报意愿", 1),
                    ("sign-off", "落款", 2),
                ],
                nth=1,
            ),
        ],
        "essays": [
            essay(L, "thanks-t1", "thanks-1", "Dear Mr. Brown,"),
            essay(L, "thanks-t2", "thanks-2", "Dear Mr. and Mrs. Johnson,"),
        ],
        "phraseGroups": [
            vocab(L, "生活上的照顾", 42, 46),
            vocab(L, "工作上的帮助", 47, 56),
            vocab(L, "学业上的帮助", 57, 64),
        ],
        "prompts": [
            prompt(
                "thanks-t1", "专项题型突破 P134", False,
                "感谢外教对英语戏剧比赛的指导",
                "在外教 Mr. Brown 的指导下，你在学校组织的英语戏剧大赛（English Opera Competition）中获得了一等奖。请给 Mr. Brown 写一封感谢信。",
                ["对 Mr. Brown 表示感谢", "Mr. Brown 的帮助、你取得的进步及比赛结果", "邀请 Mr. Brown 到家里做客"],
                "100 词左右（开头和结尾已给出，不计入总词数）",
            ),
            prompt(
                "thanks-t2", "专项题型突破 P135", False,
                "感谢 Johnson 夫妇的热情款待",
                "你刚从英国回来，在英国受到 Mr. and Mrs. Johnson 的热情款待。请给主人写一封感谢信。",
                [
                    "因主人热情款待，英国之行非常愉快",
                    "称赞 Mrs. Johnson 的厨艺，特别是她为你做的中国菜",
                    "回忆 Mr. Johnson 周末开车带你游玩",
                    "邀请 Johnson 夫妇访问中国",
                ],
                "不少于 100 词",
            ),
        ],
    }
