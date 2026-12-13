-- 仕様: docs/specs/data.md#閲覧数
-- 閲覧数の前の数え方（同じ端末から 1 日 1 回）で使っていたものを消す。
-- 画面はもう count_recipe_view(text) だけを呼ぶ（20261214010000_count_every_view.sql、決定 0014）。
-- - 端末の ID を受け取る古い形 count_recipe_view(text, uuid)
-- - 端末と日付ごとの記録 recipe_view_log

drop function public.count_recipe_view(text, uuid);
drop table public.recipe_view_log;
