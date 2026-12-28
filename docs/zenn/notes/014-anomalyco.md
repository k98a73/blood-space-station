# 14　anomalyco/blood でゲームの判定を再検証する

2026-12-28。移植前 0e4d033。対象は [anomalyco/blood v0.0.25](https://github.com/anomalyco/blood/tree/427981f4d5a53da52eaa1f70b75170bd23c2de46)。Linux x86-64、Clang 19、Node.js 24。公式リリースのコンパイラで検証。

## 背景と選択

初期調査で、anomalyco/blood と同名の別プロジェクトを選んでいた。01〜13のコード・実装制約・診断を anomalyco/blood の特性として引用できない。テーマとゲームルールは維持し、端末版、生成器、検査、記事の例を移植した。選定当時の採点は変更せず、現行版での実現性を実装と実測で示す。

[公式スキル](https://github.com/anomalyco/blood/blob/v0.0.25/skills/blood/SKILL.md)と[リリース](https://github.com/anomalyco/blood/releases/tag/v0.0.25)を参照。pre-alpha のため[インストーラー](../../../scripts/install-blood)でLinux x86-64の配布物とSHA-256を固定した。ブラウザでは従来と同じくビルド時の判定を使用する。Wasmへの移行は今回の対象外。

## 再現手順

READMEの前提ツールを用意してリポジトリ直下で実行する。

```sh
scripts/install-blood
scripts/test
./build/oxygen
./build/play
```

[最小例](../../../examples/oxygen.blood)の Tank は linear struct。各枝で move により所有権を渡す。保管と消費の両枝に同じ変数名を置ける。[試験生成](../../../scripts/lab.mjs)では同一の枝で home(move tank) と lab(move tank) を呼ぶケースも検査する。

[救難作戦](../../../src/rescue.blood)は同じ Incident サービスに対して通常の Simulator と修理後の Repaired を provide で切り替える。[テスト](../../../src/main.blood)では同じ response に両実装を渡して送り先の違いを検証する。

## 期待と実測

- 初期の移植では Stdio を要求する関数を個別にビルドすると unsupported generics が出た。main で std.sys.Host を提供し、引数で各生成器を呼び分けて解消した。
- 最小例は1、0の順で出力。固定した25通りの分岐のうち16通りが通り、9通りで use_after_move。旧版の診断番号は使用しない。
- 旧ビルドと基本95状態、正解列、救難546計画、救出93状態の出力をバイト単位で照合。シミュレーターは関数と診断表記を除く1,920件の実行結果が一致した。
- Chromium 156 とPlaywrightで移植前後のブラウザ試験を実施。幅1280・840・640のキーボードと390・320のタッチを模擬し、二重使用で停止、研究室だけに修正して復旧することを確認した。

## 限界と次の問い

消費済みの同じ値を再度渡せないことと、同じボンベの別名登録を防ぐことは別の性質。経路、数量、勝敗は引き続き全探索と独立したテストで照合する。実機、他OS、他のコンパイラ版は未検証。

## 記事素材

[インスペクターの画面](../../design/simulator.png)は移植後に撮影した。実際の関数と分岐結果を参照できる。ゲーム固有のコードと図は本作で作成した。画像の背景とメタデータを確認済み。
