#!/usr/bin/env bash
#
# Smoke test: starts the server on a spare port with a throwaway database,
# calls every route with curl, and checks both the status codes and the data.
#
#   npm test                      (or: bash scripts/smoke.sh)
#   SMOKE_PORT=5090 npm test      (use a different port)
#
# It never touches lil_crud.sqlite: the server is pointed at a temp file
# with the DB_FILE environment variable, and that file is deleted at the end.

set -u   # using a variable that was never set is an error

# Always run from the repo root, no matter where the script was called from.
cd "$(dirname "$0")/.." || exit 1

PORT="${SMOKE_PORT:-5083}"
BASE="http://localhost:$PORT"

# Ports other things on this project use. Refuse them.
case "$PORT" in
  5001|5081|5082) echo "Port $PORT is reserved, pick another SMOKE_PORT."; exit 1 ;;
esac

# A temp folder holds the database and curl's scratch files. The database
# file itself must NOT exist yet, so the server creates and seeds it.
TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/lil_crud_smoke.XXXXXX")" || exit 1
DB_FILE="$TMP_DIR/smoke.sqlite"
SERVER_PID=""

# ---------- cleanup: runs on ANY exit (success, failure, Ctrl-C) ----------
cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" 2>/dev/null        # only the server WE started
    wait "$SERVER_PID" 2>/dev/null
  fi
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT
trap 'exit 130' INT TERM

# ---------- start the server and wait until it answers ----------
# If something already answers on this port we would be testing the wrong server.
if curl -s -o /dev/null --max-time 2 "$BASE/us"; then
  echo "Something is already running on port $PORT. Set SMOKE_PORT to a free port."
  exit 1
fi

PORT="$PORT" DB_FILE="$DB_FILE" node server/server.js > "$TMP_DIR/server.log" 2>&1 &
SERVER_PID=$!

tries=0
until curl -s -o /dev/null --max-time 2 "$BASE/us"; do
  tries=$((tries + 1))
  # Give up if the server crashed, or after ~10 seconds (50 tries x 0.2s).
  if ! kill -0 "$SERVER_PID" 2>/dev/null || [ "$tries" -ge 50 ]; then
    echo "Server did not start. Its output was:"
    cat "$TMP_DIR/server.log"
    exit 1
  fi
  sleep 0.2
done
echo "Server is up on port $PORT (pid $SERVER_PID), database: $DB_FILE"

# ---------- helpers ----------
PASSED=0
FAILED=0

# check "description" "expected" "actual"  ->  prints one PASS or FAIL line.
check() {
  if [ "$2" = "$3" ]; then
    PASSED=$((PASSED + 1))
    echo "PASS  $1"
  else
    FAILED=$((FAILED + 1))
    echo "FAIL  $1  (expected: $2, actual: $3)"
  fi
}

# request METHOD PATH [JSON_BODY]  ->  puts the response status code in $STATUS.
request() {
  if [ "$#" -ge 3 ]; then
    STATUS="$(curl -s -o "$TMP_DIR/body" -w '%{http_code}' --max-time 5 \
      -X "$1" -H 'Content-Type: application/json' -d "$3" "$BASE$2")"
  else
    STATUS="$(curl -s -o "$TMP_DIR/body" -w '%{http_code}' --max-time 5 -X "$1" "$BASE$2")"
  fi
}

# us 'JS expression using rows'  ->  does GET /us and prints the expression's
# value as JSON, so the string "Lexi" prints WITH quotes and true prints as true.
# Prints ERROR if the response is not JSON, and undefined for a missing row.
us() {
  curl -s --max-time 5 "$BASE/us" | node -e '
    let text = "";
    process.stdin.on("data", (chunk) => (text += chunk));
    process.stdin.on("end", () => {
      try {
        const rows = JSON.parse(text);
        console.log(JSON.stringify(eval(process.argv[1])));
      } catch (err) {
        console.log("ERROR");
      }
    });' "$1"
}

# Shortcuts built on us():
row_count() { us 'rows.length'; }
name_of()   { us "(rows.find((row) => row.id === $1) || {}).name"; }
hungry_of() { us "(rows.find((row) => row.id === $1) || {}).ishungry"; }

# An id that is definitely not in the table.
NO_SUCH_ID=999999

# ======================= GET /us =======================
# A fresh database has the 4 seed rows from database.sql, ordered by id.
echo
echo "--- GET /us ---"
request GET /us
check "GET /us responds 200" "200" "$STATUS"
check "GET /us sends an array" "true" "$(us 'Array.isArray(rows)')"
check "fresh database has the 4 seed rows" "4" "$(row_count)"
check "seed names, in order" '["Lexi","Heather","Mahad","Mustafa"]' "$(us 'rows.map((row) => row.name)')"
check "seed ishungry values are true/false" '[true,false,true,false]' "$(us 'rows.map((row) => row.ishungry)')"
check "rows are ordered by id" '[1,2,3,4]' "$(us 'rows.map((row) => row.id)')"
check "every row has an inserted_at" "true" "$(us 'rows.every((row) => typeof row.inserted_at === "string" && row.inserted_at !== "")')"

