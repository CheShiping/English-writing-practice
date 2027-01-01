# 会话进度日志

## 当前状态

**最后更新：** 2027-01-01 22:10
**会话 ID：** 2027-01-01-user-prompts-batch2
**当前功能：** feat-039 用户补充题 13、14、16、20、21、23、28、30、31（九道题），已交付

## 本轮（21:45–22:10）用户给题 13、14、16、20、21、23、28、30、31：九道题套模板入库

- [x] 建议信 4 道：题 13 给 David 成都生活与学习建议（suggestion-2，4 空）；题 14 给大一新生的心理健康建议（suggestion-1，11 空）；题 20 给 Jim 融入寄宿家庭的生活与餐桌礼仪建议（suggestion-2，4 空）；题 31 建议 Peter 乘坐高铁并阐述原因（suggestion-2，4 空）
- [x] 申请信 1 道：题 16 晨光希望小学暑假英语辅导志愿者（application-2，3 空）
- [x] 感谢信 1 道：题 21 感谢新加坡导游 Cathy 并邀请她来华（thanks-2，3 空）
- [x] 投诉信 1 道：题 23 英国手机店手机故障（complaint-1，5 空）
- [x] 通知 1 道：题 28 学生会月亮湖徒步旅行（notice-2，4 空）
- [x] 演讲稿 1 道：题 30 李明介绍家乡（speech-2，3 空）
- [x] 9 组各 6 条好词好句进 /memorize 闪卡；词数复核全部合规（题 13 正文 120 / 14 正文 154 / 16 正文 135 / 20 正文 115 / 21 正文 109 / 23 正文 111 / 28 正文 144 / 30 正文 119 / 31 正文 115 词）
- [x] **题 28 改用「通知 · 模板二」**：notice-1 的 body 行 `will take place on/in ___（地点）at ___（时间）on ___（日期）` 把地点槽夹在 on/in 与 at 之间，写「在北门口集合」时地点槽会与时间槽合并、对齐失败；notice-2 的 `It will be held on ___（日期）at ___（时间）in ___（地点）` 槽位干净，实测 4 空位全部正确
- [x] `verify_ui.mjs` 套写补充题扩到 30 项、闪卡断言扩到 8 个文体；`./init.sh` 6/6 全绿（audit_data templates=30 essays=56 prompts=60 vocab=342 / verify_ui 全项 PASS / verify_mock_grade PASS）

### 未验证 / 风险

- 议论文（题 36）与演讲稿（题 30）按项目口径只做范文 + 结构 + 题目，不补挖空闪卡；本轮题 30 是演讲稿，闪卡组已加但挖空仅 3 空（speech-2 中段是「Firstly…Secondly…Thirdly…」固定行，无槽位）
- 题 28 通知用 notice-2 后中段为 3 个亮点槽（活动内容被合并为一项），与题目「必备物品 + 注意事项」两条要求对应在同一槽内，考前需自行拆分

## 上一轮（23:05–23:35）用户给题 29、30、31、32、36：4 道新题套模板入库（题 31 已入库）

- [x] 题 29 李华→Mr. Williams 询问乒乓友谊赛食宿/交通/日程安排并提建议（80-120 词）套「建议信 · 模板二 · 回复他人求助」，4 空位
- [x] 题 30 李华→代购店主 Bob 投诉手表质量问题并提诉求（80-120 词）套「投诉信 · 产品质量 · 模板一」，5 空位
- [x] 题 31 Mary 中国传统民间艺术展邀请信此前已作为 `custom-mary-folk-art` 入库，核对后**不重复添加**
- [x] 题 32 李华应聘中西经典诗词英语朗诵大赛英文主持人（80-120 词）套「申请信 · 模板二 · 志愿者/求职」，3 空位
- [x] 题 36 Learn from Failure 征文投稿（不少于 90 词）套「谚语类议论文 · 范文结构」，7 空位
- [x] 范文由讲义模板行生成（固定句逐字照抄、只填槽位），词数复核：题 29 正文 119 / 题 30 正文 106 / 题 32 正文 118 / 题 36 正文 159 词，全部落在题目要求区间
- [x] `scripts/extract_writing.py` 议论文分支改为 `build_arg → apply_additions → number_templates`，让议论文也能走同一条补充题管线（仍保持精简口径，不补闪卡）
- [x] `draft` 页模板按钮加 `data-template-btn`；`verify_ui.mjs` 改用该选择器统计模板数（原正则 `/^模板[一二三四]/` 匹配不到「产品质量 · 模板一」「范文结构 · 谚语类议论文」这类讲义原名）
- [x] 3 组各 6 条好词好句进 /memorize 闪卡；`./init.sh` 6/6 全绿（audit_data templates=30 essays=47 prompts=51 vocab=288 / verify_ui 套写补充题 21 项全 true / verify_mock_grade PASS）

