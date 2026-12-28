# Blood Space Station

宇宙基地の配管が途切れた。残った酸素ボンベをどの部屋に回せば、全員が次のターンまで生き延びられるか？

[Blood](https://github.com/jkindrix/blood) の線形型と代数的エフェクトを試す、個人開発のパズル。現段階はボンベ1本を扱う実験です。実際の生命維持設備をモデル化するものではありません。

## 最初の実験

Bloodのコンパイラを bloodc として使える環境で実行します。[検証環境と再現手順](docs/zenn/notes/002-oxygen.md)も参照してください。

```sh
bloodc run examples/oxygen.blood
```

通常時は予備が1本残り、供給断では0本になります。2つの独立した試行です。

## 次に作るもの

1. 6区画の接続図と、故障後も酸素源から到達できる区画の判定
2. 孤立した有人区画へのボンベ配分と、全区画で1ターン生存できるかのテスト
3. 故障箇所を選び、供給経路、残数、結果を文字と色で確認できる2D画面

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
