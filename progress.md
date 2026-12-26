# 会话进度日志

## 当前状态

**最后更新：** 2026-12-26 15:20
**会话 ID：** 2026-12-26-ai-exam-bank
**当前功能：** feat-020 首页接入新入口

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
