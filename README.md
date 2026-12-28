# Blood Space Station

[![Blood](https://github.com/k98a73/blood-space-station/actions/workflows/blood.yml/badge.svg?branch=main)](https://github.com/k98a73/blood-space-station/actions/workflows/blood.yml)
[![Betterleaks](https://github.com/k98a73/blood-space-station/actions/workflows/betterleaks.yml/badge.svg?branch=main)](https://github.com/k98a73/blood-space-station/actions/workflows/betterleaks.yml)
[![GitHub Pages](https://github.com/k98a73/blood-space-station/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/k98a73/blood-space-station/actions/workflows/pages.yml)

**宇宙基地の配管が途切れた。予備の酸素ボンベは1本。居住区と研究室の両方を救うには、どこに予備の配管を通す？**

[anomalyco/blood v0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25) の線形型とサービスの差し替えを、資源配分パズルで学ぶ個人開発プロジェクトです。型で防げるミスとゲーム側で判定する条件の違いを、プログラミング言語やパズルに興味のある人が手元で試せるようにします。

**基本4問はブラウザと端末で、追加の救難作戦3本とクルー救出3本はブラウザで遊べます。** [ゲームロジック](src/station.blood)、[端末操作](src/play.blood)、[解の探索](src/check.blood)はBloodで実装しています。ブラウザ版もBloodが生成する[状態遷移データ](src/check_states.blood)で動作します。

**[ブラウザで今すぐプレイ](https://k98a73.github.io/blood-space-station/)** · [設計・プレイ画面](docs/design/browser.png)

**[ゲーム仕様書 v1.0（承認済み）](docs/game-spec.md)**　基地の構造、故障の種類、ターン進行、勝敗条件、全4問の難易度と解答を記載しています。

[ブラウザ版の設計資料](docs/design/README.md)　企画・要件・基本設計・詳細設計、画面遷移とPC／スマートフォンのワイヤーフレームをまとめています。

[DESIGN.md](DESIGN.md)　ブラウザ版の共通トークン・デザインの判断基準。

## 着想元と、このプロジェクトで設計した部分

国内外7大会の[18案を比較](docs/zenn/candidates.md)しました。総合点は32/35点で同率5位。故障の影響を図で見せながら、ボンベの二重使用をコンパイル時に検出できる点を重視して選びました。[選定の経緯](docs/zenn/notes/001-selection.md)に評価軸と他の候補を残しています。

- **題材の出典**　NASA International Space Apps Challenge 2025 の課題「Your Home in Space: The Habitat Layout Creator」とブラジルの[PureFlowの作品](https://www.spaceappschallenge.org/2025/find-a-team/pureflow2/?tab=project)です。[NASAの受賞記録](https://www.nasa.gov/learning-resources/stem-engagement-at-nasa/nasa-announces-2025-international-space-apps-challenge-global-winners/)によると、同チームは宇宙居住施設を3Dで設計・検証し、太陽嵐などの影響を試せる仕組みを開発しました。宇宙の居住環境と故障への備えを扱う点に着想を得ました。
- **本作の設計**　基地を6区画の接続図に単純化し、供給が途絶えた有人区画へ限られたボンベを配るターン制パズルを構想しました。現在の[実験コード](examples/oxygen.blood)では、供給状態を引数で切り替え、1本のボンベを線形値として扱います。
- **技術資料と素材**　[Bloodの公式サンプルと実装状況](https://github.com/anomalyco/blood/tree/v0.0.25)を参照しました。現在の実装にPureFlowのコード、画面、3DモデルやNASAの画像・データは含めていません。NASAやPureFlowとの提携・公認関係はありません。

## 故障シミュレーターとデイリーチャレンジ

[ブラウザ版](https://k98a73.github.io/blood-space-station/)の「故障シミュレーター」でA案をB案にコピーし、B案の「一致したら」を「L 研究室」に変えてみてください。A停止時に研究室を救えるか、同じ故障で2案を比較できます。

**Bloodインスペクター**を開くと、実際に検査した関数、故障に応じた分岐、ボンベの残量を確認できます。「H＋L 二重使用」は型検査で止まります。既存の3モードでも現在の判定を解説します。

**デイリーチャレンジ**は3〜4件の故障に1つの作戦で対応する問題です。日本時間の午前0時に切り替わる12日周期で、達成日をブラウザに記録します。[遊び方と実装](docs/simulator.md)

![A停止時に2案を比較し、B案のBlood関数と残量を確認](docs/design/simulator.png)

## クルー救出　誰を先に助ける？

[ゲームを開く](https://k98a73.github.io/blood-space-station/) → **クルー救出へ**。毎ターン、酸素漏れ・過熱・停電が同時に発生します。先に救出した人の区画では、その後も資源を使いません。今回は無傷の人を先に救うと、次の災害をしのげるかもしれません。

1人を選んで酸素・水・電力の変化を確認し、救出を確定。3ターン後に最後の1人を救援船へ引き渡せば成功です。指定の資源を残して3つの★実績に挑戦できます。[ルールとBloodの実装](docs/crew.md)

![ソラを選び、居住区の酸素消費がなくなった予報](docs/design/crew.png)

## 6ターンを先読みする救難作戦

[ゲームを開く](https://k98a73.github.io/blood-space-station/) → **救難作戦へ**。初めてなら「遊びながら覚える」で基本操作を試せます。

1. 故障予告を読み、最初の配管を選びます。途中で替えるなら、切り替え先と開始ターンを指定します。
2. 修理ドローンで故障を防ぐターンを1つ選びます。ボンベは最初の孤立時に1室へ自動で使われます。
3. 「6ターンを実行」で結果を確認。記録を選んで経路を見直し、計画を練り直せます。救援に成功したら、配管を替えずに守るなどの★特別目標に挑戦できます。

![救難作戦の故障予告、初手の予測と修理計画](docs/design/rescue.png)

[作戦のルール](docs/rescue.md) ・ [ドローンの電池を線形値として扱うBlood実装](src/rescue.blood)

## ブラウザで遊ぶ

[セットアップ](#セットアップと自動テスト)で scripts/test を実行後、**build/blood-space-station.html** をブラウザで開きます。この1ファイルに盤面、基本95状態、救難作戦546計画、クルー救出93状態、故障シミュレーターと日替わり問題、画像を収録しているため、プレイ時にサーバーやBloodのインストールは必要ありません。配信用の分割版は build/web/ に生成されます。こちらはHTTP経由で開きます。

1. 「遊びながら覚える」で問題01「最初の警報」に進みます。図の×と各室の状態から、酸素が届かない部屋を探します。
2. ボンベを仮配分し、「ターンを確定」を押します。未供給室が残る場合は選び直せます。
3. 問題02からは予備配管も選びます。問題03・04では次の破断を見越して資源を残すか考えましょう。

配管を変えるとボンベの仮配分も解除されます。操作欄で現在の故障と未供給室を確認してください。使用後は、何ターン目にどの部屋で使ったかが残ります。失敗したら「再挑戦」でその問題の最初からやり直せます。クリア後は次の未クリア問題へ直接進めます。

TabとShift+Tabで移動、EnterまたはSpaceで決定、Escで確認を閉じます。基本問題のクリア、救難作戦とクルー救出の最高評価は同じブラウザに自動保存します。問題選択の末尾で確認後に消去できます。保存が使えない場合はページを開いている間のみ保持します。途中の計画と巻き戻し履歴は再読み込みで消えます。

### 迷ったときは

基本01・02の上部に練習の手順が出ます。ヒントは現在の計画に応じて2段階で変化します。ボンベが0本でも全室に届いていれば確定できます。復旧できないときは「ターン○に戻って選び直す」で、まだクリアできる直近のターンの開始時まで戻れます。開いたヒントは再挑戦でも引き継ぎます。

[巻き戻し画面の例（基本03の攻略情報あり）](docs/design/rewind.png) ・ [勝利判定の検証メモ](docs/zenn/notes/010-rewind.md)

![問題02のブラウザ版で酸素供給状況、予備配管、仮配分を表示](docs/design/browser.png)

## 端末で遊ぶ

[セットアップ](#セットアップと自動テスト)の後、端末で `./build/play` を実行します。UTF-8対応の端末を使い、1文字ずつ入力してEnterで送信してください。途中で終了すると進捗はリセットされます。

| 入力 | 操作 |
|---|---|
| 1〜4 | メニューから問題を選ぶ |
| X / Y / Z | 予備配管をB–H / L–M / A–Mに仮設置（問題2以降） |
| H / L / M | 居住区 / 研究室 / 医務室へボンベを仮配分 |
| U / C | ボンベだけ取り消す / 今ターンの仮選択をすべて戻す |
| T / N | 確定して結果を見る / 成功時に次のターンへ進む。クリア後は次の未クリア問題へ進む |
| F | 未供給の警告が出たときだけ、敗北を承知で確定する |
| ? / R / B / Q | ヒント / 再挑戦 / 問題選択 / 終了 |

最初は `1` で入門問題を選び、未供給の部屋を探しましょう。上級では先の故障予定も見ながら、1回だけ使える付け替えのタイミングを選びます。`>` が現在の故障を示します。接続図は通常配管を表し、実際に届く経路は各室の横に表示します。

## ボンベ1本の実験と動作原理

旧版（0e4d033まで）は同名の別言語を使用していました。現在は端末版、状態生成、シミュレーター、CIをすべて [anomalyco/blood](https://github.com/anomalyco/blood) に移植しています。[移植と検証の記録](docs/zenn/notes/014-anomalyco.md)

[救難作戦](src/rescue.blood)では、`provide` で通常の故障を返す `Incident.Simulator` と、ドローンが修理した状態を返す `Incident.Repaired` を選択します。以下はボンベの所有権だけを取り出した例です。

| 独立した試行 | ボンベの扱い | 結果 |
|---|---|---|
| 酸素が届く | 保管する | 残り1本 |
| 供給が途切れる | 使用する | 残り0本 |
| 同じボンベを2回使うコードに変更 | 型検査で拒否 | use_after_move |

```blood
pub linear struct Tank { pub units: i32 }

pub fn deploy(move tank: Tank) -> i32 {
    let Tank { units } = tank
    units - 1
}

pub fn store(move tank: Tank) -> i32 {
    let Tank { units } = tank
    units
}

pub fn remaining(connected: bool) -> i32 {
    let tank = Tank { units: 1 }
    if connected { store(move tank) } else { deploy(move tank) }
}
```

`linear struct Tank` を `move` で渡します。`linear` は同じ変数をちょうど1回使うよう検査します。別の変数に同じボンベを重複登録するミスや、全室に酸素が届くかどうかは別途検証が必要です。

### 故障番号と孤立した部屋、どちらを見て送る？

セットアップ後に `node tests/audit.mjs` を実行すると、ブラウザで組める固定作戦と、[配管をたどって自動配分する実験](src/audit.blood)を比較できます。正常時と5種類の故障をそれぞれボンベ1本で試すと、固定作戦の最高は配管Yで5件、自動配分はXとYで全6件に合格します。自動配分は検証用で、ブラウザの選択肢には含めていません。

`./build/play audit` で全24件の内訳を出力します。[列の読み方](docs/simulator.md#自動配分の検証) ・ [ボンベを送っても残量が減らないミスを再現する](docs/zenn/notes/015-supply-audit.md)

## セットアップと自動テスト

Linux x86-64、Node.js 22以上、Git、curl、SHA-256が照合できるcoreutils、glibc 2.27以上、Clang 19、tar が必要です。インストーラーは anomalyco/blood v0.0.25 の公式Linux版をダウンロードし、ハッシュを照合してプロジェクト内の .tools に配置します。

```sh
git clone https://github.com/k98a73/blood-space-station.git
cd blood-space-station
scripts/install-blood
scripts/test
./build/play
```

テストでは[基本問題の95状態の探索](src/check_states.blood)、各状態からの勝利可能性、基本問題の正解パターン、[救難作戦の546通りの計画](src/rescue.blood)、[故障シミュレーターの1,920件](src/lab.blood)、[クルー救出の93状態](src/crew.blood)と[端末の操作例](tests/play.sh)も確認します。通常時と供給断の出力を順に照合し、シミュレーターの9つの二重使用例で所有権エラーを確認します。片方の枝でボンベを放置した場合と、故障サービスの指定を忘れた場合の診断も検査します。次の表示を含み、スクリプト全体が終了コード0で終われば成功です。

```text
1
0
use_after_move confirmed for all 9 invalid programs
```

ビルド後は `./build/oxygen` で正常版だけを実行できます。[再現手順と実験記録](docs/zenn/notes/014-anomalyco.md)

### ブラウザ自動テスト

scripts/test 実行後にChromium系ブラウザとPlaywrightを使用します。テスト用のローカルサーバーは自動で終了します。[プレイレビューと修正記録（解答を含む）](docs/zenn/notes/008-playtest.md)にタッチ操作とキーボード操作の検証内容をまとめています。

```sh
npm install --prefix .tools/ui-test --ignore-scripts playwright@1.56.1
CHROME="$(command -v chromium)" NODE_PATH="$PWD/.tools/ui-test/node_modules" node tests/browser.cjs
```

## 技術構成と開発方針

| 担当 | 採用技術・方針 |
|---|---|
| 判定ロジック | anomalyco/blood v0.0.25、Clang 19 |
| テストとCI | POSIXシェル、GitHub Actions、Betterleaks |
| 端末版 | Bloodと標準入力。パズルの判定と表示を別モジュールに分離 |
| ブラウザ版 | HTML、CSS、JavaScript、SVG。判定と描画を分離し、[UI設計プロンプト](docs/ui-design-prompt.md)を適用。[表示規則](docs/ui-spec.md)を参照 |
| 配信 | GitHub Pages。静的ファイルで動作し、サーバー処理、有料API、ゲーム内の外部通信は不要 |
| ライセンス | MIT。詳細は[LICENSE](LICENSE) |

mainを常に動かせる状態に保つトランクベース開発を採用しています。小さく変更し、pushとプルリクエストのたびにテストと漏洩検査を実行します。

## ロードマップ

- [x] 予備ボンベ1本の分岐と二重使用の自動テスト
- [x] 6区画の配管と故障後の到達判定
- [x] ボンベ配分、残数の検算、1ターンの生存判定
- [x] 端末で全4問をプレイ、ヒントと再挑戦
- [x] キーボードで操作でき、色と文字で供給状態が分かる2D盤面
- [x] 故障シミュレーター、作戦の分岐比較、Bloodインスペクター、デイリーチャレンジ
- [x] 複合災害、3資源の管理、クルー救出と実績の保存
- [x] 操作ガイド、救難作戦とターン別の振り返り
- [x] GitHub Pagesでプレイデモを公開
- [x] Zenn記事の下書きとポートフォリオ情報を整理
- [ ] Zenn記事の推敲・公開

実際の気圧や流量は扱いません。教育・娯楽向けの簡易モデルで、生命維持設備の設計には使用できません。

## 公開前のチェック

Linux x86-64 / arm64 で Git、curl、tar、sha256sum、install を使用。新しいクローンごとに以下を実行します。既存のフックがある場合は先に統合してください。

```sh
scripts/install-betterleaks
git config --local core.hooksPath .githooks
scripts/scan staged
scripts/scan history
```

Gitの名前は公開用の別名、メールはGitHubのSettings → Emailsで確認したnoreplyアドレスをローカル設定に使います。他のOSでは[Betterleaks 2.0.3](https://github.com/betterleaks/betterleaks/releases/tag/v2.0.3)を検証して .tools/betterleaks に配置します。

コミット前はステージ全体、push前はコミットメッセージを含む履歴を検査します。GitHub ActionsもpushとPRで再検査します。CIは送信後の検査です。検出された場合は公開前に該当箇所を修正し、漏れた認証情報は失効・再発行してください。

標準の秘密情報検出にメール、日本の携帯番号、一部のホームパスを追加しています。氏名、住所、画像内の情報やメタデータなどは目視で確認してください。

[Zenn執筆ノート](docs/zenn/README.md) ・ [開発エージェント向け指示](AGENTS.md)

## 作者・ライセンス

個人開発　[k98a73](https://github.com/k98a73) ／ [不具合報告・提案](https://github.com/k98a73/blood-space-station/issues)

このリポジトリ独自のコードと文書には [MIT License](LICENSE) が適用されます。[Blood](https://github.com/anomalyco/blood) と [Betterleaks](https://github.com/betterleaks/betterleaks) にはそれぞれのライセンスが適用されます。
