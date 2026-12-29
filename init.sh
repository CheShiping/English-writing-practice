#!/bin/bash
# Harness entry point: install check -> content gate -> types -> build -> real browser.
# Fast checks first so failures surface cheaply.
#
#   ./init.sh                 full verification
#   ./init.sh --skip-browser  stop after the production build
#   ./init.sh --quick         content gate + type check only
set -euo pipefail
cd "$(dirname "$0")"

QUICK=0
SKIP_BROWSER=0
for a in "$@"; do
  case "$a" in
    --quick) QUICK=1 ;;
    --skip-browser) SKIP_BROWSER=1 ;;
    *) echo "unknown flag: $a"; exit 2 ;;
  esac
done

echo "=== 1/5 环境 ==="
node --version
python --version 2>&1 || python3 --version
[ -d node_modules ] || npm install
echo

echo "=== 2/5 内容门禁（英文必须来自 docx 提取，禁止手抄） ==="
python scripts/audit_data.py || python3 scripts/audit_data.py
# Every 应用文 真题 must have a hand-reviewed genre: no catch-all "letter" bucket.
python scripts/audit_exam_genre.py
# Hand-reviewed model-answer overrides must stay anchored to their handout template.
python scripts/audit_exam_overrides.py
echo

echo "=== 3/5 类型检查 ==="
npx tsc --noEmit -p tsconfig.json
echo

if [ "$QUICK" = "1" ]; then
  echo "=== quick 模式结束（未构建、未跑浏览器） ==="
  exit 0
fi

echo "=== 4/5 生产构建 ==="
# next build overwrites .next; a running next start would then serve stale chunk URLs
# and every page throws ChunkLoadError. Refuse instead of killing someone else's process.
PORT=3458
if curl -s -o /dev/null --max-time 2 "http://localhost:${PORT}/"; then
  echo "!! 端口 ${PORT} 上已有 next start 在运行。"
  echo "   请先手动停止它，再重新运行 ./init.sh（本脚本不会擅自 kill 进程）。"
  exit 1
fi
npm run build
echo

if [ "$SKIP_BROWSER" = "1" ]; then
  echo "=== 已跳过浏览器烟测 ==="
  exit 0
fi

echo "=== 5/6 浏览器烟测（真实渲染：控制台报错 / 横向溢出 / 关键内容 / 两排应用文） ==="
npx next start -p "$PORT" >/dev/null 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do
  curl -s -o /dev/null --max-time 1 "http://localhost:${PORT}/" && break
  sleep 1
done

node scripts/verify_ui.mjs

echo
echo "=== 6/6 浏览器 · AI 评分与选句优化（mock 模型） ==="
node scripts/verify_mock_grade.mjs

echo
echo "=== 验证通过 ==="
echo "下一步："
echo "  1. 看 feature_list.json，只挑一个 status != done 的功能"
echo "  2. 实现它，然后重跑 ./init.sh"
echo "  3. 把证据写进 feature_list.json 的 evidence 与 progress.md"
