#!/usr/bin/env bash
cd "$(dirname "$0")/.."; pkill -f tests/gateway.mjs; pkill -f tests/web.mjs; bash tests/re.sh | tail -1; (node tests/gateway.mjs >/tmp/gw.log 2>&1 &); (node tests/web.mjs >/tmp/web.log 2>&1 &); sleep 2
