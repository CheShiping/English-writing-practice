# AGENTS.md — 写作搭子（四川专升本英语作文）

Next.js 15 + React 19 + Tailwind 4 静态站点，部署到 GitHub Pages。
内容口径：**四川专升本《大学英语》写作 25 分 / 150 分、建议 30 分钟、不少于 100 词**，以 10 种应用文为主、6 种议论文精简。**不是四六级。**

## 启动工作流（开始写代码前）

1. `pwd` 确认目录，读本文件
2. 读 `README.md`、`design.md`（视觉规范）、`feature_list.json`（当前功能状态）
3. `./init.sh` — 失败先修基线，**不要**在坏基线上加功能
4. `git log --oneline -5` 看最近改动
5. 从 `feature_list.json` 挑 **一个** `status != done` 的功能开工

## 硬不变式（本项目真实踩过，违反即返工）

1. **英文内容禁止手抄。** 模板/范文/词库只能由 `scripts/genres/*.py` 声明切分、`npm run extract` 从 `docx/` 逐字生成到 `public/data/*.json`，随后跑 `python scripts/audit_data.py`。手写英文曾直接抄错讲义原文。
2. **一个文件改完就验证。** 每次编辑 `.ts/.tsx/.py` 后立刻 `npx tsc --noEmit -p tsconfig.json`（Python 用 `python -m py_compile`）。禁止连续堆叠多个未验证文件——本仓库历史上有 4 次因一次性写长文件产生非法语法而全部重写。
3. **界面改动必须有浏览器证据。** 类型检查和 `next build` 都通过时，页面仍可能因运行时问题完全卡死（曾发生 `cycle = 0` 使 `while` 循环锁死主线程的 P0）。声称界面前必须跑 `node scripts/verify_ui.mjs`，或给出人工截图。
4. **先停服务再构建。** `next build` 会改写 `.next`，运行中的 `next start` 会继续引用旧 chunk 名，导致整站 `ChunkLoadError`。顺序固定：停服务 → build → start。
5. **`docx/` 只是素材。** `tsconfig.json` 已 `exclude: ["docx"]`；往仓库里放参考项目时不要放进 `src/`，也不要依赖它参与编译。
6. **一次一个功能**，完成门槛必须带证据写入 `feature_list.json`。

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
- [ ] `./init.sh` 全绿（界面类改动含 `verify_ui.mjs` 的 10 项 PASS）
- [ ] 证据写进 `feature_list.json` 的 `evidence` 与 `progress.md`
- [ ] 工作区可提交、下一会话能直接运行 `./init.sh`

## 范围边界

不做的事，除非用户明确要求：

- 不接 AI 批改（老师方案是自评清单；离线可用是既定取舍）
- 不加四六级内容、不改四川考情口径
- 议论文保持精简（范文 + 结构 + 题目），不补挖空/闪卡
- 不把练习进度搬到服务端（localStorage 是有意选择）
- 不在脚本里隐藏删除/kill 等破坏性动作；覆盖已有文件需用户批准

## 本机环境事实

- Shell 是 Git Bash：`VAR=/path` 会被 MSYS 改写成 Windows 路径，加 `MSYS_NO_PATHCONV=1`
- 访问外网走本地代理，`curl` 报 `CRYPT_E_REVOCATION_OFFLINE` 时加 `--ssl-no-revoke`；`github.com` 偶发 502 时可改用 GitHub API 提交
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

会话结束前：更新 `progress.md` 与 `feature_list.json` → 记录未完成风险 → 提交 → 必要时写 `session-handoff.md`。
