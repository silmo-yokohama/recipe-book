// 仕様: docs/specs/screens.md#人前と分量の出し方
import type { Ingredient, Unit } from "./recipe";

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

/** 小数第 1 位に丸める。分量は 0 より大きいので、丸めて 0 になるときは 0.1 にする */
function roundToTenth(value: number): number {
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

/** 材料の分量を、選んだ人数で単位付きの文字にする。例: 大さじ1と1/2、300g、1〜2個、少々 */
export function formatAmount(ingredient: Ingredient, servings: number): string {
  const { amount, amountMax, unit } = ingredient;
  if (!unit.scalable || amount === null) return unit.code;

  const format = (value: number) => formatNumber(scaleAmount(value, servings), unit.amountStyle);
  const numbers = amountMax === null ? format(amount) : `${format(amount)}〜${format(amountMax)}`;
  return unit.placement === "before" ? `${unit.code}${numbers}` : `${numbers}${unit.code}`;
}
