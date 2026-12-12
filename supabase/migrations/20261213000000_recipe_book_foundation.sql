-- レシピ帳の土台（テーブル、読むだけの決まり、閲覧数の関数）
--
-- 決まり
-- - 画面（ブラウザとビルド）は公開用の鍵（anon）で読むだけ。
-- - 書き込みは Claude Duet が Supabase のコネクタで行う。コネクタは RLS を通らない役割で動く。
-- - 例外は閲覧数だけ。テーブルには書かせず、count_recipe_view 関数からだけ 1 足せる。
--   同じ端末からは 1 日（日本時間）1 回まで。
-- - 原文（recipe_sources）と上書き前の版（recipe_revisions）は AI が読む材料なので、公開しない。

-- ---------------------------------------------------------------------------
-- 種類
-- ---------------------------------------------------------------------------

create type public.recipe_category as enum ('main', 'side', 'soup', 'staple', 'snack', 'sweets');
comment on type public.recipe_category is
  'カテゴリー（料理に 1 つ）: main=主菜, side=副菜, soup=汁物, staple=主食（ご飯・麺・パン）, snack=おつまみ, sweets=おやつ';

create type public.recipe_origin as enum ('import', 'original');
comment on type public.recipe_origin is 'import=動画やサイトから取り込んで練った, original=ゼロから会話で組み立てた';

create type public.tag_kind as enum ('cuisine', 'method', 'taste', 'scene', 'mood');
comment on type public.tag_kind is 'タグの種類: cuisine=系統, method=作り方, taste=味, scene=場面, mood=気分';

-- ---------------------------------------------------------------------------
-- 単位
-- ---------------------------------------------------------------------------

create table public.units (
  code text primary key check (btrim(code) <> ''),
  scalable boolean not null default true,
  sort_order integer not null default 0
);
comment on table public.units is '単位の一覧。材料の unit はここにあるものだけを使う';
comment on column public.units.code is '画面にそのまま出す表記';
comment on column public.units.scalable is 'false の単位（少々、適量など）は分量を持たず、人前の掛け算をしない';

insert into public.units (code, scalable, sort_order) values
  ('g', true, 10), ('kg', true, 11), ('ml', true, 20), ('L', true, 21),
  ('大さじ', true, 30), ('小さじ', true, 31), ('カップ', true, 32), ('合', true, 33),
  ('個', true, 40), ('本', true, 41), ('枚', true, 42), ('片', true, 43), ('かけ', true, 44),
  ('束', true, 45), ('袋', true, 46), ('パック', true, 47), ('缶', true, 48), ('丁', true, 49),
  ('切れ', true, 50), ('株', true, 51), ('房', true, 52), ('玉', true, 53), ('尾', true, 54),
  ('cm', true, 55),
  ('少々', false, 90), ('適量', false, 91), ('ひとつまみ', false, 92), ('お好みで', false, 93);

-- ---------------------------------------------------------------------------
-- レシピ本体
-- ---------------------------------------------------------------------------

-- ID は「登録日（日本時間）-英小文字と数字 4 文字」。例: 20261213-k7m2
create function public.new_recipe_id()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  chars constant text := 'abcdefghijkmnpqrstuvwxyz23456789';
  suffix text := '';
begin
  for i in 1..4 loop
    suffix := suffix || substr(chars, 1 + floor(random() * length(chars))::int, 1);
  end loop;
  return to_char(now() at time zone 'Asia/Tokyo', 'YYYYMMDD') || '-' || suffix;
end;
$$;

