#!/bin/sh
set -eu
play() {
    printf '%s\n' "$@" | timeout 5 build/play > build/session.txt
}
expect() {
    grep -Fq "$1" build/session.txt || { echo "Missing: $1" >&2; exit 1; }
}
play 1 h t b 2 X L T b 3 y h t n t n t b 4 x t n l t n y t n t q
expect '全4問クリア'
expect 'S → A → L → M'
expect 'S → B → M → L'
test "$(grep -c '救援到着' build/session.txt)" = 4

# Cancel a losing confirmation. Replacing X with Y releases the reservation.
play 2 t z h l t c x l y h u h t q
expect '先に予備配管'
expect 'A停止中のためZ'
expect 'Uで先に'
expect 'このまま確定'
expect '救援到着'
if grep -q '救援失敗' build/session.txt; then exit 1; fi

# Failed turns lock edits. Retry restores both the stock and first turn.
play 1 t f h t r h t q
expect '救援失敗'
expect '救援到着'
test "$(grep -c '救援到着' build/session.txt)" = 1

play 4 xy '?' '?' x t t n y c l t n y t n x h t q
expect '表示されたキー'
expect '助け合えます'
expect '配管を設置・変更できません'
expect 'ボンベを使い切りました'
expect '救援到着'
test "$(grep -c 'ターン 1/4' build/session.txt)" = 7
# EOF at the warning must not commit a loss or spin.
play 1 t
expect '未供給の部屋 H'

# A failed turn names the unsupplied room and explains why edits are closed.
play 1 t f h q
expect '救援失敗  未供給の部屋 H 居住区'
expect '救援失敗のため編集できません。R で再挑戦、B で問題選択'
test "$(grep -c '救援失敗のため編集できません' build/session.txt)" = 1
play 2 x l t b 1 h t n q
expect '問題 03  ターン 1/3'

# After a win, N moves to the next unsolved mission (skipping solved ones).
play 1 h t n q
expect '問題 02  ターン 1/1'
expect '次の未クリア問題'
echo 'CLI scenarios passed'
