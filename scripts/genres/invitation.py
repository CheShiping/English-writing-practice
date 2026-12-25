from extract_writing import load, template, essay, phrases, meta, prompt

REL = "应用文/书信/邀请信/邀请信模板.docx"


def build():
    L = load(REL)
    return {
        "meta": meta(
            "invitation", "邀请信", "Letter of Invitation", "💌", "letter",
            "题目出现 invite / 邀请（外教、朋友、教授参加活动）", 10,
            [
                ("第一段", "打招呼 + 写信目的：邀请对方参加某活动（点明活动名称、时间、地点）"),
                ("第二段", "活动目的 + 活动内容（写全题目给出的要点）"),
                ("第三段", "注意事项（穿着、携带物品、安全、准时）"),
                ("第四段", "表达期待 + 请对方在某个日期前回复"),
            ],
            [
                "第一段必须点明这是邀请信，并写清活动名称、时间、地点三要素",
                "活动目的、活动内容、注意事项三类要点要逐条对应题目要求",
                "结尾给出“回复截止日期”是邀请信的加分细节",
            ],
            [
                "四川 2023：邀请外教参加“世界地球日”登山活动",
                "四川 2024：邀请信 · 国际交流会活动",
                "湖南 2024：介绍龙舟队并邀请参加",
                "辽宁 2023：参加中国文化日",
                "黑龙江 2023：去敬老院过国庆节",
                "安徽 2020：家乡旅行",
                "广东 2022：端午活动邀请邮件",
            ],
        ),
        "templates": [
            template(
                L, "模板一 · 万能邀请", "大多数邀请活动题目；需要写注意事项时尤其好用",
                "I am writing to invite you to a wonderful event",
                [
                    ("purpose", "目的：邀请 + 时间地点", 1),
                    ("body", "活动目的 + 活动内容 + 注意事项", 1),
                    ("closing", "期待 + 回复日期", 1),
                    ("sign-off", "落款", 2),
                ],
                zh_offset=1,
            ),
            template(
                L, "模板二 · 登山/出游类", "有集合地点、行程安排的活动（登山、郊游、志愿服务）",
                "I am writing to extend a warm invitation",
                [
                    ("purpose", "目的：邀请 + 活动主旨", 1),
                    ("body", "集合 + 行程", 1),
                    ("closing", "期待 + 尽快回复", 1),
                    ("sign-off", "落款", 2),
                ],
                zh_offset=1,
            ),
        ],
        "essays": [
            essay(L, "invitation-sc-2023", "invitation-1", "Dear prof. Smith"),
        ],
        "phraseGroups": [
            phrases(L, "篇首 · 发出邀请", "I am delighted to invite you to...", 6),
            phrases(L, "篇中 · 时间地点与安排", "The event will take place on [date]", 4),
            phrases(L, "篇尾 · 期待出席", "We look forward to celebrating with you.", 4),
            phrases(L, "活动内容", "Interactive activities:", 3),
            phrases(L, "注意事项", "Safety first:", 6),
        ],
        "prompts": [
            prompt(
                "invitation-sc-2023", "四川 2023 真题", True,
                "邀请外教参加世界地球日登山活动",
                "你叫李夏，你要邀请你的外教史密斯教授参加你们班 4 月 22 日以“世界地球日”为主题的登山活动。请给他写一封邀请信。",
                ["活动目的", "活动时间和地点", "注意事项"],
                "100 词左右（开头已给出，不计入总词数）",
                hints=["the World Earth Day", "mountain climbing", "environment"],
                given_opening="Dear Prof. Smith,",
            ),
            prompt(
                "invitation-sc-2024", "四川 2024 真题", True,
                "邀请参加国际交流会活动",
                "学校将举办国际交流会活动，请你写一封邀请信，邀请对方参加。",
                ["自我介绍", "活动时间与地点", "活动内容", "期待对方参加"],
                "不少于 100 词",
            ),
        ],
    }
