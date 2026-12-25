from extract_writing import load, template, essay, meta, prompt

REL = "应用文/书信/求助信/求助信模板.docx"


def build():
    L = load(REL)
    parts = [
        ("salutation", "称呼", 1),
        ("purpose", "自我介绍 + 表明求助", 1),
        ("body", "遇到的困难 + 已尝试的解决办法", 1),
        ("closing", "表达感谢 + 期盼回复", 1),
        ("sign-off", "落款", 2),
    ]
    return {
        "meta": meta(
            "help", "求助信", "Letter of Request", "🆘", "letter",
            "题目出现 ask for help / 求助（向老师或专家请教学习、生活、工作上的问题）", 6,
            [
                ("第一段", "表明写信目的——寻求帮助"),
                ("第二段", "写明有哪方面的问题（困难 + 已尝试的解决办法）"),
                ("第三段", "表达感谢 + 期盼得到回复"),
            ],
            [
                "一定要在第一段说明信件类型",
                "开头必须有顶格的称呼，结尾必须有署名",
                "求助内容常见于生活、学习、工作三个方面",
            ],
            ["各省常考应用文，近年四川未考"],
        ),
        "templates": [
            template(L, "模板一", "向老师/前辈请求指导（侧重对方经验丰富）", "Dear XXX,", parts, nth=0),
            template(L, "模板二", "向专家求助（侧重自己已多方尝试仍未解决）", "Dear XXX,", parts, nth=1),
        ],
        "essays": [
            essay(L, "help-t1", "help-1", "Dear Mr. Tom,"),
            essay(L, "help-t2", "help-2", "Dear Ms. Kate,"),
        ],
        "phraseGroups": [],
        "prompts": [
            prompt(
                "help-t1", "专项题型突破 P145", False,
                "向外教求助英语口语",
                "你在英语学习方面遇到了一些问题，于是向你校的外籍老师 Tom 写一封求助信寻求帮助。",
                ["本人简介", "求助内容", "希望得到 Tom 的帮助"],
                "不少于 100 词",
            ),
            prompt(
                "help-t2", "专项题型突破 P146", False,
                "向外籍心理老师求助学业压力",
                "你正在为考试紧张复习，但最近遇到了一些问题导致无法集中精力学习。请你给你校的外籍心理老师 Kate 写一封求助信寻求帮助。",
                ["作业多，没有时间运动", "压力大，难以入睡", "希望得到 Kate 的帮助"],
                "不少于 100 词",
            ),
        ],
    }
