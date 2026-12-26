from extract_writing import load, template, essay, vocab, meta, prompt

REL = "应用文/通知/通知类作文模板及范文.docx"


def build():
    L = load(REL)
    return {
        "meta": meta(
            "notice", "通知", "Notice", "📌", "notice",
            "题目出现 notice / 通知（代表社团、公司、学校发布活动或会议通知）", 9,
            [
                ("标题", "第一行居中写 Notice"),
                ("称呼", "Dear club members / Dear students / Dear all colleagues"),
                ("第一段", "告知活动 + 活动目的"),
                ("第二段", "时间地点 + 内容/议程 + 注意事项"),
                ("第三段", "联系方式 + 期待参与"),
                ("落款", "发布单位 + 日期"),
            ],
            [
                "通知的落款是“发布单位 + 日期”，不是 Li Hua",
                "时间、地点、目的、内容、注意事项五要素写全",
            ],
            [
                "湖北 2022：通知 · 讲座",
                "广东 2020：通知 · 讲座",
                "广东 2019：外资互联网企业在我校大礼堂举办招聘会",
                "广东 2015：举办英语演讲比赛",
            ],
        ),
        "templates": [
            template(
                L, "模板一 · 万能通知", "活动/演练类通知：时间地点 + 目的内容 + 注意事项",
                "We are pleased to inform you",
                [
                    ("purpose", "告知活动 + 目的", 1),
                    ("body", "时间地点 + 内容 + 注意事项", 1),
                    ("closing", "联系方式 + 期待参与", 1),
                ],
            ),
            template(
                L, "模板二 · 活动通知", "突出活动亮点（三个亮点并列）",
                "We are excited to announce that an _______",
                [
                    ("purpose", "宣布活动 + 目的", 1),
                    ("body", "时间地点 + 三大亮点 + 注意事项", 1),
                    ("closing", "联系人 + 期待参与", 1),
                ],
            ),
            template(
                L, "模板三 · 会议通知", "会议通知：起止时间 + 议程 + 参会要求",
                "This is to notify you that a _______",
                [
                    ("purpose", "告知会议 + 目的", 1),
                    ("body", "时间地点 + 议程 + 要求", 1),
                    ("closing", "联系人 + 感谢出席", 1),
                ],
                max_lines=3,
            ),
        ],
        "essays": [
            essay(L, "notice-t1", "notice-1", "Dear club members,"),
            essay(L, "notice-t2", "notice-2", "Dear students,"),
            essay(L, "notice-t3", "notice-3", "Dear all colleagues,", max_lines=6),
        ],
        "phraseGroups": [
            vocab(L, "活动目的常见表达", 81, 86),
            vocab(L, "注意事项", 86, 93),
            vocab(L, "发布单位", 93, 106),
        ],
        "prompts": [
            prompt(
                "notice-t1", "模拟题", False,
                "消防演练通知",
                "你校英语俱乐部计划组织一场消防演练（fire practice），请你代表俱乐部用英文写一则通知。",
                ["时间和地点", "目的和内容", "注意事项"],
                "不少于 100 词",
            ),
            prompt(
                "notice-t2", "模拟题", False,
                "跨文化交流活动通知",
                "你校文化交流俱乐部计划组织一场跨文化交流活动，请你代表俱乐部用英文写一则通知。",
                ["时间和地点", "目的和内容", "注意事项"],
                "不少于 100 词",
            ),
            prompt(
                "notice-t3", "模拟题", False,
                "季度业务回顾会议通知",
                "以公司管理层名义写一则季度业务回顾会议通知。",
                ["会议时间、地点", "主要议程", "参会要求"],
                "100 词左右",
            ),
        ],
    }
