cd "$(dirname "$0")/.."; node source/build-sql.mjs; bash tests/stack.sh 2>&1 | tail -8
