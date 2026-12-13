# Supabase

レシピ帳のデータの置き場所。設計の正本は設計書（Claude Doc「レシピ管理ウェブアプリ 作り直しの設計案」）。

## 決まり

- 画面は公開用の鍵（anon）で読むだけ。全テーブルで RLS を有効にし、書き込みの決まりは作らない
- 書き込みは Claude Duet が Supabase のコネクタで行う
- 例外は閲覧数だけ。`count_recipe_view(p_recipe_id, p_device_id)` を画面から呼ぶと 1 足す。同じ端末は日本時間で 1 日 1 回まで。端末の ID は画面が `crypto.randomUUID()` で作り、端末に覚えておく
- 原文（`recipe_sources`）と上書き前の版（`recipe_revisions`）は公開しない

## テーブル

つながりは [ER図](er-diagram.md) にある。

| テーブル | 中身 | 画面から |
|---|---|---|
| `recipes` | レシピ本体（2 人分）。材料と手順は `phases`（JSON） | 読める |
| `recipe_sources` | 元の文章。AI が練り直すときに読む | 読めない |
| `recipe_revisions` | 上書きする前の版。中身を変えると自動で残る | 読めない |
| `recipe_changes` | 変更履歴（作った感想、どこをどう調整したか） | 読める |
| `recipe_pairs` | 合わせやすい料理の組 | 読める |
| `tags`、`recipe_tags` | タグとその付け先 | 読める |
| `units` | 単位の一覧 | 読める |
| `recipe_view_counts` | 閲覧数（全端末の合計） | 読める |
| `recipe_view_log` | 1 日 1 回に絞るための記録 | 読めない |

## 書き込むときの約束

- ID は `20261213-k7m2` の形。省けば自動で付く
- 材料の単位は `units` にあるものだけ。少々、適量、ひとつまみ、お好みで は分量を持たない（`amount` を入れない）
- 手順は `{ "text": "…", "diagram": null }` の形。図解は `{ "kind": "cut|heat|flow|free", "content": {…}, "caption": "…" }`
- 形が違うと、保存の前にデータベースが止めてエラーの理由を返す
- 中身を変えると前の版が `recipe_revisions` に自動で残り、`updated_at` が進む。お気に入りの切り替えでは進まない

## 止まらないための工夫

無料プランは、1 週間ほどデータベースへのアクセスが少ないと止まる。料理の詳細を開くたびに閲覧数の関数が呼ばれるので、使っていれば止まりにくい。加えて `.github/workflows/supabase-keepalive.yml` が毎日 1 回レシピを 1 件読む。