# ======================= POST /us =======================
# A good name adds a row (trimmed, not hungry). A blank name adds nothing.
echo
echo "--- POST /us ---"
request POST /us '{"name": "  Zed  "}'
check "POST a name responds 201" "201" "$STATUS"
check "POST added one row" "5" "$(row_count)"
NEW_ID="$(us 'rows[rows.length - 1].id')"      # the row we just added is last
check "POSTed name was trimmed" '"Zed"' "$(name_of "$NEW_ID")"
check "POSTed row is not hungry" "false" "$(hungry_of "$NEW_ID")"

request POST /us '{"name": ""}'
check "POST blank name responds 400" "400" "$STATUS"
request POST /us '{"name": "    "}'
check "POST whitespace-only name responds 400" "400" "$STATUS"
request POST /us '{}'
check "POST missing name responds 400" "400" "$STATUS"
check "bad POSTs added nothing" "5" "$(row_count)"

# ======================= PUT /us/:id (toggle hungry) =======================
# Row 1 (Lexi) starts hungry. Toggling flips it, toggling again flips it back.
echo
echo "--- PUT /us/:id (toggle hungry) ---"
request PUT /us/1
check "toggle row 1 responds 200" "200" "$STATUS"
check "row 1 flipped to not hungry" "false" "$(hungry_of 1)"
check "toggle left row 2 alone" "false" "$(hungry_of 2)"
check "toggle left row 1's name alone" '"Lexi"' "$(name_of 1)"
request PUT /us/1
check "toggle row 1 again responds 200" "200" "$STATUS"
check "row 1 flipped back to hungry" "true" "$(hungry_of 1)"
request PUT "/us/$NO_SUCH_ID"
check "toggle unknown id responds 404" "404" "$STATUS"

# ======================= PUT /us/:id/name (edit name) =======================
# The new feature. Row 1 is hungry and row 2 is not, so we edit both to
# prove that changing a name never changes ishungry.
echo
echo "--- PUT /us/:id/name (edit name) ---"
request PUT /us/1/name '{"name": "Alexis"}'
check "edit name of row 1 responds 200" "200" "$STATUS"
check "row 1's name changed" '"Alexis"' "$(name_of 1)"
check "row 1 is still hungry" "true" "$(hungry_of 1)"

request PUT /us/2/name '{"name": "   Heather B   "}'
check "edit name with spaces around it responds 200" "200" "$STATUS"
check "row 2's name changed and was trimmed" '"Heather B"' "$(name_of 2)"
check "row 2 is still not hungry" "false" "$(hungry_of 2)"

check "edits left the other names alone" '["Mahad","Mustafa","Zed"]' "$(us 'rows.slice(2).map((row) => row.name)')"
check "edits did not add or remove rows" "5" "$(row_count)"

# Bad names: each one must respond 400 and leave row 1 exactly as it was.
request PUT /us/1/name '{"name": ""}'
check "edit with blank name responds 400" "400" "$STATUS"
check "  ...and row 1's name is unchanged" '"Alexis"' "$(name_of 1)"

request PUT /us/1/name '{"name": "     "}'
check "edit with whitespace-only name responds 400" "400" "$STATUS"
check "  ...and row 1's name is unchanged" '"Alexis"' "$(name_of 1)"

request PUT /us/1/name '{}'
check "edit with missing name responds 400" "400" "$STATUS"
check "  ...and row 1's name is unchanged" '"Alexis"' "$(name_of 1)"

request PUT /us/1/name
check "edit with no body at all responds 400" "400" "$STATUS"
check "  ...and row 1's name is unchanged" '"Alexis"' "$(name_of 1)"

request PUT /us/1/name '{"name": 42}'
check "edit with a number as the name responds 400" "400" "$STATUS"
check "  ...and row 1's name is unchanged" '"Alexis"' "$(name_of 1)"

request PUT /us/1/name '{"name": ["Bob"]}'
check "edit with an array as the name responds 400" "400" "$STATUS"
check "  ...and row 1's name is unchanged" '"Alexis"' "$(name_of 1)"

check "bad edits did not change row 1's ishungry" "true" "$(hungry_of 1)"

# Unknown id: 404, and no row is created or changed.
request PUT "/us/$NO_SUCH_ID/name" '{"name": "Nobody"}'
check "edit name of unknown id responds 404" "404" "$STATUS"
check "  ...and no row was added" "5" "$(row_count)"
check "  ...and nobody got renamed to it" "false" "$(us 'rows.some((row) => row.name === "Nobody")')"

# The old toggle route must still work after the new route was added.
request PUT /us/1
check "toggle still responds 200 after an edit" "200" "$STATUS"
check "toggle still flips ishungry" "false" "$(hungry_of 1)"
check "toggle kept the edited name" '"Alexis"' "$(name_of 1)"

# ======================= DELETE /us/:id =======================
# Delete the row we POSTed earlier. Deleting it twice is a 404.
echo
echo "--- DELETE /us/:id ---"
request DELETE "/us/$NEW_ID"
check "delete a row responds 200" "200" "$STATUS"
check "deleted row is gone" "undefined" "$(name_of "$NEW_ID")"
check "delete removed exactly one row" "4" "$(row_count)"
request DELETE "/us/$NEW_ID"
check "deleting the same row twice responds 404" "404" "$STATUS"
request DELETE "/us/$NO_SUCH_ID"
check "delete unknown id responds 404" "404" "$STATUS"
check "failed deletes removed nothing" "4" "$(row_count)"

# ======================= summary =======================
echo
echo "$PASSED passed, $FAILED failed"
if [ "$FAILED" -gt 0 ]; then
  exit 1
fi
exit 0
