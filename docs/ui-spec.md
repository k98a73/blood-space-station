# 操作と表示の共通仕様

[必須プロンプト](ui-design-prompt.md)に従い、Apple HIGのアクセシビリティを優先する。初版は端末のみ。ブラウザ版の実装前に各公式資料を再確認し、同じ仕様を全画面に適用する。

| 参照元 | 余白と配置 | 文字と画面幅への対応 | 採用する判断 |
|---|---|---|---|
| [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/accessibility) | 操作対象に十分な余白 | 拡大、読み上げ、色に頼らない識別 | 常に文字で状態を説明する |
| [Material 3](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes) | 画面幅のクラスに応じて構成を変更 | 文字の役割を保って再配置 | 狭い幅では縦に積む |
| [Fluent 2](https://fluent2.microsoft.design/layout) | 一貫した間隔と操作領域 | 密度を変えても階層を維持 | 操作と状態を分ける |
| [Carbon](https://carbondesignsystem.com/elements/2x-grid/overview/) | グリッドに沿った整列 | 本文と補助情報を区別し列を再配置 | 見出しの左端を揃える |
| [Atlassian](https://atlassian.design/foundations/spacing/) | 8px基準のトークン | 関連する文言を近づけて密度を調整 | 共通の余白だけを使う |
| [Ant Design](https://ant.design/components/grid/) | 24分割と列間隔 | 幅で列の比率と折り返しを変更 | 本文と補助領域の比率を固定する |

## 表示規則

- 端末は左揃えの1列。見出し前に空行1行、同じグループは連続行。端末の既定フォント、前景色と背景色、拡大設定を維持し、画面消去や固定カーソル移動は行わない。狭い幅では通常の折り返しを使う。
- 各コマンドは英数字1文字とEnter。大文字小文字は同じ扱い。入力先は常に1つで、操作候補の後に入力案内を出す。供給方法と未供給室は毎回文字で示す。ターン確定と次への移動は異なるキーにする。
- ブラウザ版の設計基準は余白を8pxの整数倍に統一。幅840px未満は1列、以上は盤面と操作欄を2対1、列間24px。本文1rem、見出し1.5rem、行高1.5以上。200%拡大時にも操作を隠さない。タップ領域48px以上、通常文字のコントラスト4.5対1以上、フォーカス枠を明示する。
