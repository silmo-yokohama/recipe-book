-- 仕様: docs/specs/data.md#閲覧数
-- 閲覧数を、料理の詳細を開くたびに 1 足す（同じ端末から 1 日 1 回に絞るのをやめる）。
-- - 画面が呼ぶ、レシピの ID だけを受け取る count_recipe_view(text) を足す
-- - 今の画面が呼ぶ count_recipe_view(text, uuid) も、端末の ID を見ずに 1 足すようにする。
--   この関数と recipe_view_log は、画面を直した PR がマージされたあと、別の PR で消す（workflow.md のデータベースの変更の 2）

create function public.count_recipe_view(p_recipe_id text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Tokyo')::date;
  result bigint;
begin
  if p_recipe_id is null then
    return null;
  end if;
  if not exists (select 1 from public.recipes r where r.id = p_recipe_id) then
    return null;
  end if;

  insert into public.recipe_view_counts as c (recipe_id, view_count, last_viewed_on)
  values (p_recipe_id, 1, today)
  on conflict (recipe_id) do update
    set view_count = c.view_count + 1, last_viewed_on = today
  returning c.view_count into result;

  return result;
end;
$$;
comment on function public.count_recipe_view(text) is
  '料理の詳細を開いたときに画面から呼ぶ。開くたびに閲覧数を 1 足し、今の閲覧数を返す';

revoke execute on function public.count_recipe_view(text) from public;
grant execute on function public.count_recipe_view(text) to anon, authenticated;

-- 今の画面のための古い形。端末の ID は見ずに、新しい形と同じく 1 足す
create or replace function public.count_recipe_view(p_recipe_id text, p_device_id uuid)
returns bigint
language sql
security definer
set search_path = ''
as $$
  select public.count_recipe_view(p_recipe_id);
$$;
comment on function public.count_recipe_view(text, uuid) is
  '古い画面のための形。端末の ID は見ずに count_recipe_view(text) を呼ぶ。次の PR で消す';
