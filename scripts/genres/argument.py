"""议论文（精简）：每种取一篇完整范文 + 结构说明 + 题目，供“模板速览”使用。

精简定位：范文英文逐字取自讲义；讲义有中文翻译时一并带上，没有则留空。
"""
from extract_writing import load, template, essay, vocab, meta, prompt

FILES = {
    "pros-cons": ("议论文/利弊型议论文/利弊型议论文模板.docx", "利弊型议论文", "Pros and Cons", "⚖️",
                  "题目出现 advantage / disadvantage / 利弊 / merit / demerit", 8,
                  [("第一段", "引出现象 + 不同人看法不同"), ("第二段", "优点 1/2 + 举例"),
                   ("第三段", "However + 缺点 1/2 + 举例"), ("第四段", "总结：扬长避短")],
                  "In recent years, ______（主题） has become a subject of widespread discussion",
                  [("purpose", "引出现象 + 不同看法", 1), ("body", "优点 1/2 + 举例", 1),
                   ("detail", "However + 缺点 1/2 + 举例", 1), ("closing", "总结：扬长避短", 1)],
                  "In recent years, part-time work for college students has become", 1),
    "cause": ("议论文/原因分析型议论文/原因分析型议论文模板.docx", "原因分析型议论文", "Cause Analysis", "🔍",
              "题目出现 cause / reason / why / 原因", 5,
              [("第一段", "背景 + 引出现象 + 指出有几点原因"), ("第二段", "原因 1/2/3 + 各自论据"),
               ("第三段", "总结：现象是这些原因共同作用的结果")],
              "In recent years, ______ （现象）has become an increasingly",
              [("purpose", "引出现象 + 有几点原因", 1), ("body", "原因 1/2/3 + 论据", 1), ("closing", "总结", 1)],
              "In recent years, excessive spending among college students has become", 1),
    "problem-solution": ("议论文/问题解决型议论文/问题解决型议论文模板.docx", "问题解决型议论文", "Problem and Solution", "🛠️",
                         "题目出现 how to / measures / solutions / 怎么做 / 怎么解决", 8,
                         [("第一段", "背景 + 问题已引起关注"), ("第二段", "分析原因 1/2"),
                          ("第三段", "解决措施：政府 / 个人 / 机构"), ("第四段", "总结 + 克服困难的信心")],
                         "In recent years, ______ （现象）has aroused widespread concern",
                         [("purpose", "背景 + 问题已引起关注", 1), ("body", "分析原因 1/2", 1),
                          ("detail", "解决措施：政府 / 个人 / 机构", 1), ("closing", "总结 + 信心", 1)],
                         "In recent years, many wild animals are in the danger of extinction", 1),
    "opinion": ("议论文/观点选择型议论文/观点选择型作文模板.docx", "观点选择型议论文", "Opinion Choice", "🤔",
                "题目出现 some… others… / 你的看法 / 你支持哪一方", 7,
                [("第一段", "背景 + 双方观点 + 我的选择"), ("第二段", "支持我方的理由 1/2/3 + 论据"),
                 ("第三段", "重申观点 + 万能结尾")],
                "In recent times, many college students are addicted to playing cyber games",
                [("purpose", "背景 + 双方观点 + 我的选择", 1), ("body", "理由 1/2 + 论据", 1), ("closing", "重申观点 + 万能结尾", 1)],
                "In recent times, many college students are addicted to playing cyber games", 0),
    "picture-chart": ("议论文/图片图表类议论文/图片图表类作文模板.docx", "图片图表类议论文", "Picture and Chart", "🖼️",
                      "题目给出一幅图片 / 一张图表，要求描述并评论", 6,
                      [("第一段", "描述图片内容 + 点出隐藏含义 + 总观点"), ("第二段", "分论点 1/2/3 + 论据"),
                       ("第三段", "总结 + 是时候行动了")],
                      "In the picture provided, we can see ______（描述图片内容）",
                      [("purpose", "描述图片 + 隐藏含义 + 总观点", 1), ("body", "分论点 1/2/3 + 论据", 1), ("closing", "总结 + 行动", 1)],
                      "In the picture provided, we can see there are two persons sitting face to face", 1),
    "proverb": ("议论文/谚语类议论文/谚语类作文模板.docx", "谚语类议论文", "Proverb Essay", "📜",
                "题目给出一句话语 / 名言，要求谈谈理解", 5,
                [("第一段", "引出谚语 + 解释含义"), ("第二段", "分论点 1/2/3 + 论据"),
                 ("第三段", "总结：谚语的现实意义")],
                "As the old saying goes, _______（谚语内容）",
                [("purpose", "引出谚语 + 解释含义", 1), ("body", "分论点 1/2/3 + 论据", 1), ("closing", "总结", 1)],
                "As the old saying goes, pride goes before a fall", 0),
}

