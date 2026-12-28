---
version: "alpha"
name: Blood Space Station
description: 日本語の酸素配分パズル。静かな管制室で故障、供給経路、確定後の残数を読み取る。
colors:
  primary: "#65E1C1"
  canvas: "#091521"
  surface: "#14263A"
  ink: "#EFF6FF"
  muted: "#B5C6DB"
  tank: "#FFC66D"
  fault: "#FF9089"
  action: "#89BDFF"
  boundary: "#8297B4"
  spare: "#E2CBFF"
typography:
  title:
    fontFamily: system-ui
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.5
  section:
    fontFamily: system-ui
    fontSize: 1.25rem
    fontWeight: 700
    lineHeight: 1.6
  resource:
    fontFamily: system-ui
    fontSize: 1.125rem
    fontWeight: 700
    lineHeight: 1.6
  body:
    fontFamily: system-ui
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: system-ui
    fontSize: 1rem
    fontWeight: 700
    lineHeight: 1.6
rounded:
  control: 8px
  panel: 12px
spacing:
  none: 0px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 32px
  xl: 48px
  xxl: 64px
components:
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "{spacing.md}"
  button-commit:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.canvas}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
  button-action:
    backgroundColor: "{colors.action}"
    textColor: "{colors.canvas}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
  button-selected:
    backgroundColor: "{colors.spare}"
    textColor: "{colors.canvas}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
  button-danger:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.fault}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
  panel-caption:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.body}"
  inactive-pipe-label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.boundary}"
    typography: "{typography.body}"
  status-tank:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tank}"
    typography: "{typography.body}"
---

## Overview

「静かな管制室」。初めて遊ぶ人も、故障した場所、酸素が届く部屋、確定で失う資源の順に読めるようにする。盤面を動かさず、同じ場所で前後の違いを比べられるようにする。

ブラウザ版の共通値はこのファイルのYAMLを正とする。[Google Labsの仕様](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md)に従い、設計理由と適用条件を本文に記す。[6体系の比較と作図規則](docs/ui-spec.md)と[画面別の遷移と図](docs/design/05-screens.md)も併用する。

## Colors

canvas をページ下地、surface を情報面、ink を本文、muted を補足に使う。primary は酸素が届いた経路とターン確定、action は一般操作とフォーカス、spare は予備配管、tank はボンベ、fault は故障・未供給・敗北、boundary は休止中の線と境界を表す。

塗りボタンには canvas 色の文字を載せる。文字は背景と4.5対1以上、状態線とフォーカスは3対1以上を保つ。無効操作の理由も読める濃さで残す。

## Typography

日本語のフォールバックは Hiragino Sans、Yu Gothic、Noto Sans JP、sans-serif の順。OSの文字拡大を尊重し、残数には等幅数字を使う。title は問題名と結果、section は盤面と操作欄、resource は資源名。本文は左揃え、ボタンは中央揃え。長文を省略記号で隠さない。

## Layout

余白は spacing のみ。ボタン間は xs、面の内側は狭い幅で sm、広い幅で md。本文幅は最大1200px。840 CSS px 未満は左右 sm で縦1列。840px以上は左右 lg、列間 md を取り、問題一覧は等幅2列、作戦と結果は盤面対操作欄を2対1にする。読み込み、警告、エラーは最大480pxの単一欄。320px幅と200%拡大でも横スクロールを生じさせない。

## Elevation & Depth

面の色と余白で情報を分ける。影や発光で重要度を示さない。未供給の確認だけをモーダルにし、背面を操作対象から外す。盤面は結果表示でも同じ位置に残す。

## Shapes

ボタンは control、カードとダイアログは panel の角丸。区画は正方形。通常管は実線、予備管は長い破線とX・Y・Z、無効管は短い点線。破断は中央の切れ目と×、中継停止は区画上の×で表す。矢印は実際に供給する経路だけに付ける。

## Motion & Micro-interaction

選択直後に経路と残数見込みを更新する。点滅、カウントダウン、常に流れる線は使わない。動きに依存せず、OSの動きの抑制と強制色を尊重する。確定と次のターンは別の位置の別操作にする。

## Voice & Content Strategy

日本語で場所、状態、次にできる操作を具体的に伝える。「研究室に仮配分。全3室に供給予定。確定後0本」のように、現在と確定後を区別する。失敗時は「A停止中はZを通れません」と原因を示す。使用済みボンベはターンと部屋を添える。初見で解答は見せない。クリア後の主要ボタンには次の未クリア問題の番号を明記する。

## Components

- 盤面は非操作のSVG。部屋別に「配管供給」「ボンベ供給」「未供給」と経路または理由をHTMLでも記す。
- 操作領域は最小48×48 CSS px。標準ボタンでTab、Shift+Tab、Enter、Spaceに対応。選択はチェックと aria-pressed、現在ターンは aria-current。フォーカスは暗色の隙間を挟んで action の3px外周線を描く。
- 予約中は配分先と取消を表示。操作で予約が解除されたら role=status で一度だけ伝える。配管変更による解除は操作欄の故障・供給状況にも部屋名付きで表示する。
- 未供給の警告では「選び直す」に初期フォーカス。「このまま確定」は危険操作。Escで仮選択を保ち、確定ボタンへ戻す。

## Do's and Don'ts

- 問題03でL–Mの流れが逆転したら矢印と経路文を一緒に変える。区画は並べ替えない。
- 選択・故障・達成は色と記号と文で伝える。色だけ、ホバーだけ、ドラッグだけに依存しない。
- 各画面で同じ役割のトークンを再利用する。個別画面だけの余白スケールや未定義色を増やさない。

## Rescue missions

基本問題の案内は見出しと盤面の間に置き、操作を動詞で示す。救難作戦では同じ2列の左に予告と基地図、右に選択肢を置く。選択中の計画にはチェック、閲覧中の記録には左端の太線とターン見出しを添える。特別成功は★と文字を併記する。

## Guidance and recovery

練習の手順は番号と動詞で示す。復旧不能時は案内欄の左線と見出しを fault にして、理由と戻れるターンを併記する。巻き戻しを action で強調し、失敗の確定は補助操作にする。記録消去は同じ場所で再確認する。

## Crew evacuation

救出は左に4人の選択と残量、右に3回分の予報を置く。狭い幅では操作を先に積む。カードは2列で位置を固定し、名前・区画・災害を文字で示す。選択はチェックと spare、救出済みは操作不可と状態文で区別。装飾用ヘルメットは480px未満で省く。現在の予報には primary の左線とターン番号、消費を免れる区画には「消費なし」を添える。残量は現在から確定後への矢印、負数は「不足」と読む。実績は星と条件を併記する。

## Simulator and inspector

同じ故障の行でA案・B案の順序を固定し、○と×に理由を添える。観察中の行は左線とチェック、編集中の案は見出しと選択ボタンで区別する。600px未満では故障ボタンを行の上に移し、比較は横並びのまま保つ。操作欄が下に移る幅では比較と編集の間に移動ボタンを置く。インスペクターは任意に開く補足。コードは等幅の本文サイズで折り返し、型検査が通らない案では盤面を出さず、直すべき分岐の説明を示す。