### 未验证 / 风险

- 议论文「Learn from Failure」走的是谚语类议论文模板；议论文按项目口径只做范文 + 结构 + 题目，未补挖空闪卡（已在补充数据里显式留空 phraseGroups）
- proverb-1 结尾槽位折叠成一句（与讲义原有范文同一行为），非本轮引入

## 上一轮（22:40–23:05）用户连续给题 46–54：9 道应用文套模板入库

- [x] 建议信 3 道：题 11 Lucy→卢倩 博物馆传统艺术展志愿者（suggestion-2，4 空）；题 17 李华→校长 急救课程（suggestion-1，11 空）；题 19 给 Tom 的北京旅游建议（suggestion-2，4 空）
- [x] 申请信 1 道：题 12 社区传统文化节志愿者（application-2，3 空）
- [x] 邀请信 3 道：题 13 邀请 Tom 参观市博物馆、题 16 邀请外教 Peter Smith 参加剪纸艺术展、题 20 邀请 Alice 杭州旅行（均 invitation-1，各 8 空）
- [x] 通知 2 道：题 14 校园读书分享会、题 18 校园英语诗歌创作大赛（均 notice-1，各 3 空）
- [x] 9 组各 6 条好词好句进 /memorize 闪卡；notice-1 模板 body 的 “on/in”“held/organized” 固定文本决定 body 行出不了空位（与现有 notice-t1 一致，仅 purpose 3 空）
- [x] `verify_ui.mjs` 套写补充题扩到 16 项、闪卡断言扩到 6 个文体；`./init.sh` 全绿（audit_data templates=30 essays=43 prompts=47 vocab=270 / verify_ui 全项 PASS）

## 本轮（22:35–22:50）用户给题 44、45：两道演讲稿套模板入库

- [x] 题 44 李华「保护眼睛」演讲（不少于 160 词，范文 230 词，要点：近视现状 / 造成原因 / 呼吁护眼）套「演讲稿 · 模板一 · 面向听众分享话题（含设问引入）」；/draft 出 4 空位（Li Hua / protecting our eyes / protecting our eyesight / protecting our eyes）
- [x] 题 45「Good Books Can Affect Our Life」好书演讲（100 词左右，范文 160 词，要点：书籍重要性 / 喜欢的书籍类型 / 读书好处）套「演讲稿 · 模板二 · 面向同学发表演讲」；/draft 出 3 空位（Li Hua / reading good books / reading good books）
- [x] 两组各 6 条好词好句进 /memorize 闪卡「好词好句 · 保护眼睛演讲」「好词好句 · 好书影响人生演讲」
- [x] `scripts/genre_additions.json` 新增 speech 条目（不改模板、不自创模板）；`verify_ui.mjs` 套写补充题加 Eye/Book 断言、好词好句闪卡加 演讲稿=2组
- [x] 验证：`./init.sh` 全绿（audit_data templates=30 essays=34 prompts=38 vocab=216 / audit_exam_genre / audit_exam_overrides / tsc 0 / build 18/18 / verify_ui 全项 PASS / verify_mock_grade PASS）

## 本轮（11:14–11:40）模拟实战 AI 评分

- [x] 按用户提供的《四川省普通专升本〈大学英语〉作文评分细则》五档（14/11/8/5/2，含加减分与每少 10 词扣 1 分）折算 25 分制，升级 SYSTEM_GRADE / buildGradeMessages / gradeEssay，返回 rubricLevel、rubricScore、score、breakdown、highlights（good/bad + suggestion）
- [x] `/mock` 交卷后自动 AI 评分：`AiGradePanel` 展示得分/25、档位换算、四维简评、亮点绿、问题红+建议、要点命中表；自评清单折叠保留；未配置模型先查 health 优雅降级
- [x] 新增 `SentenceOptimizer`：选中任意句点「AI 优化选中句」调 `/api/ai/polish`（扩展/化简/地道），展示优化句与理由并可替换回作文
- [x] 类型与换算常量移到 `src/lib/ai/types.ts`，避免服务端依赖进客户端 bundle；`init.sh` 增至 6 段，新增 `scripts/verify_mock_grade.mjs`（mock 模型真实浏览器验证 20/25 + 绿/红 + 选句优化）
- [x] `./init.sh` 6/6 全绿，README/AGENTS.md 口径同步

