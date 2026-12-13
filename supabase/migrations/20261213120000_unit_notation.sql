-- 仕様: docs/specs/data.md#単位
-- 単位ごとの分量の書き方を足す。画面はここを見て書き方を決め、コードに単位の名前を並べない。
-- - placement: 分量の前に書く（大さじ1 のように before）か、後ろに書く（300g のように after）か
-- - amount_style: 分量を分数で出す（1と1/2 のように fraction）か、小数で出す（2.5g のように decimal）か
-- - teaspoons: 大さじと小さじだけに入れる、小さじ何杯分か（大さじ 3、小さじ 1）。画面は大さじと小さじを
--   小さじで計算して、大さじと小さじに分けて出す
-- 列を足すだけなので、今の画面は壊れない。理由は docs/decisions/0010-unit-notation-in-units-table.md にある。

alter table public.units
  add column placement text not null default 'after'
    check (placement in ('before', 'after')),
  add column amount_style text not null default 'fraction'
    check (amount_style in ('fraction', 'decimal')),
  add column teaspoons numeric
    check (teaspoons > 0);

comment on column public.units.placement is
  '分量を単位の前に書くか後ろに書くか。before=大さじ1、after=300g';
comment on column public.units.amount_style is
  '分量の出し方。fraction=1と1/2 のように分数、decimal=2.5 のように小数';
comment on column public.units.teaspoons is
  '大さじと小さじだけに入れる、小さじ何杯分か。大さじ=3、小さじ=1。ほかの単位は null';

update public.units set placement = 'before' where code in ('大さじ', '小さじ', 'カップ');
update public.units set amount_style = 'decimal' where code in ('g', 'kg', 'ml', 'L', 'cm');
update public.units set teaspoons = 3 where code = '大さじ';
update public.units set teaspoons = 1 where code = '小さじ';
