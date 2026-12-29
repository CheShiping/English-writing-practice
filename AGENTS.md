# AGENTS.md — 写作搭子（四川专升本英语作文）

Next.js 15 + React 19 + Tailwind 4 站点。**两处部署，同时维护**：
- GitHub Pages（静态导出）：`/English-writing-practice`，Actions 在 push main 后自动构建
- Vercel（含 AI 接口）：`/api/ai/*` 四个 Route Handler 只在服务端跑，key 走 Vercel 环境变量

内容口径：**四川专升本《大学英语》写作 25 分 / 150 分、建议 30 分钟、不少于 100 词**，以 10 种应用文为主、16 种议论文精简。**不是四六级。**

## 启动工作流（开始写代码前）

1. `pwd` 确认目录，读本文件
2. 读 `README.md`、`design.md`（视觉规范）、`feature_list.json`（当前功能状态）
3. `./init.sh` — 失败先修基线，**不要**在坏基线上加功能
4. `git log --oneline -5` 看最近改动
5. 从 `feature_list.json` 挑 **一个** `status != done` 的功能开工

## 硬不变式（本项目真实踩过，违反即返工）

1. **英文内容禁止手抄。** 模板/范文/词库只能由 `scripts/genres/*.py` 声明切分、`npm run extract` 从 `docx/` 逐字生成到 `public/data/*.json`，随后跑 `python scripts/audit_data.py`。手写英文曾直接抄错讲义原文。讲义外的审校补充（用户给题、套模板范文、好词好句）集中放 `scripts/genre_additions.json`，真题范文改写放 `scripts/exam_essay_overrides.json`，两者都由同一提取管线生成并受门禁校验，不许直接改 `public/data/*.json`。
2. **一个文件改完就验证。** 每次编辑 `.ts/.tsx/.py` 后立刻 `npx tsc --noEmit -p tsconfig.json`（Python 用 `python -m py_compile`）。禁止连续堆叠多个未验证文件——本仓库历史上有 4 次因一次性写长文件产生非法语法而全部重写。
3. **界面改动必须有浏览器证据。** 类型检查和 `next build` 都通过时，页面仍可能因运行时问题完全卡死（曾发生 `cycle = 0` 使 `while` 循环锁死主线程的 P0）。声称界面前必须跑 `node scripts/verify_ui.mjs`，或给出人工截图。
4. **先停服务再构建。** `next build` 会改写 `.next`，运行中的 `next start` 会继续引用旧 chunk 名，导致整站 `ChunkLoadError`。顺序固定：停服务 → build → start。
5. **`docx/` 只是素材。** `tsconfig.json` 已 `exclude: ["docx"]`；往仓库里放参考项目时不要放进 `src/`，也不要依赖它参与编译。
6. **一次一个功能**，完成门槛必须带证据写入 `feature_list.json`。
7. **做完直接推送，不用问。** 验证全绿 → 更新 `progress.md` / `feature_list.json` → `git commit` → `git push origin main`，一步做完再回报。**不要**在结尾问「要不要我推送」或等用户点头。只有三种情况先停下来问：验证没过、要删/改用户已有内容、要动凭证或付费资源。

## 用户给题时的约定：套写 → 好词好句入库

用户直接发来一篇作文题时，按下面三步一次做完，不要只回一段范文：

1. **用讲义现有模板，灵活改动，不自创模板。** 先判类型（介绍信归入「推荐信（介绍信）」），从 `public/data/<genre>.json` 里选最贴的现有模板，把它的固定句照搬、只替换槽位内容；个别不适用于本题的模板句可省去，但不要新增模板条目。`essay.templateId` 指向现有模板 ID，范文固定句与模板逐字对齐以保证 `buildDraft` 能出题。
2. **放进「套写」标签页内。** 补充题的 `prompt` / `essay` / `phraseGroups` 由 `scripts/genre_additions.json` 声明、`scripts/extract_writing.py` 的 `apply_additions` 合并进 `public/data/<genre>.json`；`buildDraft` 支持传入 `promptId`，多道题可共用同一模板、各自对齐自己的范文，`DraftSession` 默认绑定 `essay.templateId`。
3. **把作文里的好词好句放进「背模板」的好词好句卡。** 从新范文挑 4–6 条可迁移的句子（配中文翻译）写入同一 entry 的 `phraseGroups`，组名标明题目来源；`/memorize` 的闪卡自动出现新组，按 `genre:groupIndex:itemIndex` 存掌握状态，追加在末尾不影响旧记录。