## 本轮（10:47–10:55）改用现有模板、不自创模板

- [x] 用户明确反馈「用现有模板，灵活改动，不要自创模板」：撤掉此前 5 套自创模板（templates 34→30），5 道补充题全部改套讲义现有模板并灵活填槽
- [x] 题 43（李华垃圾分类志愿者）套「申请信 · 模板二 · 志愿者/求职」，3 空位；配「好词好句 · 垃圾分类志愿者申请」进闪卡
- [x] `buildDraft` 新增 `promptId` 参数：多道题可共用同一模板、各自对齐自己的范文；修复纯称呼行误命中 body 行的坏空位
- [x] `AGENTS.md` 约定更新为「用讲义现有模板，灵活改动，不自创模板」；`verify_ui.mjs` 增加模板数量断言（推荐信 3 / 邀请信 2 / 申请信 2）；`./init.sh` 全绿

## 本轮（10:40–10:45）爱心读书员申请信

- [x] 按 harness 约定在 `scripts/genre_additions.json` 新增 application 条目：「模板三 · 申请加入读书/文化社团」+ 王林爱心读书员题 + 逐行对齐范文（理由 + 阅读内容与原因，正文 102 词，沿用给定开头结尾）
- [x] 4 个精准空位进 `/draft`，6 条好词好句进 `/memorize` 闪卡「好词好句 · 爱心读书员申请」
- [x] `verify_ui.mjs` 补充 Wang=true 与申请信闪卡断言；`./init.sh` 全绿

## 本轮（10:34–10:40）推荐信考情总结留存

- [x] `scripts/exam_insights.json` 记录 19 道推荐信（介绍信）的 6 类推荐对象分布（景点/家乡/旅游场所 5 道最多，活动/经历分享 4 道）与 4 条备考优先级；`build_exam_prompts.py` 生成 `public/data/exam-insights.json`
- [x] `audit_exam_genre.py` 新增分组划分校验：taskIds 必须无重无漏覆盖该体裁全部真题，且产物与源文件一致
- [x] `/patterns` 展开「推荐信（介绍信）」时显示 `GenreInsightCard`（分组条形 + 数量 + 依据 + 怎么准备）；`verify_ui.mjs` 考情断言新增 6 组/最高景点 5 道
- [x] 验证：`./init.sh` 全绿

## 本轮（10:05–10:25）套模板补充题与好词好句入库

- [x] 四川 2022 介绍信范文改为套「推荐信 · 模板三 · 推荐物」，骨架 7/9 锚点按序命中讲义；题面解析修复「注意事项」被 `NOT_A_CONTENT_POINT` 误过滤（同步修复四川 2023、贵州 2024）；交卷后范文卡显示「套用模板」标签与中文解析
- [x] 新增 `scripts/exam_essay_overrides.json` + `scripts/audit_exam_overrides.py`，真题范文审校改写不再直接改 `public/data/*.json`
- [x] 按 AGENTS.md 新约定建 `scripts/genre_additions.json` + `extract_writing.py::apply_additions`：3 道用户题（Judy 志愿者回信 → 推荐信模板四；Mary 民间艺术展、Amy 口语互练 → 邀请信模板三/四），4 组共 22 条好词好句进 `/memorize` 闪卡
- [x] `DraftSession` 默认模板改为 `essay.templateId`，避免新题退回第一套模板；`verify_ui.mjs` 新增「套写补充题」「好词好句闪卡」断言
- [x] 验证：`./init.sh` 全绿（audit_data / audit_exam_genre / audit_exam_overrides / tsc / build 18/18 / verify_ui 全项 PASS）

## 本轮（20:45–20:52）分类顺序全站对齐

