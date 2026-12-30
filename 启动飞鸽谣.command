#!/bin/zsh
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT="${PORT:-8940}"
url="http://127.0.0.1:$PORT/"
if curl --silent --max-time 1 "$url" | grep -q "飞鸽谣"; then
  open "$url"
  exit 0
fi
if ! command -v node >/dev/null; then
  echo "本机缺少 Node.js。请先安装 Node.js，再打开此启动文件。"
  read -r
  exit 1
fi
( for attempt in {1..25}; do
    if curl --silent --max-time 1 "$url" | grep -q "飞鸽谣"; then open "$url"; break; fi
    sleep 0.2
  done ) &
echo "保持本窗口打开即可体验。按 Control + C 结束服务。"
node server.cjs
