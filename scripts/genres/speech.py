from extract_writing import load, template, essay, meta, prompt

REL = "应用文/演讲稿/演讲稿模板.docx"


def build():
    L = load(REL)
    parts = [
        ("salutation", "称呼", 1),
        ("purpose", "开场白 + 点出主题", 1),
        ("body", "分点论述 First / Second / Third", 1),
        ("closing", "总结 + 发出号召", 1),
        ("sign-off", "结束语", 1),
    ]
    return {
        "meta": meta(
            "speech", "演讲稿", "Speech", "🎤", "speech",
            "题目出现 speech / 演讲（或要求以演讲形式分享某个话题）", 9,
            [
                ("称呼", "Ladies and gentlemen / dear students"),
                ("第一段", "开场白 + 点出主题"),
                ("第二段", "分点论述：Firstly… Secondly… Thirdly…"),
                ("第三段", "总结 + 发出号召"),
                ("结束语", "Thank you for listening!"),
            ],
            [
                "开头有称呼，结尾必须有 Thank you for listening",
                "第二段一定要分点（Firstly / Secondly / Thirdly）",
                "结尾发出号召：I sincerely hope that each and every one of you will take action",
            ],
            [
                "四川 2025：One Day without a Mobile Phone（没手机度过一天）",
                "江西 2024：关爱老人演讲稿",
                "福建 2024：AI 科技的演讲稿",
                "山西 2022：以主人身份写朋友聚会结束前的演讲词",
            ],
        ),
        "templates": [
            template(L, "模板一", "面向听众分享某个话题（含设问引入）", "Good morning, ladies and gentlemen,", parts, nth=0),
            template(L, "模板二", "面向同学发表演讲（话题备受关注）", "Good morning, dear students,", parts, nth=0),
        ],
        "essays": [
            essay(L, "speech-sc-2025", "speech-1", "Good morning, ladies and gentlemen,", nth=1),
            essay(L, "speech-t2", "speech-2", "Good afternoon everyone."),
        ],
        "phraseGroups": [],
        "prompts": [
            prompt(
                "speech-sc-2025", "四川 2025 真题", True,
                "One Day without a Mobile Phone",
                "学校英语协会举办写作比赛，请以“One Day without a Mobile Phone”为题写一篇参赛作文，描述你没有手机的一天生活。",
                ["描述没有手机的一天生活", "可以适当增加细节，使行文连贯"],
                "约 100 词",
            ),
            prompt(
                "speech-t2", "山西 2020 真题", False,
                "未来生活",
                "以“未来生活”为主题的英语演讲。",
                ["工作", "出行", "环境"],
                "100-120 词",
            ),
        ],
    }
