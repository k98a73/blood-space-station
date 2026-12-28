# Zenn執筆ノート

**現行版**　[15 自動配分と残量の検査](notes/015-supply-audit.md) ・　[14 anomalyco/blood への移植と再検証](notes/014-anomalyco.md)

01〜13と候補一覧は移植前の記録です。言語機能・診断・ビルド手順には14以降を使用してください。

仮題「酸素ボンベを二度使ったらコンパイルできない？ Bloodで宇宙基地の故障を再現する」

読者はBloodを初めて触る開発者。まず二重使用のエラーを見せ、次に通常時と故障時の比較を示す。最後に型検査だけでは検証できないゲームのルールを扱う。

- [01 選定の背景](notes/001-selection.md) と [18案の採点・出典](candidates.md)
- [02 予備ボンベ1本の実験と再現手順](notes/002-oxygen.md)
- [03 実装前にパズルの解を確認する](notes/003-game-design.md)
- [04 経路表とエフェクトのサイズ制限](notes/004-engine.md)
- [05 ブラウザで遊ぶために、いつBloodを動かすか](notes/005-browser-design.md)
- [06 色の意味を画面間で保つ](notes/006-design.md)
- [07 正しい判定を間違って描画した話](notes/007-web.md)
- [08 タップが消えた原因と失敗から学べる表示](notes/008-playtest.md)
- [09 修理ドローンと546通りの計画](notes/009-rescue.md)
- [10 ボンベ0本から勝てるかをBloodで判定する](notes/010-rewind.md)
- [11 端末版で失敗後の操作が無反応に見えた話](notes/011-terminal-fixes.md)
- [12 複合災害と救出順の探索](notes/012-crew.md)
- [13 型検査と作戦の成否](notes/013-simulator.md)

[記事下書き](draft.md)

節目ごとに [テンプレート](TEMPLATE.md) を notes/NNN-topic.md にコピーし、ここに追記する。公開用素材のみに絞り、非公開メモはリポジトリに置かない。記事の公開は別工程。