- [x] `/ai` 体裁按钮去掉按题数降序，改为 `PRACTICAL_GENRES` 统一顺序（邀请信 → 推荐信（介绍信）→ 通知 → … → 道歉信），并加 `data-genre` 便于断言
- [x] `/patterns` 应用文条形图改为显式按 `PRACTICAL_GENRES` 排序，不再依赖 `exam-stats.json` 键序
- [x] `verify_ui.mjs` 新增「AI 体裁顺序」断言；`./init.sh` 全绿，截图 `.shots/ai-1280.png` 复核
- [x] **已推送**：20:55 显式代理仍 502，改用直连 `git push origin main` 成功，`origin/main = 7a01991`（含 `a24218e` feat-030）

## 追加（20:26–20:36）边缘光晕改纯蓝

- [x] `.bg-blobs::after` 去掉 `#d9ccff` 紫色起点，改为纯天蓝 `#b3d9ff → #cfe8ff`；深色 opacity 0.26 → 0.32
- [x] `verify_visual_pass.mjs`：`scrollIntoView` 改 `behavior:'instant'` + hover 边框断言空值保护，消除平滑滚动导致的偶发误报
- [x] 验证：`./init.sh` 全绿、`verify_visual_pass` 12/12；截图 `.shots/patterns-1280.png` 确认左下边缘为淡蓝非紫
- [x] **已推送**：20:40 代理恢复后 `git push origin main` 成功，commit `daa0a61`（含 `dda53d4` feat-028 与 `ed478cf` feat-029）已上 `origin/main`

## 本轮（20:16–20:25）10 大应用文口径收敛

- [x] 介绍信并入推荐信：15 道介绍信真题改判 `recommendation`，显示「推荐信（介绍信）」共 19 题；
      单题标题用 `titleGenre` 保留「介绍信：…」原语义，归类依据注明「介绍信归入推荐信」
- [x] 顺序统一为：邀请信、推荐信（介绍信）、通知、申请信、演讲稿、建议信、感谢信、投诉信、求助信、道歉信；
      前三标「高频」（`HIGH_FREQ_GENRES`，讲义 priority>=9 同步，考情条形图 / 模拟筛选 / 首页轨道 / cycle / draft 全站一致）
- [x] 首页四川历年真题：2026「书信」→「建议信」，2022「介绍信」→「推荐信」
- [x] README 口径与 `assets/readme/patterns.png` 配图同步；旧 `?genre=introduction` 深链兼容映射到 `recommendation`
- [x] 验证：`audit_exam_genre.py`、`audit_data.py`、`./init.sh` 全绿（18/18 静态页、14/14 路由 + 2 项新断言 PASS）；
      截图证据 `build/shots/patterns-10genres-highfreq.png`、`mock-10genres-highfreq.png`、`home-sichuan-history.png`

## 上一轮（19:36–19:48）README 更新

- [x] 整篇 README 模式（用户选定）：重绘 `assets/readme/hero.svg`（1200×430 纯 SVG，晨光渐层 +
      摊开笔记本与光带 + 糖果色贴片 + 25/30/100+ 统计卡 + 四步循环），替换 `home.png` 为新首页真实截图，
      新增 `patterns.png` 考情页真实截图
- [x] 口径同步：四步循环（含 AI 实战）、191 道 = 作文 189（应用文 77 / 议论文 112）+ 非作文 2、
      11 类应用文逐题人工判定（exam_reviewed.json / audit_exam_genre.py 门禁）、考情展开依据与深链练习、
      AI polish 三类批改
- [x] 验证：`audit_readme.py` 通过（3 张图 + SVG 基础）；hero.svg 900px/360px 与 README 900px 预览逐段检查

## 追加（19:15–19:30）背景意象换为「摊开的笔记本 + 光带」

用户问背景弧形代表什么 → 实为纯装饰（借参考图的玻璃形），随后选定「摊开的笔记本 + 光带」：
- `DawnArt` 重画为摊开的横线笔记本（纸页折痕、书签、彩色短笔迹）+ 斜扫暖光带 + 细小光点，深色切暮色纸页
- 正文收窄到 `max-w-[440px]`、深色 `.dawn-art` 不透明度降到 0.6，避免文字压在纸页上影响对比度
- 复验：`./init.sh` 全绿、`verify_visual_pass` 12/12、1280/390 亮暗截图通过

## 本轮（18:27–19:10）视觉方向 A

