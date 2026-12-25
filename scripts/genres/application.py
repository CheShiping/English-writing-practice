from extract_writing import load, template, essay, vocab, meta, prompt

REL = "应用文/书信/申请信/申请信模板.docx"


def build():
    L = load(REL)
    return {
        "meta": meta(
            "application", "申请信", "Letter of Application", "📄", "letter",
            "题目出现 apply for / 申请（求职、社团、志愿者）", 6,
            [
                ("第一段", "自我介绍 + 表明申请意向"),
                ("第二段", "阐述个人优势 + 适配理由"),
                ("第三段", "表达期许 + 感谢考虑"),
            ],
            [
                "一定要在第一段说明信件类型",
                "开头必须有顶格的称呼，结尾必须有署名",
                "申请信常见于求职、社团成员、活动志愿者",
            ],
            [
                "山东 2025：李华申请加入国际文旅创新团队",
                "山东 2015：申请经理助理职位 / 求职信",
                "江西 2021：李华申请中外学生交流活动的志愿者",
                "广东 2013：大学新生申请社团",
                "广东 2016：申请教师职业",
            ],
        ),
        "templates": [
            template(
                L, "模板一 · 社团/俱乐部/公司", "申请加入某个组织或成为成员",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "自我介绍 + 表明申请意向", 1),
                    ("body", "个人优势 + 相关经历", 1),
                    ("closing", "感谢考虑 + 期待机会", 1),
                    ("sign-off", "落款", 2),
                ],
                nth=0,
            ),
            template(
                L, "模板二 · 志愿者/求职", "申请某个岗位或志愿者职位",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "自我介绍 + 申请岗位 + 自信胜任", 1),
                    ("body", "个人能力 + 相关经验", 1),
                    ("closing", "承诺履职 + 请求机会", 1),
                    ("sign-off", "落款", 2),
                ],
                nth=1,
            ),
        ],
        "essays": [
            essay(L, "application-t1", "application-1", "Dear Mr. Smith,"),
            essay(L, "application-t2", "application-2", "Dear Sir/Madam,"),
        ],
        "phraseGroups": [
            vocab(L, "描述个人优点的词", 10, 21),
        ],
        "prompts": [
            prompt(
                "application-t1", "专项题型突破 P141", False,
                "应聘中文家教",
                "Mr. Smith 要帮他女儿找一个中文家教，请你发邮件应聘。",
                ["自我介绍", "自荐理由", "希望得到这份工作"],
                "不少于 100 词",
                hints=["tutor 家教"],
            ),
            prompt(
                "application-t2", "模拟题", False,
                "申请英语文化节志愿者",
                "学校将举办年度英语文化节，现招募志愿者协助组织活动。请你给活动负责人写一封申请信。",
                ["表达申请意愿及对活动的期待", "说明个人优势（如英语能力、沟通能力等）", "承诺履职尽责"],
                "100 词左右（开头和结尾已给出，不计入总词数）",
            ),
        ],
    }
