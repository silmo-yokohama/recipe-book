-- 仕様: docs/specs/data.md#材料と手順の形
-- フェーズに大きな区切り（stage）を、手順に補足（tip）を持たせる。
-- - stage: 下ごしらえ、調理、盛り付け などの大きな区切り。フェーズは 1 つの作業のまとまり（ブライン液につける など）で、
--   同じ stage のフェーズは続けて並べる。画面は stage ごとに見出しを出し、その中にフェーズを並べる
-- - tip: 手順の文は作業だけを短く書き、理由やコツは tip に分けて、画面が吹き出しで出す。
--   null か、材料を差し込まない（{ } を含まない）空でない文
-- 形を確かめる関数を置き換えるだけで、列は変えない。今ある 3 品は、この形に書き直してから適用する。

create or replace function public.check_recipe_phases()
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
  previous_stage text;
  closed_stages text[] := '{}';
  -- 空白だけの文。読み出しの層（JavaScript の trim）が空白とみなす文字とそろえる（全角の空白、改行、タブも含む）
  blank constant text := '^[\t\n\x0b\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]*$';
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

    if jsonb_typeof(phase -> 'stage') is distinct from 'string' or (phase ->> 'stage') ~ blank then
      raise exception 'フェーズには大きな区切り stage（文字）が要ります: %', phase ->> 'name';
    end if;
    if previous_stage is not null and previous_stage <> phase ->> 'stage' then
      closed_stages := closed_stages || previous_stage;
    end if;
    if phase ->> 'stage' = any (closed_stages) then
      raise exception '大きな区切り「%」が離れて並んでいます。同じ区切りは続けて並べてください', phase ->> 'stage';
    end if;
    previous_stage := phase ->> 'stage';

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
        raise exception '手順は {text, tip, diagram} の形にしてください: %', step;
      end if;
      if step ? 'tip' and jsonb_typeof(step -> 'tip') <> 'null'
         and (jsonb_typeof(step -> 'tip') <> 'string' or (step ->> 'tip') ~ blank
              or step ->> 'tip' ~ '[{}]') then
        raise exception '手順の補足（tip）は null か、材料を差し込まない文にしてください: %', step;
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

comment on column public.recipes.phases is
  '材料と手順。フェーズの並び: [{stage, name, ingredients:[{no, name, amount, amountMax, unit, note}], steps:[{text, tip, diagram}]}]。'
  'stage は大きな区切り（下ごしらえ、調理 など）で、同じ stage は続けて並べる。'
  'フェーズは 1 つの作業のまとまり（ブライン液につける、下味を付ける など）。'
  '手順の text は作業だけを短く書き、{3} は名前と分量、{3:name} は名前だけを差し込む。'
  'tip は理由やコツなどの補足で、null か文。diagram は null か '
  '{kind: cut|heat|flow|free, content:{…}, caption}。中身の例: cut={name, food}, heat={level}, '
  'flow={segments:[{label, minutes}]}, free={svg}';