- [x] 方向调研：designeer.org（灵感画廊 / 图标库 / 3D 工具）→ designeer 无现成插画包；
      3dicons 默认暗红、gradient 深紫蓝、clay 灰白、premium 金色付费，均不合可爱风（用户反馈暗红压抑）；
      改出 Fluent Emoji 3D vs Phosphor Duotone 糖果色两案（`.shots/icon-options.html`），
      用户定：UI 小图标继续 Lucide + 文体用糖果色，继续实现 A
- [x] 糖果色文体图标：17 个 Phosphor Duotone（MIT）按文体染色，自托管 `public/genres/<id>.svg`；
      `genre-icon.tsx` 改为 `<img data-genre-icon>` + 柔和色块贴片（sm 24px / md 40px，深浅色都可用的贴纸）
- [x] 首页 hero 重做：`.dawn-hero` 晨光渐层 + `DawnArt` 玻璃板（CSS 变量随深色变暮色）+
      4 个白色浮动图标贴片（缓浮，reduced-motion 关闭）+ 磨砂统计卡；移动端贴片行 + 统计卡在流内
- [x] 全局：`.bg-blobs` 换晨光配色；顶栏品牌 ✍️ → Lucide PenLine；GenreSwitcher 药丸换糖果图标贴片；
      verify_ui 探针改为统计 `button [data-genre-icon]`
- [x] 验证：`./init.sh` 全绿（内容门禁 OK / tsc 0 / build 18/18 / verify_ui 全项 PASS）；
      `verify_visual_pass.mjs` 12/12 PASS；截图 home / memorize / draft / mock / cycle / ai × 1280/390 × 亮/暗，
      修掉深色 hero chip 对比度（白底粉字 → 深色半透明底）
- [x] 顺带提交：并行会话已完成的 feat-025（暂存区里的真题考情重做）作为独立 commit `20400d3`，
      避免两轮改动在暂存区里互相覆盖

### 未验证 / 风险

- 仅无头 Chromium 验证；Safari / iOS 实机未测
- 主视觉目前全是 CSS/SVG（玻璃板 + 糖果图标贴片），没有生成模型的大图；想升级可再加
- `design.md` 仍是旧「蓝晒图鉴」风格参考，未同步成本轮方向 A 的规范

## 上一轮（18:12–18:40）真题考情重做

用户指出三处问题：统计写「10 类」但条形图类别对不上；出现「书信（通用）」这种没读懂题的兜底分类；
条形图只有数字没有支撑它的真题，而且真题没有放进模拟考试练习。

- [x] 逐题读懂 80 道应用文真题，归入讲义 10 大类型 + 介绍信（第 11 类，用户决定保留），
      每题记录归类依据 → `scripts/exam_reviewed.json`
- [x] 分类引擎优先读人工判定，删除「letter」兜底 genre；新增 `scripts/audit_exam_genre.py`
      门禁并接入 `init.sh`：任何应用文真题无人工判定即构建失败
- [x] `exam-stats.json` 的每个体裁带 `tasks`（题面 + 要点 + 归类依据），
      与 `exam-prompts.json` 共用同一套题面函数（`exam_classify.split_task`），三方 0 差异
- [x] 考情页 `/patterns`：默认 tab 改为「按体裁」，11 类应用文 + 议论文各型，
      每根柱子展开列出全部组成题目，每题「用这道题练习」，每类「去练习」
- [x] 模拟实战「历年真题」：按 11 类 + 省份筛选（省份默认「全部」，原来默认四川只能看到 1 道）；
      支持 `/mock?source=exam&genre=…&task=…` 深链；真题交卷后直接显示真题自带范文
- [x] 2 道非作文题（广西 2026 申请表、广东 2016 简历）标为 `other`，不计入体裁统计
- [x] 安徽 2026「诚信」投稿短文由「书信」改判为议论文

### 数据口径变化（写文案时以此为准）

- 真题 191 道 = 作文 189 道（应用文 77 + 议论文 112）+ 非作文 2 道
- 应用文 11 类：邀请信 15、介绍信 15、通知 13、申请信 8、演讲稿 6、建议信 4、推荐信 4、
  感谢信 3、道歉信 3、投诉信 3、求助信 3
- 四川 5 道全部是应用文：2022 介绍信、2023 邀请信、2024 邀请信、2025 演讲稿、2026 建议信

### 问题与修复记录

