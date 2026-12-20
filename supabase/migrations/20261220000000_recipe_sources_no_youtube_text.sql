-- 仕様: docs/specs/data.md#動画を読む
-- recipe_sources の表の説明から、YouTube の概要欄にしか使わない from: description を外す。
-- YouTube Data API から取った概要欄とコメントの文は、規約で 30 日を超えて取っておけないので残さない（決定記録 0040）。
-- comment は Instagram の投稿者のコメントにも使うので残す。表の形は変えない。

comment on table public.recipe_sources is
  '元の文章。画面には出さず、AI が練り直すときに読む。texts: [{from: caption|comment|audio|page|pasted, by?, text}]。YouTube Data API から取った概要欄とコメントの文は入れない';
