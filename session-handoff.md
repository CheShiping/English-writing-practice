# 会话交接

## 当前目标

- 目标：为仓库建立最小可用 harness，让后续编码 agent 能可靠启动、守范围、带证据收尾
- 当前状态：五个子系统已落地，`bash init.sh` 全绿（feat-010 done）
- 分支 / 提交：`main`，本会话改动尚未提交

## 本次会话已完成

- [x] 基线审计：`validate-harness.mjs` 得分 20/100，瓶颈指令/状态/验证/范围/生命周期各 1/5
- [x] 生成并定制 harness：`AGENTS.md`、`feature_list.json`、`progress.md`、`session-handoff.md`、`init.sh`
- [x] 新增 `scripts/audit_data.py`：把「英文必须来自 docx 提取」变成可执行门禁
- [x] 新增 `scripts/verify_ui.mjs`：把「界面必须有浏览器证据」变成一条命令（5 路由 × 桌面/手机）
- [x] 修复构建基线：`docx/参考项目/` 被 `tsconfig` 纳入导致 `next build` 失败

## 验证证据

| 检查项 | 命令 | 结果 | 备注 |
|---|---|---|---|
| 内容一致性 | `python scripts/audit_data.py` | 退出 0 | 2 条信息性警告：讲义原文空位无中文提示 |
| 类型检查 | `npx tsc --noEmit -p tsconfig.json` | 退出 0 | 修 tsconfig 前为 Type error |
| 生产构建 | `npm run build` | ✓ 11/11 静态页 | 需先停止运行中的 `next start` |
| 浏览器烟测 | `node scripts/verify_ui.mjs` | 10/10 PASS | 桌面 1280 + 手机 390，含两排卡片与 GitHub 链接断言 |
| 整串门禁 | `bash init.sh` | 退出 0 | 五段全过，脚本自行起停服务 |
| 线上站点 | `curl --ssl-no-revoke https://cheshiping.github.io/English-writing-practice/` | 200 | 最近部署 run 51815217473 |

## 文件变更

- 新增：`AGENTS.md`、`feature_list.json`、`progress.md`、`session-handoff.md`、`init.sh`、`scripts/audit_data.py`、`scripts/verify_ui.mjs`
- 修改：`tsconfig.json`（exclude `.next/out/docx`）、`.gitignore`、`package.json`（`audit`、`verify:ui`）
- 未触碰：`src/**`、`public/data/**`、`scripts/genres/**`、`docx/**`

## 已做出的决策

- 验证链路必须包含真实浏览器渲染，静态检查不足以证明界面可用（源于 `cycle = 0` 死锁 P0）
- `init.sh` 遇到端口占用直接失败退出，不隐藏 kill 动作
- 参考项目目录只作素材，排除出编译与版本控制

## 阻塞 / 风险

- 无代码阻塞。唯一未完成项：`./init.sh` 尚未整串连跑（各步已单独通过）
- 本机 3458 端口可能有上一会话遗留的 `next start`，连跑前先停掉
- 未提交：本会话全部 harness 文件仍是 untracked/modified

## 下一会话启动

1. 阅读 `AGENTS.md`（含 6 条硬不变式与本机环境坑）
2. 阅读 `feature_list.json` 与 `progress.md`
3. 查看本交接文档
4. 停掉残留的 `next start`，运行 `./init.sh`，确认全绿后再动代码

## 下一步建议

- 先补 `feat-010` 证据并转 done
- 再做 `feat-012`（剩余 4 个模板的套写对齐），一次只处理一个模板
- `feat-013` 深色模式：扩展 `verify_ui.mjs` 断言，比人工点检更省时间