create table public.recipes (
  id text primary key default public.new_recipe_id()
    check (id ~ '^[0-9]{8}-[a-z0-9]{4}$'),
  title text not null check (btrim(title) <> ''),
  summary text,
  category public.recipe_category not null,
  origin public.recipe_origin not null,
  source_url text,
  phases jsonb not null,
  changes_from_source jsonb not null default '[]'::jsonb
    check (jsonb_typeof(changes_from_source) = 'array'),
  ai_notes jsonb not null default '[]'::jsonb
    check (jsonb_typeof(ai_notes) = 'array'),
  taste text,
  main_foods text[] not null default '{}',
  nutrition jsonb check (nutrition is null or jsonb_typeof(nutrition) = 'object'),
  photo_path text,
  is_favorite boolean not null default false,
  schema_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.recipes is 'レシピ本体。2 人分で保存する';
comment on column public.recipes.source_url is '出典の URL。追跡用の文字は取り除いて入れる';
comment on column public.recipes.phases is
  '材料と手順。フェーズの並び: [{name, ingredients:[{no, name, amount, amountMax, unit, note}], steps:[{text, diagram}]}]。'
  '手順の {3} は名前と分量、{3:name} は名前だけを差し込む。diagram は null か '
  '{kind: cut|heat|flow|free, content:{…}, caption}。中身の例: cut={name, food}, heat={level}, '
  'flow={segments:[{label, minutes}]}, free={svg}';
comment on column public.recipes.changes_from_source is '元から変えた点と理由: [{what, why}]';
comment on column public.recipes.ai_notes is 'AI の補足（元にない時間や火加減の目安、コツ）: [text]';
comment on column public.recipes.taste is '味の総評';
comment on column public.recipes.main_foods is '主な食材。検索と食材の候補に使う';
comment on column public.recipes.nutrition is
  '栄養の概算（AI による）: {perServing:{energyKcal, proteinG, …}, summary}。'
  '「しっかり摂りたい・ちょうどよく・控えめにしたい」の分け方と基準値は画面側（nutrition-reference.ts）が持つ';
comment on column public.recipes.photo_path is 'Storage の写真の場所。なければ null';
comment on column public.recipes.updated_at is '中身を変えたときだけ進む。お気に入りの切り替えでは進まない';

create index recipes_created_at_idx on public.recipes (created_at desc);
create index recipes_updated_at_idx on public.recipes (updated_at desc);

-- 材料と手順の形を確かめる（AI の書き間違いを保存の前に止める）
create function public.check_recipe_phases()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  phase jsonb;
  ing jsonb;
  step jsonb;
  diagram jsonb;
  unit_scalable boolean;
  seen_nos integer[] := '{}';
  ing_no integer;
begin
  if jsonb_typeof(new.phases) <> 'array' or jsonb_array_length(new.phases) = 0 then
    raise exception 'phases は 1 つ以上のフェーズの並びにしてください';
  end if;

  for phase in select * from jsonb_array_elements(new.phases) loop
    if jsonb_typeof(phase) <> 'object'
       or jsonb_typeof(phase -> 'name') <> 'string'
       or jsonb_typeof(phase -> 'ingredients') <> 'array'
       or jsonb_typeof(phase -> 'steps') <> 'array' then
      raise exception 'フェーズには name（文字）、ingredients（並び）、steps（並び）が要ります: %', phase;
    end if;

    for ing in select * from jsonb_array_elements(phase -> 'ingredients') loop
      if jsonb_typeof(ing -> 'no') <> 'number' or jsonb_typeof(ing -> 'name') <> 'string'
         or jsonb_typeof(ing -> 'unit') <> 'string' then
        raise exception '材料には no（数）、name（文字）、unit（文字）が要ります: %', ing;
      end if;

      ing_no := (ing ->> 'no')::integer;
      if ing_no = any (seen_nos) then
        raise exception '材料の番号 % が重複しています', ing_no;
      end if;
      seen_nos := seen_nos || ing_no;

      select u.scalable into unit_scalable from public.units u where u.code = ing ->> 'unit';
      if not found then
        raise exception '単位「%」は units にありません', ing ->> 'unit';
      end if;

      if unit_scalable then
        if jsonb_typeof(ing -> 'amount') is distinct from 'number' then
          raise exception '「%」は分量（amount）が要ります', ing ->> 'name';
        end if;
        if jsonb_typeof(ing -> 'amountMax') = 'number'
           and (ing ->> 'amountMax')::numeric < (ing ->> 'amount')::numeric then
          raise exception '「%」の amountMax が amount より小さくなっています', ing ->> 'name';
        end if;
      elsif jsonb_typeof(ing -> 'amount') = 'number' then
        raise exception '「%」の単位「%」は分量を持てません', ing ->> 'name', ing ->> 'unit';
      end if;
    end loop;

    for step in select * from jsonb_array_elements(phase -> 'steps') loop
      if jsonb_typeof(step) <> 'object' or jsonb_typeof(step -> 'text') <> 'string' then
        raise exception '手順は {text, diagram} の形にしてください: %', step;
      end if;
      diagram := step -> 'diagram';
      if diagram is not null and jsonb_typeof(diagram) <> 'null' then
        if jsonb_typeof(diagram) <> 'object'
           or coalesce(diagram ->> 'kind', '') not in ('cut', 'heat', 'flow', 'free')
           or jsonb_typeof(diagram -> 'content') <> 'object'
           or jsonb_typeof(diagram -> 'caption') <> 'string' then
          raise exception '図解は {kind: cut|heat|flow|free, content, caption} の形にしてください: %', diagram;
        end if;
      end if;
    end loop;
  end loop;

  return new;
end;
$$;

create trigger recipes_check_phases
  before insert or update of phases on public.recipes
  for each row execute function public.check_recipe_phases();

-- ---------------------------------------------------------------------------
-- 原文（公開しない）
-- ---------------------------------------------------------------------------

create table public.recipe_sources (
  recipe_id text primary key references public.recipes (id) on delete cascade,
  texts jsonb not null default '[]'::jsonb check (jsonb_typeof(texts) = 'array'),
  memo text
);
comment on table public.recipe_sources is
  '元の文章。画面には出さず、AI が練り直すときに読む。texts: [{from: caption|description|comment|audio|page|pasted, by?, text}]';

-- ---------------------------------------------------------------------------
-- 上書き前の版（公開しない）と変更履歴
-- ---------------------------------------------------------------------------

create table public.recipe_revisions (
  id bigint generated always as identity primary key,
  recipe_id text not null references public.recipes (id) on delete cascade,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);
comment on table public.recipe_revisions is 'レシピを上書きする前の版。中身を変えたときに自動で残る';
create index recipe_revisions_recipe_idx on public.recipe_revisions (recipe_id, created_at desc);

create table public.recipe_changes (
  id bigint generated always as identity primary key,
  recipe_id text not null references public.recipes (id) on delete cascade,
  changed_on date not null default ((now() at time zone 'Asia/Tokyo')::date),
  feedback text,
  adjustments text,
  revision_id bigint references public.recipe_revisions (id) on delete set null,
  created_at timestamptz not null default now(),
  check (feedback is not null or adjustments is not null)
);
comment on table public.recipe_changes is '変更履歴。作った感想と、どこをどう調整したか。感想だけの行もある';
comment on column public.recipe_changes.revision_id is '調整したとき、対応する前の版';
create index recipe_changes_recipe_idx on public.recipe_changes (recipe_id, changed_on desc);

-- 中身を変えたら、前の版を残して updated_at を進める。お気に入りの切り替えだけなら何もしない
create function public.recipes_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (to_jsonb(new) - 'is_favorite' - 'updated_at') is distinct from
     (to_jsonb(old) - 'is_favorite' - 'updated_at') then
    insert into public.recipe_revisions (recipe_id, snapshot) values (old.id, to_jsonb(old));
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;

create trigger recipes_before_update
  before update on public.recipes
  for each row execute function public.recipes_before_update();

-- ---------------------------------------------------------------------------
-- 合わせやすい料理
-- ---------------------------------------------------------------------------

create table public.recipe_pairs (
  recipe_a text not null references public.recipes (id) on delete cascade,
  recipe_b text not null references public.recipes (id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  primary key (recipe_a, recipe_b),
  check (recipe_a < recipe_b)
);
comment on table public.recipe_pairs is '合わせやすい料理の組。ID の小さいほうを recipe_a に入れる。どちらの詳細からも相手が見える';
create index recipe_pairs_b_idx on public.recipe_pairs (recipe_b);

-- ---------------------------------------------------------------------------
-- タグ
-- ---------------------------------------------------------------------------

create table public.tags (
  id bigint generated always as identity primary key,
  kind public.tag_kind not null,
  name text not null unique check (btrim(name) <> ''),
  description text,
  sort_order integer not null default 0
);
comment on table public.tags is 'タグの種類と名前。新しいタグは登録のときに足す';

insert into public.tags (kind, name, sort_order, description) values
  ('cuisine', '和', 10, null), ('cuisine', '洋', 11, null), ('cuisine', '中華', 12, null),
  ('cuisine', '韓国', 13, null), ('cuisine', 'エスニック', 14, null),
  ('method', '炒める', 20, null), ('method', '煮る', 21, null), ('method', '焼く', 22, null),
  ('method', '揚げる', 23, null), ('method', '蒸す', 24, null), ('method', '和える', 25, null),
  ('method', 'レンジ', 26, null),
  ('taste', '甘辛', 30, null), ('taste', 'さっぱり', 31, null), ('taste', 'こってり', 32, null),
  ('taste', '辛い', 33, null),
  ('scene', '時短', 40, null), ('scene', '作り置き', 41, null), ('scene', 'お弁当', 42, null),
  ('scene', 'おもてなし', 43, null),
  ('mood', 'がっつり', 50, null), ('mood', '軽め', 51, null), ('mood', '疲れた日', 52, null),
  ('mood', '酒カス', 53, '二日酔いの朝でも作れる手抜き料理');

create table public.recipe_tags (
  recipe_id text not null references public.recipes (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (recipe_id, tag_id)
);
create index recipe_tags_tag_idx on public.recipe_tags (tag_id);

-- ---------------------------------------------------------------------------
-- 閲覧数
-- ---------------------------------------------------------------------------

create table public.recipe_view_counts (
  recipe_id text primary key references public.recipes (id) on delete cascade,
  view_count bigint not null default 0,
  last_viewed_on date
);
comment on table public.recipe_view_counts is 'レシピごとの閲覧数（全端末の合計）。count_recipe_view からだけ増える';
create index recipe_view_counts_count_idx on public.recipe_view_counts (view_count desc);

-- 同じ端末から 1 日 1 回に絞るための記録。端末の ID は画面が作るでたらめな値で、前日より古い分は消す
create table public.recipe_view_log (
  recipe_id text not null references public.recipes (id) on delete cascade,
  device_id uuid not null,
  viewed_on date not null,
  primary key (recipe_id, device_id, viewed_on)
);
comment on table public.recipe_view_log is '閲覧数の重複を防ぐ記録（公開しない）';

create function public.count_recipe_view(p_recipe_id text, p_device_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Tokyo')::date;
  result bigint;
begin
  if p_recipe_id is null or p_device_id is null then
    return null;
  end if;
  if not exists (select 1 from public.recipes r where r.id = p_recipe_id) then
    return null;
  end if;

  delete from public.recipe_view_log where viewed_on < today - 1;

  insert into public.recipe_view_log (recipe_id, device_id, viewed_on)
  values (p_recipe_id, p_device_id, today)
  on conflict do nothing;

  if found then
    insert into public.recipe_view_counts as c (recipe_id, view_count, last_viewed_on)
    values (p_recipe_id, 1, today)
    on conflict (recipe_id) do update
      set view_count = c.view_count + 1, last_viewed_on = today
    returning c.view_count into result;
  else
    select c.view_count into result from public.recipe_view_counts c where c.recipe_id = p_recipe_id;
  end if;

  return result;
end;
$$;
comment on function public.count_recipe_view(text, uuid) is
  '料理の詳細を開いたときに画面から呼ぶ。閲覧数を 1 足す（同じ端末は日本時間で 1 日 1 回まで）。今の閲覧数を返す';

-- ---------------------------------------------------------------------------
-- 決まり（RLS と権限）
-- ---------------------------------------------------------------------------

-- すべてのテーブルで RLS を有効にする。書き込みの決まりは 1 つも作らない（画面からは書けない）
alter table public.units enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_sources enable row level security;
alter table public.recipe_revisions enable row level security;
alter table public.recipe_changes enable row level security;
alter table public.recipe_pairs enable row level security;
alter table public.tags enable row level security;
alter table public.recipe_tags enable row level security;
alter table public.recipe_view_counts enable row level security;
alter table public.recipe_view_log enable row level security;

-- 念のため、画面の役割からは書き込みの権限そのものを外す
revoke insert, update, delete, truncate, references, trigger on
  public.units, public.recipes, public.recipe_sources, public.recipe_revisions, public.recipe_changes,
  public.recipe_pairs, public.tags, public.recipe_tags, public.recipe_view_counts, public.recipe_view_log
  from anon, authenticated;

-- 公開しないテーブルは、読む権限も外す
revoke select on public.recipe_sources, public.recipe_revisions, public.recipe_view_log
  from anon, authenticated;

-- 読むだけの決まり（誰でも読める）
grant select on
  public.units, public.recipes, public.recipe_changes, public.recipe_pairs,
  public.tags, public.recipe_tags, public.recipe_view_counts
  to anon, authenticated;

create policy "誰でも読める" on public.units for select to anon, authenticated using (true);
create policy "誰でも読める" on public.recipes for select to anon, authenticated using (true);
create policy "誰でも読める" on public.recipe_changes for select to anon, authenticated using (true);
create policy "誰でも読める" on public.recipe_pairs for select to anon, authenticated using (true);
create policy "誰でも読める" on public.tags for select to anon, authenticated using (true);
create policy "誰でも読める" on public.recipe_tags for select to anon, authenticated using (true);
create policy "誰でも読める" on public.recipe_view_counts for select to anon, authenticated using (true);

-- 関数: 画面から呼べるのは count_recipe_view だけ
revoke execute on function public.new_recipe_id() from public, anon, authenticated;
revoke execute on function public.check_recipe_phases() from public, anon, authenticated;
revoke execute on function public.recipes_before_update() from public, anon, authenticated;
revoke execute on function public.count_recipe_view(text, uuid) from public;
grant execute on function public.count_recipe_view(text, uuid) to anon, authenticated;
