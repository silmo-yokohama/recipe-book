// 仕様: docs/specs/screens.md#人前と分量の出し方
import type { Ingredient, Spoon, SpoonScale, Unit } from "./recipe";

/** 保存している分量の人数 */
export const BASE_SERVINGS = 2;

/** 人前の切り替えで選べる人数 */
export const SERVING_OPTIONS = [1, 2, 3, 4] as const;

/** 分数で出す端数。分子と分母 */
const FRACTIONS = [
  [1, 4],
  [1, 3],
  [1, 2],
  [2, 3],
  [3, 4],
] as const;

/** 端数がこの差までなら、その分数とみなす */
const FRACTION_TOLERANCE = 0.05;

/** 小数で出す単位で、これより小さければ小数第 1 位まで出す */
const DECIMAL_PRECISION_LIMIT = 10;

/** 2 人分の分量を、選んだ人数の分量に直す */
export function scaleAmount(amount: number, servings: number): number {
  return (amount * servings) / BASE_SERVINGS;
}

/** 小数第 1 位で丸めたときに出す一番小さい分量。0 と出すと「入れなくてよい」と読めるため */
const MIN_SHOWN_AMOUNT = 0.1;

/** 小数第 1 位に丸める。分量や分数は 0 より大きいので、丸めて 0 になるときは 0.1 にする */
export function roundToTenth(value: number): number {
  return Math.max(Math.round(value * 10) / 10, MIN_SHOWN_AMOUNT);
}

function formatDecimal(value: number): string {
  return String(value < DECIMAL_PRECISION_LIMIT ? roundToTenth(value) : Math.round(value));
}

function formatFraction(value: number): string {
  const whole = Math.floor(value);
  const rest = value - whole;
  if (rest <= FRACTION_TOLERANCE && whole > 0) return String(whole);
  if (rest >= 1 - FRACTION_TOLERANCE) return String(whole + 1);

  const nearest = FRACTIONS.map(([numerator, denominator]) => ({
    text: `${numerator}/${denominator}`,
    distance: Math.abs(rest - numerator / denominator),
  }))
    .filter(({ distance }) => distance <= FRACTION_TOLERANCE)
    .sort((a, b) => a.distance - b.distance)[0];

  if (!nearest) return String(roundToTenth(value));
  return whole === 0 ? nearest.text : `${whole}と${nearest.text}`;
}

/** 分量の数字を、単位の決まりに合わせた文字にする（単位は付けない） */
export function formatNumber(value: number, style: Unit["amountStyle"]): string {
  return style === "decimal" ? formatDecimal(value) : formatFraction(value);
}

/** さじの分量は小さじの 1/4 刻みで出す。これより細かくは量れないため */
const SPOON_STEPS_PER_TEASPOON = 4;

/** 単位とその分量の数字。「大さじ1と小さじ1」は 2 つになる */
type AmountPart = { code: string; placement: Unit["placement"]; number: string };

function partText({ code, placement, number }: AmountPart): string {
  return placement === "before" ? `${code}${number}` : `${number}${code}`;
}

/**
 * さじの分量を小さじの 1/4 刻みに丸め、大さじと小さじに分ける。
 * 大さじの半分の倍数なら大さじだけ、大さじより少なければ小さじだけ、
 * それ以外は大さじの整数と残りの小さじ。例: 小さじ4.5 は 大さじ1と1/2、小さじ4 は 大さじ1と小さじ1
 */
function spoonParts(value: number, { teaspoons, large, small }: SpoonScale): AmountPart[] {
  const steps = Math.max(
    Math.round(((value * teaspoons) / small.teaspoons) * SPOON_STEPS_PER_TEASPOON),
    1,
  );
  const largeSteps = (large.teaspoons / small.teaspoons) * SPOON_STEPS_PER_TEASPOON;
  const part = (spoon: Spoon, count: number): AmountPart => ({
    code: spoon.code,
    placement: spoon.placement,
    number: formatFraction(count),
  });

  if (steps % (largeSteps / 2) === 0) return [part(large, steps / largeSteps)];
  if (steps < largeSteps) return [part(small, steps / SPOON_STEPS_PER_TEASPOON)];
  return [
    part(large, Math.floor(steps / largeSteps)),
    part(small, (steps % largeSteps) / SPOON_STEPS_PER_TEASPOON),
  ];
}

function amountParts(value: number, unit: Unit): AmountPart[] {
  if (unit.spoon) return spoonParts(value, unit.spoon);
  return [
    { code: unit.code, placement: unit.placement, number: formatNumber(value, unit.amountStyle) },
  ];
}

/** 材料の分量を、選んだ人数で単位付きの文字にする。例: 大さじ1と小さじ1、300g、1〜2個、少々 */
export function formatAmount(ingredient: Ingredient, servings: number): string {
  const { amount, amountMax, unit } = ingredient;
  if (!unit.scalable || amount === null) return unit.code;

  const parts = (value: number) => amountParts(scaleAmount(value, servings), unit);
  const min = parts(amount);
  if (amountMax === null) return min.map(partText).join("と");

  const max = parts(amountMax);
  const [onlyMin] = min;
  const [onlyMax] = max;
  // どちらも 1 つの単位で同じ単位なら、単位を 1 回だけ書く。例: 大さじ1〜2、1〜2個
  if (min.length === 1 && max.length === 1 && onlyMin.code === onlyMax.code) {
    return partText({ ...onlyMin, number: `${onlyMin.number}〜${onlyMax.number}` });
  }
  return `${min.map(partText).join("と")}〜${max.map(partText).join("と")}`;
}
