# 15　ボンベを一度だけ渡しても、残量を間違える？

- 2026-12-29、移植後の f3c358e を基点に[配分実験](../../../src/audit.blood)を追加。ローカルで検証済み。
- 所有権の移動、配分後の残量、実際に救える部屋を別々に検査した。

## 背景と選択

配管Yでは、A–H破断でもA停止でも居住区だけが孤立する。「A停止なら居住区、それ以外は保管」ではA–H破断を救えない。故障番号の条件を増やす手もあるが、既存の[経路探索](../../../src/station.blood)なら新しい故障ごとに条件を書き足さずに済む。

そこで故障は Incident から取得し、経路を調べてから送る先を決めた。2室以上なら destination が `fails { Shortage }` で孤立室を返す。1室に送っても全室供給には届かないので、今回は配分を取りやめる。allocate は catch の中でもボンベを保管する。判定の記録はコピーできるが、Stock 自体は線形値のまま。

## 再現手順

macOS 27.3.1 arm64、Apple Clang 21.0.0、Node.js 26.13.1、[Blood v0.0.25](https://github.com/anomalyco/blood/tree/427981f4d5a53da52eaa1f70b75170bd23c2de46)（store vintage #e480e909）。[公式リリース](https://github.com/anomalyco/blood/releases/tag/v0.0.25)の macOS arm64 版を SHA-256 で照合し、展開先を PATH に追加した。Linux x86-64 の手順は [README](../../../README.md#セットアップと自動テスト) を参照。blood は各パッケージで別のストアを使う。最初は BLOOD_DB を共通の場所に固定したため examples が選ばれ、src でテストが0件になった。指定を外して解消した。

```sh
scripts/test
node tests/audit.mjs
./build/play audit
```

残量の誤りは一時コピーで再現できる。次の最後のテストだけは失敗を期待する。

```sh
work=$(mktemp -d)
cp src/*.blood "$work/"
sed 's/consume(move tank)/keep(move tank)/' src/audit.blood > "$work/audit.blood"
(cd "$work" && blood check && blood test -k 'repair changes reachability')
```

## 期待と実測

[コンパイラ試験](../../../scripts/lab.mjs)では二重使用9本で use_after_move、一致する枝で 0 を返すだけにすると linear_not_consumed、Incident の提供を外すと service_wiring。いずれも終了コード1。保管も所有権を渡すので、上の残量改変は blood check を通った。配管XでA停止を試すと研究室に送りながら残り1本になり、allocate の事後条件で ensures_violation が発生した。元の consume では残り0本。Incident.Repaired に替えると全室に届き、残り1本。

[比較テスト](../../../tests/audit.mjs)では配管ごとに固定80案（条件5種類×両枝の命令4種類ずつ）を正常と故障5件で採点。最高点と、孤立が1室以下の件数から予想した自動配分の合格数は実測と一致した。

| 配管 | 固定案の最高点 | 自動配分 |
|---|---:|---:|
| なし | 3/6 | 5/6 |
| X | 3/6 | 6/6 |
| Y | 5/6 | 6/6 |
| Z | 4/6 | 5/6 |

配管なしとZでA停止のときだけ、居住区と研究室が同時に孤立した。配管なしの出力は `0 6 0 1 34`。Xに替えると `1 6 4 0 0` になり、研究室に送って解決した。

## 限界と次の問い

各試行は独立。自動配分は配管の状態まで使えるので、ブラウザの命令だけで6件に合格できるという意味にはならない。比較の両側が trace を共有するため、経路自体の正しさはこの比較だけでは分からない。今回の追加は検証コマンドに限定し、ブラウザ操作、実機、Linuxでの再試験は行っていない。

## 記事素材

[公式の案内](https://blood-lang.org/llms.txt)は例の対象版を0.0.19と明記している。[固定タグのスキル](https://github.com/anomalyco/blood/blob/v0.0.25/skills/blood/SKILL.md)と[言語資料](https://github.com/anomalyco/blood/blob/v0.0.25/skills/blood/references/language.md)を参照し、診断は配布版で確認した。表は本作の架空入力による測定。画像の追加なし。

- [x] 個人情報・秘密情報を目視確認した
- [x] 再現手順のコマンドと結果を確認した
- [x] Betterleaksの検査を通した
