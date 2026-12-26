<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="写作搭子 · 四川专升本英语作文：背模板 → 套写 → 模拟实战 → AI 实战循环">
</p>

<p align="center">
  <a href="https://cheshiping.github.io/English-writing-practice/"><strong>在线试用</strong></a>
  ·
  <a href="https://github.com/CheShiping/English-writing-practice">GitHub 仓库</a>
</p>

<p align="center">
  <img src="./assets/readme/home.png" width="100%" alt="写作搭子首页：晨光笔记本背景与糖果色应用文图标、四步循环引导、25 分 / 30 分钟 / 100+ 词考情与两排应用文类型">
</p>

针对**四川专升本《大学英语》**短文写作（25 分 / 150 分、建议 30 分钟、不少于 100 词），不是四六级。四川近 5 年作文全考应用文（2022 介绍四川景点、2023 与 2024 邀请信、2025 演讲稿、2026 建议信），因此以讲义 10 种应用文为主、6 种议论文精简；真题里的「介绍信」归入「推荐信（介绍信）」。

## 怎么练：背 → 套 → 考 → 改

老师给的方法是「记模板和好词好句 → 对着题目套写套逻辑 → 每周 1–2 次模拟实战」。站点把每一步都做成能动手的交互：

1. **背模板（记）**：段落骨架拆解、挖空填词（答错自动进错题本）、好词好句翻转闪卡。
2. **套写（练）**：读真题、认文体，**逐段套写**（提纲每条要点落进对应段落，中段每条要点一个分点句框），也可切到整篇点选填空，再对照范文看同一句型怎么套进不同题目。
3. **模拟实战（考）**：30 分钟倒计时、空白页写整篇、实时字数；交卷后按合格线 6 项与高分线 4 项逐项自评，记录每周完成次数。
4. **AI 实战（改）**：按考情出一道新题 → 限时写 → AI 按四川阅卷口径逐条打分（满分 25 分）→ AI 批改（扩展好词好句 / 化简复杂句 / 改地道表达三类分开做）。

「循环进度」页把每种文体的背、套、考三格可视化，有练习记录会自动点亮。

## 页面

| 路径 | 内容 |
|---|---|
| `/` | 四步循环引导、试卷分值、四川 22–26 年真题考情、合格线与高分线 |
| `/memorize` | 结构拆解 / 挖空填词 / 好词好句闪卡 |
| `/draft` | 真题题面 + **逐段套写**（按提纲要点逐段写，中段分点句框）/ 整篇点选填空 + 范文对照 |
| `/mock` | 限时写作 + 交卷自评 + AI 批改；可按 10 类应用文与省份筛真题，支持从考情页深链直达某道题 |
| `/ai` | AI 出题 → 写作 → 25 分制评分 → 逐条命中表 |
| `/patterns` | 23 省 191 道真题的 10 类应用文 + 议论文各型考情，每根柱子可展开组成题目、归类依据与练习入口 |
| `/cycle` | 背 → 套 → 考 循环进度与每周实战次数 |

手机窄屏已适配：导航收为图标、文体标签横滑自动居中、应用文两排平滑流转、循环表格改为卡片。

## 真题题库（23 省 · 191 道）

<p align="center">
  <img src="./assets/readme/patterns.png" width="100%" alt="真题考情页：10 类应用文与议论文各型条形图，点开可看每道题的题面、要点、归类依据与练习入口">
</p>

`docx/英语真题Word/` 收录了 25 个省的专升本英语历年真题文档，站点从中抽出**全部 191 道写作相关题**（覆盖 23 个省）：

- **作文 189 道**：应用文 77 道 + 议论文 112 道
- **非作文 2 道**（简历 / 申请表），单列标注，不计入体裁统计

应用文按题意归入 **10 类**（按新顺序，前三类标「高频」）：邀请信 15、推荐信（介绍信）19（推荐 4 + 介绍信 15）、通知 13、申请信 8、演讲稿 6、建议信 4、感谢信 3、投诉信 3、求助信 3、道歉信 3。议论文 112 道：泛论 73、观点选择 16、原因分析 9、利弊 5、记叙 4、问题解决 3、图片图表 2。

