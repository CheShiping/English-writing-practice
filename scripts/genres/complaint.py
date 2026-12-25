from extract_writing import load, template, essay, vocab, meta, prompt

REL = "应用文/书信/投诉信/投诉信模板.docx"


def build():
    L = load(REL)
    product = [
        ("salutation", "称呼", 1),
        ("purpose", "自我介绍 + 表明投诉", 1),
        ("body", "产品问题 1/2 + 已尝试解决", 1),
        ("closing", "要求的补偿方式 + 期限", 1),
        ("sign-off", "结束语 + 落款", 3),
    ]
    service = [
        ("salutation", "称呼", 1),
        ("purpose", "自我介绍 + 表明投诉", 1),
        ("body", "投诉理由 1/2 + 当场未获回应", 1),
        ("closing", "要求的补偿 + 希望改进", 1),
        ("sign-off", "感谢关注 + 落款", 3),
    ]
    return {
        "meta": meta(
            "complaint", "投诉信", "Letter of Complaint", "💢", "letter",
            "题目出现 complaint / dissatisfied / 投诉（产品质量或服务态度）", 6,
            [
                ("第一段", "自我介绍 + 表明写信目的：投诉"),
                ("第二段", "投诉理由 / 事情经过"),
                ("第三段", "期望的补偿方式（全额退款 / 换新的 / 当事人道歉）"),
                ("第四段", "希望收到道歉 / 受到重视"),
            ],
            [
                "一定要在第一段说明信件类型",
                "开头必须有顶格的称呼，结尾必须有署名",
                "投诉对象通常是产品质量或服务态度/质量",
                "语气要坚定但不失礼：demand 可以用，但不要人身攻击",
            ],
            [
                "广东 2017：投诉旅行（酒店、饮食、交通及费用）",
                "黑龙江 2020：投诉酒店（床单不干净、无线网不通畅、热水不太热）",
                "山东 2011：投诉邻居（公寓内的邻居太吵了）",
            ],
        ),
        "templates": [
            template(L, "产品质量 · 模板一", "购买了有质量问题的产品，要求换货或退款", "Dear Sir/Madam,", product, nth=0),
            template(L, "产品质量 · 模板二", "强调自己一直是品牌老顾客，表达失望", "Dear Sir/Madam,", product, nth=1),
            template(L, "服务投诉 · 模板一", "在某个场所遭遇糟糕服务，当场投诉未果", "Dear _____,", service, nth=0),
            template(
                L, "服务投诉 · 模板二", "对服务不满，希望对方认真处理并给出补偿",
                "Dear Sir/Madam,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "说明来意 + 表达不满", 1),
                    ("body", "事件经过 + 第二个投诉理由", 1),
                    ("closing", "希望认真处理 + 培训员工 + 补偿", 1),
                    ("sign-off", "结束语 + 落款", 3),
                ],
                nth=2,
            ),
        ],
        "essays": [
            essay(L, "complaint-t1", "complaint-1", "Dear Sir/Madam,", nth=3),
            essay(L, "complaint-t2", "complaint-3", "Dear Manager,"),
        ],
        "phraseGroups": [
            vocab(L, "产品质量问题", 112, 130),
            vocab(L, "服务态度 / 质量问题", 131, 142),
        ],
        "prompts": [
            prompt(
                "complaint-t1", "专项题型突破 P147", False,
                "投诉手机质量问题",
                "一周前你在网上购买了一部某品牌手机，使用几天后发现手机频繁死机、电池续航短等问题。请你给该品牌客服写一封投诉信。",
                ["说明购买情况", "描述产品问题", "要求对方尽快给出解决方案，如换货、退款等"],
                "100 词左右",
            ),
            prompt(
                "complaint-t2", "模拟题", False,
                "投诉餐厅服务态度",
                "昨天你和朋友去一家连锁餐厅就餐，遭遇服务员态度冷漠、点餐失误且拒不道歉的问题。请你给餐厅经理写一封投诉信。",
                ["说明情况", "表达不满", "要求对方道歉及给出合理改进方案"],
                "100 词左右，格式规范",
            ),
        ],
    }