- 手打长字典两次产生语法错误（占位行、缺右括号），改为用脚本从结构化数据生成 JSON。
- `useSearchParams()` 未包 `<Suspense>` 导致静态导出预渲染失败 → 照 `memorize` 的先例包一层。
- 烟测选择器写死 `/mock/?source=…`，而 `<Link>` 规范化为 `/mock?source=…` → 放宽为 `href*="source=exam&task="`。
- 构建一次报 `pages-manifest.json` 缺失：与另一会话的 `next build` 并发写 `.next`，重跑即过（非代码问题）。

### 未验证 / 风险

- 112 道议论文仍由关键词规则分型（观点 / 原因 / 利弊…），未逐题人工复核；本轮只复核了应用文。
- 介绍信没有讲义模板章节，真题练习时只有题面 + 真题范文，没有「背模板 → 套写」链路。
- 深色模式下考情页与真题列表未做浏览器断言。
- 本轮开始时工作区已有另一会话的未提交改动（体裁图标 `genre-icon.tsx` 等 6 个文件），
  本轮只提交自己改动的文件，未动那批。

## 上一轮（16:43–17:10）视觉调整

- [x] feat-024 全站胶囊 → 圆角矩形：在 token 层收口（`--radius-md` 8px / `--radius-lg` 12px / `--radius-sm` 5px），
      65 处按钮/标签类名批量替换；进度条、图例圆点、序号徽标保持圆形
- [x] 顶栏改为悬浮白色圆角条（`.site-header-bar`），左右上均留边距；品牌 / 导航 / GitHub+主题 三块，中间 `.site-header-link` 短线相连
- [x] 顶栏导航块与连接线改为白色 / 中性灰（用户要求白底，去掉品牌色横条）；手机端 7 个图标完整排在导航块内（按钮宽 34px、高 44px）
- [x] 首页应用文轨道：hover 不再暂停，光标下卡片通过 `.rail-card:hover` **浅浅**高亮（边框 rgb(244,197,195)、无阴影、无光圈）；只有按住拖动才暂停
- [x] 移除轨道下方的「↔ 两排自动左右滑动…」提示与「暂停」按钮（用户要求）

### 问题与修复记录

- **`globals.css` 曾被脚本清空为 0 字节**：Python 以 `"w"` 模式打开文件时立即截断，随后 `newline` 参数报错，
  内容在异常前已丢失。已 `git show HEAD:` 恢复并重放四处修改。教训：所有替换先在内存完成并断言，
  全部通过后再落盘，落盘后读回校验。
- 手敲长段 JSX/CSS 时多次产生重复行与乱码（均被 Edit 的 old_string 校验或人工复核拦下）。
  长内容改用脚本整文件写入 + `tsc` 立即验证。
- 新增量测脚本 `scripts/verify_visual_pass.mjs`（11 项），首次运行误报 hover 高亮失败，
  原因是轨道在首屏之外（top 905 > 视口 744），`scrollIntoView` 后通过。
- 手机顶栏导航溢出：导航块被 `flex: 1 1 auto` + `min-width: 0` 压得比 7 个图标窄，按钮向两侧各溢出 3px。
  改为 `flex: 0 1 auto`、手机按钮宽 34px（高仍 44px）后，按钮完整落在导航块内。
- 顶栏连接线最初用了品牌色（`color-mix(主色 45%)`），在白底上成了一道显眼的粉色横条，用户两次指出后改为 `var(--border)`。

### 未验证 / 风险

- 深色模式下新顶栏与 `.rail-card` 高亮色未做浏览器断言（feat-013 仍未开始），仅人工未复核
- 去掉暂停按钮后，自动滑动只能靠系统「减少动态效果」关闭；触摸设备无暂停入口
- **尚未推送**：commit `7c40128` 只在本地。2026-12-26 17:15 前后 GitHub 直连与代理均超时（HTTP 000，代理端口 55984 在监听），`git push` 连续 4 次失败。网络恢复后执行：`git -c http.proxy="$HTTPS_PROXY" -c https.proxy="$HTTPS_PROXY" push origin main`。

## 本轮（16:30–16:35）约定变更

- 已部署：Vercel 部署由用户完成（feat-019 → done），GitHub Pages 与 Vercel 两处同时维护
- **harness 新增硬不变式 7：做完直接推送**（验证绿 → 更新状态文件 → commit → push，不再询问）

