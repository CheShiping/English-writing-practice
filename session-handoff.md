# 会话交接

## 当前目标

- 目标：接入 23 省真题题库与 AI 出题评分，并重写挖空依据
- 当前状态：feat-014 ~ feat-018、feat-020 已完成并提交；feat-019（Vercel 部署）待用户执行
- 分支 / 提交：`main`，`2ad4ec2 接入 23 省真题题库、AI 出题评分、挖空依据改为评分点`

## 本次会话已完成

- [x] feat-014 真题题库提取：25 省 docx → 191 道写作题（题面 / 范文 / 解析）
- [x] feat-015 真题接入站点：`/mock` 新增「历年真题」tab；新增 `/patterns` 考情页
- [x] feat-016 AI 服务端：四个接口，OpenAI 兼容，key 只在服务端
- [x] feat-017 AI 实战页：出题 → 写 → 25 分制评分（逐条命中表）→ 批改
- [x] feat-018 挖空依据改为评分点：骨架句 / 分点词 / 好词 / 要点词四层，界面标层级
- [x] feat-020 首页接入 AI 实战与考情入口，四步循环文案对齐

## 验证证据

| 检查项 | 命令 | 结果 | 备注 |
|---|---|---|---|
| 类型检查 | `npx tsc --noEmit -p tsconfig.json` | 退出 0 | |
| 生产构建 | `npm run build` | ✓ 18/18 静态页 | 5 个 `/api/ai/*` 为动态路由 |
| 内容门禁 | `python scripts/audit_data.py` | 退出 0 | 2 条信息性警告（讲义原文空位无提示） |
| 真题数据一致 | 三份 JSON 对比 | 191/191/191 | 0 缺题面；应用文 80 道全有范文 |
| AI 全链路 | `node_modules/.bin/jiti scripts/test_ai_e2e.mjs invitation` | 四功能全通 | 用 `scripts/mock-llm.mjs` 假模型 |
| 浏览器烟测 | `node scripts/verify_ui.mjs --base http://localhost:3000` | 14/14 PASS | 桌面 1280 + 手机 390 × 7 路由 |
| 视觉检查 | `build/shots/*.png` | 通过 | 层级标签、统计数字均正确 |

## 文件变更

- 新增：`scripts/{extract_exam_bank,classify_exam_tasks,build_exam_prompts}.py`、`scripts/{mock-llm,test_ai_e2e,check_cloze,shot_pages,shot_fill}.mjs`
- 新增：`src/lib/ai/{client,prompts,service,http,api}.ts`、`src/app/api/ai/*/route.ts`
- 新增：`src/app/{ai,patterns}/page.tsx`、`src/components/writing/{ai-settings,ai-polish-panel}.tsx`、`src/lib/writing/exam-bank.ts`
- 新增：`public/data/exam-{bank,stats,prompts}.json`、`vercel.json`、`.env.example`
- 修改：`src/lib/writing/cloze.ts`（挖空重写）、`src/app/{mock,page}.tsx`、`src/components/{site-header.tsx,writing/fill-view.tsx}`、`src/lib/storage.ts`、`README.md`

## 已做出的决策

- 真题管线与讲义管线分离（脚本不同、数据结构不同）
- 挖空从「按词长」改为「按评分点」；骨架句每句只挖一个
- AI 用 Next.js Route Handler，不另起 Express 服务
- 模型配置可浏览器临时覆盖（存本机，不入库不进仓库）
- `docx/英语真题Word/` 不进公开仓库（第三方题库原文，README 写明仅供个人学习）

## 阻塞 / 风险

- **真实模型调用未验证**：沙箱内 `ai-gw.juanji.site` 被代理 502 拦截、直连也超时。按参考项目约定用假模型验证链路，**不声称真实模型已验证**。
- **版权风险待用户判断**：`public/data/exam-*.json` 含第三方真题的完整范文与解析，已标来源。仓库是公开的，若需完全规避可只保留统计与题面、去掉 `essayParagraphs` 与 `analysis`。
- 真题分类由规则匹配中文题面，个别长句议论文题面可能偏差；应用文 80 道已逐条核对。
- 本机：`next dev` 被沙箱文件删除守卫挡住 → 用 `npm run build && npm run start`；端口 3000 常有残留进程，改端口前先 `taskkill`。

## 下一会话启动

1. 阅读 `AGENTS.md`、`feature_list.json`、`progress.md`
2. 停掉残留的 `next start`，`npm run build && npm run start`
3. `node scripts/verify_ui.mjs --base http://localhost:3000` 确认基线绿
4. 再动代码

## 下一步建议

- feat-019：用户执行 `vercel` 部署并配置 `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`，用 `curl /api/ai/health` 自检
- feat-019 后跑一次真实模型调用，补上缺的验证证据
- feat-012：剩余 4 个模板的套写对齐，一次只处理一个
- feat-013：扩展 `verify_ui.mjs` 覆盖深色模式
