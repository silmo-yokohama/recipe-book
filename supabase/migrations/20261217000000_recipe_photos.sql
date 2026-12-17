-- 仕様: docs/specs/data.md#写真
-- 料理の写真を置く場所と、写真を描く Edge Function（recipe-photo）を呼ぶ仕組みを足す。
-- - 公開の Storage バケット recipe-photos。URL を知っていれば誰でも見られる。一覧と書き込みの決まりは作らない
-- - recipes.photo_path は、そのレシピの ID のフォルダーの中の画像だけを指せるようにする
-- - 写真を付け替えるだけなら、お気に入りと同じく前の版を残さず、updated_at も進めない（一覧に「更新」と出さない）
-- - Edge Function を呼ぶ合い言葉を Vault に作る。値はデータベースの中で作り、リポジトリにも会話にも出さない
-- - Edge Function が合い言葉を確かめる関数（service_role だけが呼べる）
-- - データベースから Edge Function を呼ぶ関数（private スキーマ。API には出さない）

create extension if not exists pg_net with schema extensions;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-photos', 'recipe-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

alter table public.recipes
  add constraint recipes_photo_path_in_own_folder check (
    photo_path is null
    or (
      photo_path like id || '/%'
      and photo_path ~ '^[0-9]{8}-[0-9a-z]{4}/[0-9A-Za-z_-]+\.(jpg|png|webp)$'
    )
  );

create or replace function public.recipes_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (to_jsonb(new) - 'is_favorite' - 'photo_path' - 'updated_at') is distinct from
     (to_jsonb(old) - 'is_favorite' - 'photo_path' - 'updated_at') then
    insert into public.recipe_revisions (recipe_id, snapshot) values (old.id, to_jsonb(old));
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;

select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'recipe_photo_token',
  '写真を描く Edge Function（recipe-photo）を呼ぶための合い言葉'
);

create function public.verify_recipe_photo_token(p_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_token is not null and exists (
    select 1
    from vault.decrypted_secrets s
    where s.name = 'recipe_photo_token' and s.decrypted_secret = p_token
  );
$$;
comment on function public.verify_recipe_photo_token(text) is
  '写真を描く Edge Function が、呼び出しの合い言葉を確かめる。service_role だけが呼べる';

revoke execute on function public.verify_recipe_photo_token(text) from public, anon, authenticated;
grant execute on function public.verify_recipe_photo_token(text) to service_role;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.call_recipe_photo(p_body jsonb)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  token text;
begin
  select s.decrypted_secret into token
  from vault.decrypted_secrets s
  where s.name = 'recipe_photo_token';
  if token is null then
    raise exception '合い言葉 recipe_photo_token が Vault にない';
  end if;

  -- 返事は net._http_response に、返した番号で入る。絵を 2 枚描くので待つ時間を長くとる
  return net.http_post(
    url := 'https://qvleoaszrtkjofslfkwg.supabase.co/functions/v1/recipe-photo',
    body := p_body,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-recipe-photo-token', token
    ),
    timeout_milliseconds := 150000
  );
end;
$$;
comment on function private.call_recipe_photo(jsonb) is
  '写真を描く Edge Function を合い言葉付きで呼び、pg_net の受付番号を返す。Claude Duet の会話から使う';

revoke execute on function private.call_recipe_photo(jsonb) from public, anon, authenticated;
