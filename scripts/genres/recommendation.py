from extract_writing import load, template, essay, vocab, meta, prompt

REL = "应用文/书信/推荐信/推荐信模板.docx"


def build():
    L = load(REL)
    person = [
        ("salutation", "称呼", 1),
        ("purpose", "表明推荐 + 与被推荐人的关系", 1),
        ("body", "推荐理由：表现 + 技能 + 品质", 1),
        ("closing", "郑重推荐 + 期待回复", 1),
        ("sign-off", "落款", 2),
    ]
    thing = [
        ("salutation", "称呼", 1),
        ("purpose", "表明推荐某物", 1),
        ("body", "优点 1/2 + 他人评价 + 特色", 1),
        ("closing", "相信对方会受益", 1),
        ("sign-off", "落款", 2),
    ]
    return {
        "meta": meta(
            "recommendation", "推荐信（介绍信）", "Letter of Recommendation", "🌟", "letter",
            "题目出现 recommend / 推荐（推荐某人去某公司/学校，或推荐某本书/某个地方）；介绍信也归入此类", 9,
            [
                ("第一段", "自我介绍 + 表明写信目的：推荐"),
                ("第二段", "推荐理由（优点：表现、技能、品质）"),
                ("第三段", "期望对方考虑 + 期待回复"),
            ],
            [
                "一定要在第一段说明信件类型",
                "开头必须有顶格的称呼，结尾必须有署名",
                "推荐“人”和推荐“物”是不同模板，审题先分清",
                "推荐人时注意 he/she/his/her 全文一致",
                "若只是回复朋友介绍一次活动或经历、谈感受，用模板四 · 介绍信（经历分享），不要硬套推荐模板",
            ],
            ["江西 2023：好友 Jason 五一来中国玩，推荐光明酒店", "四川 2022：介绍信 · 介绍四川一个知名景点"],
        ),
        "templates": [
            template(L, "模板一 · 推荐人", "推荐某人去某公司/学校（侧重在校/在职表现）", "Dear XXX,", person, nth=0),
            template(L, "模板二 · 推荐人", "推荐某人（侧重专业技能与适应能力）", "Dear XXX,", person, nth=1),
            template(L, "模板三 · 推荐物", "推荐一本书 / 一个地方 / 一件产品", "Dear XXX,", thing, nth=2),
        ],
        "essays": [
            essay(L, "recommendation-t1", "recommendation-2", "Dear Admissions Committee,"),
            essay(L, "recommendation-t2", "recommendation-1", "Dear Hiring Manager,"),
            essay(L, "recommendation-t3", "recommendation-3", "Dear Tom,"),
        ],
        "phraseGroups": [
            vocab(L, "机构相关", 109, 111),
            vocab(L, "人的优点", 112, 125),
            vocab(L, "物的优点", 126, 147),
        ],
        "prompts": [
            prompt(
                "recommendation-t1", "模拟题", False,
                "推荐学生参加国际交流项目",
                "你是四川大学的一名教授，优秀学生张伟正在申请斯坦福大学的国际交流项目。为他写一封推荐信。",
                [
                    "简要介绍你自己以及你与张伟的关系",
                    "推荐张伟的原因（学业表现、个人品质、相关经历）",
                    "对他能在交流项目中取得成功的信心",
                ],
                "至少 120 词",
            ),
            prompt(
                "recommendation-t2", "模拟题", False,
                "推荐下属申请软件开发工程师岗位",
                "你是华信科技有限公司技术部的李主管，下属王玥正在申请创科信息技术有限公司的软件开发工程师岗位，希望你为她写一封推荐信。",
                ["你的身份以及你与王玥的工作关系", "王玥的专业能力、实践经历和个人品质", "对她胜任该岗位的信心及推荐态度"],
                "120 词左右，格式规范，语气正式诚恳",
            ),
            prompt(
                "recommendation-t3", "模拟题", False,
                "给朋友推荐一本最喜欢的书",
                "给你的朋友汤姆写一封信，推荐一本你最喜欢的书，并说明推荐理由。",
                ["推荐哪本书", "推荐理由"],
                "不少于 100 词",
            ),
        ],
    }