PROMPTS = {
    "pros-cons": [
        ("pros-cons-t1", "专项题型突破 P113", "Part-time Work for College Students",
         "分析大学生做兼职的利弊，并给出你的看法。",
         ["大学生做兼职的益处", "大学生做兼职的弊端", "你的看法"], "不少于 100 词"),
        ("pros-cons-t2", "陕西 2022 真题", "Keeping Pets on Campus",
         "如今越来越多的大学生喜欢养宠物。请分析大学生校园内养宠物的利弊，并给出你的看法。",
         ["如今越来越多的大学生喜欢养宠物", "大学生校园内养宠物的利弊", "你的看法"], "120-180 词"),
    ],
    "cause": [
        ("cause-t1", "江苏 2020 真题", "Excessive Spending on Campus",
         "指出大学生过多花费这一普遍的校园现象，并阐述该现象产生的原因，表达自己的观点。",
         ["指出大学生过多花费这一普遍的校园现象", "阐述该现象产生的原因", "表达自己的观点"], "不少于 100 词"),
        ("cause-t2", "山西 2017 真题", "The Difficulty in Employment for College Graduates",
         "如今大学生毕业了也难找工作。分析出现这种情况的原因。",
         ["如今大学生毕业了也难找工作", "出现这种情况的原因"], "100-120 词"),
    ],
    "problem-solution": [
        ("problem-solution-t1", "专项题型突破 P122", "Protecting the Wildlife",
         "许多野生动物濒临灭绝，保护野生动物势在必行。分析原因并提出至少两条保护措施。",
         ["许多野生动物濒临灭绝，保护野生动物势在必行", "分析造成野生动物濒临灭绝的原因",
          "至少提出两条保护野生动物的措施"], "不少于 100 词"),
        ("problem-solution-t2", "专项题型突破 P121", "Global Warming",
         "全球变暖给人类带来了灾难。提出阻止全球变暖的建议措施，并给出你的看法。",
         ["全球变暖给人类带来了灾难，如干旱、洪水和冰川融化等", "阻止全球变暖的建议措施", "你的看法"], "不少于 100 词"),
    ],
    "opinion": [
        ("opinion-t1", "模拟题", "Online Games",
         "现在有一些大学生沉迷于网络游戏，家长和学校对此忧心忡忡；但有人认为网络游戏并不是一无是处。谈谈你的看法。",
         ["一些大学生沉迷于网络游戏，家长和学校忧心忡忡", "有人认为网络游戏并不是一无是处", "你对此的看法"], "不少于 100 词"),
    ],
    "picture-chart": [
        ("picture-chart-t1", "模拟题", "The Impact of Cell Phones",
         "图中两个人面对面坐着，却各自通过手机交流，而不是当面交谈。描述图片并评论这一现象。",
         ["描述图片内容", "分析这一现象的影响"], "不少于 120 词"),
    ],
    "proverb": [
        ("proverb-t1", "模拟题", "满招损，谦受益",
         "中文有句古话：满招损，谦受益。请你用英文谈谈对这句话的理解。",
         ["解释这句谚语的含义", "用理由或例子阐释这句谚语"], "不少于 120 词"),
    ],
}


def build_arg(kind: str) -> dict:
    rel, name, en_name, emoji, cue, priority, structure, tpl_first, tpl_parts, essay_first, essay_zh_offset = FILES[kind]
    L = load(rel)
    # argumentative templates have no translation marker in the handouts -> template shown in English only
    tpl = template(L, f"范文结构 · {name}", "议论文通用结构（英文原文）", tpl_first, tpl_parts)
    for p in tpl["paragraphs"]:
        for line in p["lines"]:
            line["zh"] = ""
    data = {
        "meta": meta(kind, name, en_name, emoji, "argument", cue, priority, structure, [], []),
        "templates": [tpl],
        "essays": [essay(L, f"{kind}-t1", f"{kind}-1", essay_first, zh_offset=essay_zh_offset)],
        "phraseGroups": [],
        "prompts": [
            prompt(pid, src, False, title, scenario, reqs, limit)
            for pid, src, title, scenario, reqs, limit in PROMPTS[kind]
        ],
    }
    return data


def build() -> dict:
    return build_arg("pros-cons")
