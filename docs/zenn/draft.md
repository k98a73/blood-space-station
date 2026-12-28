---
title: "酸素ボンベを二度使ったらコンパイルできない？ Bloodで宇宙基地の故障をパズルにした"
emoji: "🚀"
type: "tech"
topics: [blood, programming, gamedev, accessibility]
published: false
---

# 酸素ボンベを二度使ったらコンパイルできない？ Bloodで宇宙基地の故障をパズルにした

**公開前の下書きです。** コード例は実際のファイルと照合してから引用してください。各問題の解答が出てくるので、ゲームを先に遊びたい場合は[こちら](https://k98a73.github.io/blood-space-station/)からどうぞ。

宇宙基地の配管が壊れ、予備の酸素ボンベは1本だけ。居住区と研究室をどう守るか。Bloodの線形型を触ってみる題材として、4問の故障耐性パズルを作りました。

このゲームで試したかったのは、線形型が資源の二重使用をどこまで防ぎ、どの条件をゲーム側のテストに任せるのかです。[ブラウザでプレイ](https://k98a73.github.io/blood-space-station/)できます。ソースは[GitHub](https://github.com/k98a73/blood-space-station)でMITライセンス公開です。

![故障中の基地、供給状況、予備配管とボンベの選択](../design/browser.png)

## なぜ宇宙基地のパズルにしたか

Bloodの線形型を調べる中で、使い切りの資源なら「同じ値を二度使えない」という性質を手で試しやすいと考えました。ボンベ1本を配る状況にすれば、型で保証できることと、ゲームルールが判定することの境界を画面でも説明できます。

テーマ選びでは、国内外7大会から集めた18案を比較しました。宇宙居住施設と故障への備えに関心を持ったきっかけは、NASA International Space Apps Challenge 2025の課題「Your Home in Space: The Habitat Layout Creator」と、ブラジルのPureFlowチームの作品です。同チームの作品は居住施設を3Dで設計・検証するもので、こちらのゲームとは目的も実装も異なります。詳しい採点と出典は[候補一覧](candidates.md)と[選定メモ](notes/001-selection.md)に記録しました。

本作では6区画の接続図、3つの故障、予備配管、1本のボンベを使うターン制ルールを自分で設計しました。実際の宇宙設備の設計や酸素流量を再現するものではありません。

## 線形型でボンベの二重使用を検出する

最初に、小さな例で「供給があればボンベを保管し、途切れたら使う」という分岐を作りました。実験コードは[`examples/oxygen.blood`](../../examples/oxygen.blood)にあります。

```blood
fn remaining() -> i32 / {Supply} {
    let connected = perform Supply.connected();
    let tank: linear i32 = 1;
    if connected == 1 { store(tank) } else { deploy(tank) }
}
```

`Supply.connected()`の返り値はハンドラが決めます。`tank`は各分岐で一度だけ消費されます。同じボンベを二度使うようにコードを書き換えると、Bloodの型検査がE0802を出して拒否します。

この結果は「ボンベの値を線形値として扱うコードで、同じ変数を二度使う誤りを検出できた」という範囲です。別の名前で同じ資源を複製することや、全区画に酸素が届くことまで自動で保証されるわけではありません。

## パズルの判定は状態を列挙して検査する

線形型だけでは、配管図の到達可能性や、4ターンを通したボンベの使いどころは決まりません。そこで基地の経路探索、故障、資源の残数をBloodで実装し、全95状態を列挙しました。各状態の入力と遷移先を生成し、ブラウザはその状態を表示します。ブラウザ側でゲームルールを別実装して、Blood版とのずれを増やさない設計です。

問題03では、初手にXを選ぶとそのターンは全室へ酸素が届きます。しかし次の故障を見越さず医務室にボンベを使うと、最終ターンで研究室を救えません。Yを選ぶ別の手順では、後半にL–M間を逆向きに使います。この差が見えるように、故障予定を最初から表示しています。全問題の仕様と解答は[ゲーム仕様書](../game-spec.md)にあります。

ブラウザ版では、操作中の未供給室、ボンベの仮配分、配管変更で解除された予約を見せます。ボンベを使った後は、どのターンにどの部屋へ使ったかも記録します。実際のプレイレビューでは、素早いタップが無視される問題も見つかり、同じ操作の連打だけを抑える回帰テストを追加しました。詳細は[プレイ記録](notes/008-playtest.md)を参照してください。

## 再現してみる

Linux x86-64、Node.js 22以上、Git、GCC、LLVM 19が必要です。Bloodコンパイラとランタイムは固定した版を[`scripts/install-blood`](../../scripts/install-blood)で取得します。

```sh
git clone https://github.com/k98a73/blood-space-station.git
cd blood-space-station
scripts/install-blood
scripts/test
```

端末版を遊ぶときは`./build/play`、ブラウザ版をローカルで開くときは生成された`build/blood-space-station.html`を使います。ブラウザ操作テストはPlaywrightとChromium系ブラウザが別途必要です。CIはBloodの95状態検査、ブラウザ操作、Betterleaksを実行します。実際のセットアップとテスト対象は[README](../../README.md)に記載しています。

## 作って分かった境界

線形型は、線形値として表現した資源を一度だけ使う制約を型検査に委ねられました。一方、基地のどの部屋が酸素源につながるか、未来の故障に備えてどの配管を選ぶかは、モデルと探索テストの仕事です。型システムを使えばゲーム全体が正しい、という話ではありません。

実験用に試したAPIが現在のBloodでそのまま使えるとは限らないため、記事では実際に固定したコンパイラ版と実行結果を併記します。個別の機能や型保証の範囲は、コードとテストで再現できた内容に限って説明します。

## 参照と制作情報

- [Blood Space Station](https://github.com/k98a73/blood-space-station) · [MITライセンス](../../LICENSE)
- [Blood公式サンプルと実装状況](https://github.com/jkindrix/blood/tree/3ceccbd2d0a57d43bf6d45a197fdc90d553eddf2)
- [NASA International Space Apps Challenge 2025の受賞記録](https://www.nasa.gov/learning-resources/stem-engagement-at-nasa/nasa-announces-2025-international-space-apps-challenge-global-winners/)
- [PureFlowのプロジェクト紹介](https://www.spaceappschallenge.org/2025/find-a-team/pureflow2/?tab=project)

ゲームの画面、ルール、ソースコードは本プロジェクトで制作しました。PureFlowやNASAのコード、画像、3Dモデルは同梱していません。提携・公認関係もありません。

---

**公開前に確認すること**

- [ ] Zennのタグが現行の候補にあること
- [ ] Bloodコード断片をファイルから転記し、コンパイラ版とエラー出力を再確認
- [ ] 外部ページの出典範囲と記載内容を確認
- [ ] リンク、画像の表示、スクリーンショットのメタデータを確認
- [ ] 下書きレビュー後に`published: true`へ変更して投稿
