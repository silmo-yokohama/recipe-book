-- 仕様: docs/specs/data.md#単位
-- 単位ごとの分量の書き方を足す。画面はここを見て書き方を決め、コードに単位の名前を並べない。
-- - placement: 分量の前に書く（大さじ1 のように before）か、後ろに書く（300g のように after）か
-- - amount_style: 分量を分数で出す（1と1/2 のように fraction）か、小数で出す（2.5g のように decimal）か
-- 列を足すだけなので、今の画面は壊れない。理由は docs/decisions/0010-unit-notation-in-units-table.md にある。

alter table public.units
  add column placement text not null default 'after'
    check (placement in ('before', 'after')),
  add column amount_style text not null default 'fraction'
    check (amount_style in ('fraction', 'decimal'));

comment on column public.units.placement is
  '分量を単位の前に書くか後ろに書くか。before=大さじ1、after=300g';
comment on column public.units.amount_style is
  '分量の出し方。fraction=1と1/2 のように分数、decimal=2.5 のように小数';

update public.units set placement = 'before' where code in ('大さじ', '小さじ', 'カップ');
update public.units set amount_style = 'decimal' where code in ('g', 'kg', 'ml', 'L', 'cm');