## 本轮（15:30–15:40）已完成

- [x] feat-021 逐段套写：按提纲要点把每段绑到对应段落，中段每条要点一个分点句框
- [x] feat-022 AI 批改三类分开做：扩展 / 化简 / 地道，各带可套用句型
- [x] feat-023 GitHub Pages 静态导出与新 API 路由共存（Pages 构建移除 src/app/api）

### 问题与修复记录

- 中段在整篇点选里 0 覆盖（邀请信、演讲稿、通知、感谢信、求助信、谚语类议论文）：
  模板中段文字与范文改写过，`alignLine` 对不上锚点 → 整段被跳过。解法是绕开对齐，
  直接从提纲建段落骨架（scaffold.ts）。
- 静态导出失败：`export const dynamic` 报错 —— 静态导出不能含 Route Handler。
  Pages workflow 构建前 `rm -rf src/app/api`；本地模拟 GITHUB_PAGES=true 构建通过。
- AI 路由在服务端用相对 URL 取真题数据会失败（Node fetch 无 origin）→ 加 `exam-bank-server.ts` 用 fs 读盘。

## 状态概览

### 已完成

- [x] feat-014 真题题库提取（23 省 · 191 道）
- [x] feat-015 真题接入站点 + `/patterns` 考情页
- [x] feat-016 AI 服务端（generate / grade / polish / structure 四个接口）
- [x] feat-017 AI 实战页（出题 → 写 → 25 分制评分 → 批改）
- [x] feat-018 挖空依据改为评分点（骨架句 / 分点词 / 好词 / 要点词）
- [x] feat-020 首页接入 AI 实战与考情入口，四步循环文案对齐
- [x] 上一轮的 harness 五个子系统与两道门禁仍然有效（feat-001 ~ feat-011）

### 进行中

- [ ] feat-019 Vercel 部署
  - 详情：`vercel.json` 与 `.env.example` 已就位，需用户执行 `vercel --prod` 并填 `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`
  - 阻塞：沙箱内无法访问参考项目的模型网关（`ai-gw.juanji.site` 被代理 502 拦截，直连也超时），无法在本机验证真实模型调用

### 下一步

1. 用户在 Vercel 上部署并配置环境变量，用 `curl /api/ai/health` 自检
2. 跑一次真实模型调用（当前只用 `scripts/mock-llm.mjs` 验证了链路）

## 阻塞 / 风险

- [ ] 沙箱网络：模型网关不可达，真实模型调用未验证。已按参考项目 `AGENTS.md` 的约定，用 `scripts/mock-llm.mjs` 做本地假模型验证链路，**不声称真实模型已验证**。
- [ ] 真题分类：规则匹配中文题面，个别长句议论文题面分类可能偏差；应用文 80 道已逐条核对四川 / 山西 / 广东 / 安徽 / 湖北。
- [ ] 本机环境坑（沿用上一轮记录）：
  - Git Bash 会把 `VAR=/path` 改写成 Windows 路径 → 需要 `MSYS_NO_PATHCONV=1`
  - `curl` 访问 github.io 报 `CRYPT_E_REVOCATION_OFFLINE` → 加 `--ssl-no-revoke`
  - Chrome headless `--window-size` 有约 500px 最小宽度 → 窄屏必须用 CDP `Emulation.setDeviceMetricsOverride`
  - `next dev` 在本机会被沙箱的文件删除守卫挡住 → 本地验证用 `npm run build && npm run start`

## 已做出的决策

- **真题数据管线与讲义管线分离**：讲义走 `scripts/extract_writing.py`，真题走 `extract_exam_bank.py` → `classify_exam_tasks.py` → `build_exam_prompts.py`。真题量大且结构不同，混在一起会让两个脚本都难维护。
- **挖空依据从「词长」改为「评分点」**：原算法按词长排序，`extraordinarily` 和 `environment` 同等对待，而真正决定分数的段首骨架句和分点词却常常挖不到。改为四层对应老师的合格线 6 项与高分线 4 项，界面上标出每层归属。
- **骨架句每句只挖一个**：段首句是段落骨架，但一次挖三个就变成背单词。限制为 1 个，其余名额留给分点词与要点词。
- **AI 用 Next.js Route Handler 而非独立 Express 服务**：参考项目用 Vite + Express + serverless，本项目已是 Next.js App Router，用原生 Route Handler 少一层构建，Vercel 直接支持。
- **模型配置允许浏览器临时覆盖**：key 存本机 localStorage，请求时随 body 传给服务端转发，不入库、不进仓库；留空则用部署方的环境变量。
- **保留原有 GitHub Pages 静态部署**：GitHub Pages 与 Vercel 是两条并行路径，`GITHUB_PAGES=true` 的静态导出不含 API 路由，Vercel 走 Next.js 原生运行时。

