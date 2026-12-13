# Supabase

レシピ帳のデータベースの定義を置く。仕様の正本は [docs/specs/data.md](../docs/specs/data.md)。

- [migrations/](migrations/): テーブル、決まり（RLS）、関数の定義。足すだけで、適用済みのファイルは書き換えない
- [er-diagram.md](er-diagram.md): テーブルのつながり。migration を足したら同じ PR で直す

データベースの形を変えるときの手順は [進め方の「データベースの変更」](../docs/development/workflow.md#データベースの変更) にある。