配套门禁：`python scripts/audit_data.py` 校验补充模板/题/词组都已生成且 EN/ZH 完整；真题范文的人工审校改写走 `scripts/exam_essay_overrides.json` + `python scripts/audit_exam_overrides.py`，要求骨架句逐字命中讲义模板。新增题目一律标注「用户补充题」，不冒充真题；`verify_ui.mjs` 要断言新题在 `/draft` 可选且空位数正确。

## 验证命令

```bash
./init.sh                 # 内容门禁 -> tsc -> build -> 浏览器烟测
./init.sh --quick         # 内容门禁 + tsc（改数据/文案时够用）
./init.sh --skip-browser  # 到构建为止
npm run extract && python scripts/audit_data.py   # 讲义更新后
node scripts/verify_ui.mjs # 需要已有 npm run build && npm start 在 3458 端口
```

## 完成定义

一个功能算完成，必须同时满足：

- [ ] 目标行为已实现
- [ ] `./init.sh` 全绿（6 段：内容门禁 → tsc → build → `verify_ui.mjs` 全项 PASS → `verify_mock_grade.mjs` mock 模型评分与选句优化 PASS）
- [ ] 证据写进 `feature_list.json` 的 `evidence` 与 `progress.md`
- [ ] 已提交并**推送到 `origin/main`**（见硬不变式 7）
- [ ] 工作区可提交、下一会话能直接运行 `./init.sh`

## 范围边界

不做的事，除非用户明确要求：

- AI 只做「出题 / 评分 / 批改 / 拆解」四件事，**不替代**自评清单与外刊范文；key 只在服务端，绝不进 `NEXT_PUBLIC_*` 或客户端 bundle
- 不加四六级内容、不改四川考情口径
- 议论文保持精简（范文 + 结构 + 题目），不补挖空/闪卡
- 不把练习进度搬到服务端（localStorage 是有意选择）
- 不在脚本里隐藏删除/kill 等破坏性动作；覆盖已有文件需用户批准

## 本机环境事实

- Shell 是 Git Bash：`VAR=/path` 会被 MSYS 改写成 Windows 路径，加 `MSYS_NO_PATHCONV=1`
- 访问外网走本地代理，`curl` 报 `CRYPT_E_REVOCATION_OFFLINE` 时加 `--ssl-no-revoke`；`github.com` 偶发 502，**推送固定用显式代理**：
  `git -c http.proxy="$HTTPS_PROXY" -c https.proxy="$HTTPS_PROXY" push origin main`（失败重试 2–3 次，`github.io` 取页面也会偶发 000）
- `npx next build` 在 `GITHUB_PAGES=true` 下不能含 Route Handler，Pages workflow 构建前会移除 `src/app/api`，本地改完 API 记得确认目录还在
- `playwright-cli` 会话易卡死；稳定替代是 Chrome headless + CDP（见 `scripts/verify_ui.mjs`）
- Chrome headless 的 `--window-size` 在 Windows 有最小宽度（约 500px），窄屏验证要用 CDP `Emulation.setDeviceMetricsOverride`，别用 `--window-size=390`
- 无头截图不要用 `--virtual-time-budget`，与常驻 `requestAnimationFrame` 冲突会崩渲染进程

## 状态文件

| 文件 | 作用 |
|---|---|
| `feature_list.json` | 功能状态唯一事实来源 |
| `progress.md` | 会话续接日志（当前状态 / 已验证 / 风险） |
| `session-handoff.md` | 上一会话结束时的交接（阻塞 / 改动文件 / 下一步） |
| `.workbuddy/memory/YYYY-MM-DD.md` | 追加式每日工作记录 |

会话结束前：更新 `progress.md` 与 `feature_list.json` → 记录未完成风险 → 提交 → **推送** → 必要时写 `session-handoff.md`。
