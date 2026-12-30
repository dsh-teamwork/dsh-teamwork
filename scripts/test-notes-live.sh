#!/usr/bin/env bash
# Uses a disposable SQLite database and sends synthetic prompts to DeepSeek.
# DSH_TEST_RUNTIME=/absolute/path/to/host bash scripts/test-notes-live.sh [platform-repo]
set -eu
: "${DSH_TEST_RUNTIME:?Set the absolute path to the DSH test runtime}"
: "${DEEPSEEK_API_KEY:?Set a DeepSeek test key}"
export NOTES_PLUGIN_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "${1:-$NOTES_PLUGIN_DIR/../dsh-teamwork-platform}/server"
overlay=$(mktemp)
trap 'rm -f "$overlay"' EXIT
python3 - >"$overlay" <<'PY'
import json, os
print(json.dumps({"Replace": {
    os.path.abspath("internal/httpapi/notes_live_test.go"):
    os.path.join(os.environ["NOTES_PLUGIN_DIR"], "tests/fixtures/notes_live_test.go")
}}))
PY
unset TEST_POSTGRES_URL TEST_MYSQL_URL
go test -overlay="$overlay" -timeout 6m ./internal/httpapi -run '^TestPrivateNotesLive$' -count=1 -v