应用文归类全部经**人工逐题判定并写明依据**（`scripts/exam_reviewed.json`，80 条判定），`scripts/audit_exam_genre.py` 作为构建门禁：任何应用文真题没有人工判定即构建失败。考情页每根柱子都能展开看到组成该数字的全部真题（省份年份、题面、要点、归类依据），每题带「用这道题练习」，每类带「去练习」。

真题在「模拟实战 → 历年真题」里可按体裁与省份筛选直接限时练，也可从考情页深链直达某道题；范文逐字来自原卷，不改写。

### 挖空依据

挖空不再按「词越长越优先」，而是按**老师的评分点**选词，每类都有依据：

| 层级 | 依据 | 例子 |
|---|---|---|
| 骨架句 | 合格线「结构有层次」、高分线「段落清楚」 | 段首句里承担段落功能的词，每句只挖一个 |
| 分点词 | 合格线「分点叙述」 | First / Besides / What is more / Finally |
| 好词 | 高分线「用词准确、漂亮」 | appreciated / honored / meaningful / arrangement |
| 要点词 | 合格线「要点全部写到」 | 题目要求你写的内容词 |

界面上每个空都会标出它属于哪一层，答对答错都能看到依据。

## 内容来源

- `docx/` 下 16 份课程讲义（10 种应用文 + 6 种议论文），含模板、范文、话题词与真题出处。
- `docx/四川专升本英语试卷结构.pdf` 与 `docx/四川专升本2024《大学英语》考纲.pdf`。
- `docx/英语真题Word/` 下 25 个省的历年真题（StudyFlow 题库导出）。

所有英文模板、范文、词库与真题题目均由脚本**逐字提取**，不手抄：

```bash
# 讲义 → 16 个文体数据文件
npm run extract

# 真题 → 题库 + 考情统计 + 练习题
python scripts/extract_exam_bank.py       # docx → exam-bank.json
python scripts/classify_exam_tasks.py     # 分类 + 统计 → exam-stats.json
python scripts/build_exam_prompts.py      # → exam-prompts.json
```

## AI 服务

四个 AI 功能都走服务端，key 不进浏览器：

| 接口 | 作用 |
|---|---|
| `POST /api/ai/generate` | 按同体裁真题考情出题，附评分要点与参考范文 |
| `POST /api/ai/grade` | 按四川阅卷口径逐条打分（0–25 分），返回命中表 |
| `POST /api/ai/polish` | 按 `kind` 分三类批改：扩展好词好句 / 化简复杂句 / 改地道表达 |
| `POST /api/ai/structure` | 把范文或作文拆成可套写的段落骨架 |

任何 OpenAI 兼容的 Chat Completions 服务都行。配置放环境变量：

```bash
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_API_KEY=sk-...
LLM_MODEL=deepseek-chat
```

也可以在「AI 实战」页自填 base URL / 模型 / key —— 只存在本机浏览器，不写进仓库。

## 本地运行与部署

```bash
npm install
npm run dev
```

生产构建用 `npm run build && npm start`。推送到 `main` 后，`.github/workflows/deploy.yml` 会自动静态导出（`GITHUB_PAGES=true`、`NEXT_PUBLIC_BASE_PATH=/English-writing-practice`）并发布到 GitHub Pages；本地运行不受这些环境变量影响。

**带 AI 的版本部署到 Vercel**（静态导出不含 API 路由，Vercel 走 Next.js 原生运行时）：

```bash
vercel
vercel env add LLM_BASE_URL production
vercel env add LLM_API_KEY production
vercel env add LLM_MODEL production
vercel --prod
```

部署后自检：

```bash
curl https://<你的域名>/api/ai/health
# {"ok":true,"data":{"configured":true,"hasServerKey":true,"overridden":false}}
```

## 已知限制

- 练习进度只存在浏览器 `localStorage`，换设备或清缓存会丢失。
- 套写中 20 个模板可自动出题（共 63 个空位），其余 4 个因范文与模板文字差异较大，只提供范文对照。
- 2024 年四川真题（国际交流会）讲义没有范文，只放在「模拟实战」自己写。
- 套写练的是「认出该填什么」，自由输出靠「模拟实战」。
- 议论文只做精简版：范文、段落结构与题目，无挖空和闪卡；观点选择型讲义本身无中文翻译。
- 应用文 77 道题的体裁全部经人工逐题核定并附理由；议论文 112 道仍按规则分类，个别长句题面可能有偏差；2 道非作文题（简历 / 申请表）单列标注，不计入体裁统计。