## 本次会话修改的文件

- `scripts/extract_exam_bank.py` - 新增：从 25 省真题 docx 提取写作部分
- `scripts/classify_exam_tasks.py` - 新增：体裁分类 + 跨省考情统计
- `scripts/build_exam_prompts.py` - 新增：真题 → 练习题数据
- `scripts/mock-llm.mjs` - 新增：本地假模型服务
- `scripts/test_ai_e2e.mjs` - 新增：AI 四功能端到端测试
- `scripts/check_cloze.mjs` - 新增：挖空分层分布检查
- `scripts/shot_pages.mjs` / `scripts/shot_fill.mjs` - 新增：页面截图
- `scripts/verify_ui.mjs` - 路由表增加 `/ai` 与 `/patterns`
- `src/lib/ai/{client,prompts,service,http,api}.ts` - 新增：AI 服务端与浏览器端
- `src/app/api/ai/*/route.ts` - 新增：四个接口
- `src/app/ai/page.tsx` - 新增：AI 实战页
- `src/app/patterns/page.tsx` - 新增：考情与共性页
- `src/lib/writing/exam-bank.ts` - 新增：真题数据读取层
- `src/lib/writing/cloze.ts` - 重写：挖空依据改为评分点分层
- `src/components/writing/{ai-settings,ai-polish-panel}.tsx` - 新增
- `src/components/writing/fill-view.tsx` - 挖空层级标签
- `src/app/mock/page.tsx` - 历年真题 tab + AI 批改面板
- `src/app/page.tsx` - 四步循环 + 考情入口
- `src/components/site-header.tsx` - 新增两个导航项
- `src/lib/storage.ts` - 新增三个存储键
- `public/data/exam-{bank,stats,prompts}.json` - 新增：真题数据产物
- `vercel.json` / `.env.example` - 新增
- `README.md` / `feature_list.json` - 更新

## 完成证据

- [x] 类型检查干净：`npx tsc --noEmit -p tsconfig.json` 退出 0
- [x] 生产构建通过：`npm run build` 生成 18/18 静态页，5 个 `/api/ai/*` 为动态路由
- [x] 内容门禁：`python scripts/audit_data.py` → OK
- [x] 真题数据一致：exam-bank / exam-stats / exam-prompts 均为 191 道，0 缺题面，应用文 80 道全部有范文
- [x] AI 全链路：`scripts/test_ai_e2e.mjs` 用 `scripts/mock-llm.mjs` 跑通出题 / 评分 / 批改 / 拆解四个功能
- [x] UI 冒烟：`node scripts/verify_ui.mjs --base http://localhost:3000` → 14/14 PASS（desktop 1280 + phone 390 × 7 路由），无控制台错误、无横向溢出
- [x] 视觉检查：`build/shots/patterns.png`、`ai.png`、`memorize-cloze-tiers.png` 已确认层级标签与统计渲染正确
- [ ] 真实模型调用：沙箱内网关不可达，未验证

## 给下一会话的备注

- 真题分类规则在 `scripts/classify_exam_tasks.py` 的 `GENRE_RULES`，新增体裁时加一条即可，**顺序敏感**（具体体裁在前、通用书信在后）。
- 挖空分层词表在 `src/lib/writing/cloze.ts` 的 `CONNECTIVES` 与 `UPGRADES`，加词直接往集合里加。
- AI 提示词在 `src/lib/ai/prompts.ts`，四个 job 各一套 `SYSTEM_*` + `build*Messages`。
- `verify_ui.mjs` 的 `ROUTES` 与页面中文文案耦合，改文案要同步；本轮已加 `/ai`（"AI 服务"）与 `/patterns`（"高频共性"）。
- `init.sh` 里的浏览器段默认连 3458 端口，本地手动起服务时用 `--base http://localhost:3000` 覆盖。
