from extract_writing import load, template, essay, vocab, meta, prompt

REL = "应用文/书信/道歉信/道歉信模板.docx"


def build():
    L = load(REL)
    return {
        "meta": meta(
            "apology", "道歉信", "Letter of Apology", "🐣", "letter",
            "题目出现 apologize / sorry / 道歉（失约、犯错、损坏物品、误会）", 6,
            [
                ("第一段", "开门见山致歉 + 点明道歉事由"),
                ("第二段", "解释原因（适度委婉，不找借口）+ 表达愧疚 + 说明补救意愿"),
                ("第三段", "再次致歉 + 请求原谅 + 表达期许"),
            ],
            [
                "一定要在第一段说明信件类型",
                "开头必须有顶格的称呼，结尾必须有署名",
                "道歉信常见于失约、犯错、疏忽、误会",
            ],
            ["山西 2023：借了好友 Jack 的笔记本电脑，不慎在图书馆丢失，写道歉信"],
        ),
        "templates": [
            template(
                L, "模板一", "通用道歉：失约、迟到、疏忽、误会",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "开门见山致歉 + 点明事由", 1),
                    ("body", "解释原因 + 表达愧疚 + 希望弥补", 1),
                    ("closing", "再次致歉 + 请求原谅", 1),
                    ("sign-off", "落款", 2),
                ],
                nth=0,
            ),
            template(
                L, "模板二", "因犯错/损坏物品道歉，需要说明经过并提出补救",
                "Dear XXX,",
                [
                    ("salutation", "称呼", 1),
                    ("purpose", "表明道歉 + 点明事由", 1),
                    ("body", "事情经过 + 认识到错误", 1),
                    ("closing", "具体的弥补措施 + 请求原谅", 1),
                    ("sign-off", "落款", 2),
                ],
                nth=1,
            ),
        ],
        "essays": [
            essay(L, "apology-t1", "apology-1", "Dear Jim,"),
            essay(L, "apology-t2", "apology-2", "Dear Mark,"),
        ],
        "phraseGroups": [
            vocab(L, "工作错误的弥补方式", 77, 81),
            vocab(L, "物件损失的弥补方式", 82, 85),
        ],
        "prompts": [
            prompt(
                "apology-t1", "专项题型突破 P138", False,
                "因失约向英国好友 Jim 道歉",
                "你和英国好友 Jim 原定本周末一起外出，你因故不能赴约。请你用英文给他写一封电子邮件。",
                ["表达歉意并说明原因", "提出建议并给出理由"],
                "100 词左右（开头和结尾已给出，不计入总词数）",
            ),
            prompt(
                "apology-t2", "模拟题", False,
                "因损坏借来的小说向 Mark 道歉",
                "你借了英国好友 Mark 珍藏的英文原版小说，归还前不小心弄脏了书页并弄破了书角。请你用英文给他写一封电子邮件。",
                ["表达歉意并说明原因", "提出建议并给出理由"],
                "不少于 100 词",
            ),
        ],
    }
