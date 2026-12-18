-- 仕様: docs/specs/data.md#動画を読む
-- YouTube の動画を読む Edge Function（recipe-video）を呼ぶ仕組みを足す。写真の仕組み（20261217000000_recipe_photos.sql）と同じ形にする。
-- - Edge Function を呼ぶ合い言葉を Vault に作る。値はデータベースの中で作り、リポジトリにも会話にも出さない。写真の合い言葉とは分ける
-- - Edge Function が合い言葉を確かめる関数（service_role だけが呼べる）
-- - データベースから Edge Function を呼ぶ関数（private スキーマ。API には出さない）

select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'recipe_video_token',
  '動画を読む Edge Function（recipe-video）を呼ぶための合い言葉'
);

create function public.verify_recipe_video_token(p_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_token is not null and exists (
    select 1
    from vault.decrypted_secrets s
    where s.name = 'recipe_video_token' and s.decrypted_secret = p_token
  );
$$;
comment on function public.verify_recipe_video_token(text) is
  '動画を読む Edge Function が、呼び出しの合い言葉を確かめる。service_role だけが呼べる';

revoke execute on function public.verify_recipe_video_token(text) from public, anon, authenticated;
grant execute on function public.verify_recipe_video_token(text) to service_role;

create function private.call_recipe_video(p_url text)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  token text;
begin
  select s.decrypted_secret into token
  from vault.decrypted_secrets s
  where s.name = 'recipe_video_token';
  if token is null then
    raise exception '合い言葉 recipe_video_token が Vault にない';
  end if;

  -- 返事は net._http_response に、返した番号で入る。Gemini が動画を見終えるまで待つので、待つ時間を長くとる
  return net.http_post(
    url := 'https://qvleoaszrtkjofslfkwg.supabase.co/functions/v1/recipe-video',
    body := jsonb_build_object('url', p_url),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-recipe-video-token', token
    ),
    timeout_milliseconds := 150000
  );
end;
$$;
comment on function private.call_recipe_video(text) is
  '動画を読む Edge Function を合い言葉付きで呼び、pg_net の受付番号を返す。Claude Duet の会話から使う';

revoke execute on function private.call_recipe_video(text) from public, anon, authenticated;
