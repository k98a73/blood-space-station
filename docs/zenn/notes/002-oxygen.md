# 02　予備ボンベを二度使えるか

> 旧版の記録（0e4d033以前）。技術評価・コード・診断は同名の別言語に基づきます。現行版は [anomalyco/blood の検証記録](../notes/014-anomalyco.md) を参照してください。

[実験コード](../../../examples/oxygen.blood)で、通常時は保管、供給断なら使用という二つの分岐を確認した。

## 再現環境

Linux x86-64、LLVM 19.1.7、GCC、[Bloodの検証リビジョン](https://github.com/jkindrix/blood/tree/3ceccbd2d0a57d43bf6d45a197fdc90d553eddf2)の同梱seedとランタイム。リポジトリ直下で、外部のBloodクローンを指定する。llc-19 と gcc をPATHに置く。

```sh
export BLOOD_DIR="$(cd ../blood && pwd)"
export BLOOD_RUST_RUNTIME="$BLOOD_DIR/bootstrap/libblood_runtime_blood.a"
export LLC=llc-19 CLANG=gcc
"$BLOOD_DIR/bootstrap/seed" run examples/oxygen.blood
mkdir -p build
sed 's/deploy(tank) }/deploy(tank) + deploy(tank) }/' examples/oxygen.blood > build/double.blood
"$BLOOD_DIR/bootstrap/seed" check build/double.blood
```

## 実測

正常版は順に 1 と 0 を出力し終了コード0。供給状態は Circuit ハンドラから取得し、その後で線形値を作った。同じ分岐に2回目の消費を足すと、型検査が E0802（linear value used more than once）で失敗した。片方を取り除けば再び通る。

線形型が追跡したのは一つの束縛の使用回数。別々に同じIDを発行するバグや、配管の到達判定は検出しない。次は「使用数＋残数＝初期数」と孤立区画の集合を別々にテストする。[既知の制約](https://github.com/jkindrix/blood/blob/3ceccbd2d0a57d43bf6d45a197fdc90d553eddf2/docs/KNOWN_LIMITATIONS.md)も記事公開時に再確認する。

## 自動テストへの移行

毎回手でコードを書き換えると失敗例を再現しにくい。そこで [scripts/install-blood](../../../scripts/install-blood) で検証済みリビジョンのバイナリ2点を取得し、SHA-256を照合する。[scripts/test](../../../scripts/test) は実行結果を行単位で比較し、作業用コピーに二重使用を挿入して検査する。実測では正常版が 1、0 を出力し、変更版は E0802 で失敗した。単にコンパイラが異常終了しただけでは合格しない。関数名や分岐を変えるときは置換箇所も確認する。
