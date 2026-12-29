// 仕様: docs/specs/architecture.md#層の分け方
// 部品どうしで同じにする見た目。太い枠、影、押したときの動きはここで決め、部品はこれを使う。

/** 太い枠 */
export const BORDER = "border-2 border-ink";

/** 押すと影の方へ沈む動き（影の色は別に足す） */
const PRESS_MOVE =
  "transition-[translate,box-shadow] duration-75 active:translate-x-0.5 active:translate-y-0.5";

/** 押すと影の方へ沈む動き。影の大きさは部品ごとに足す */
export const PRESSABLE = `${PRESS_MOVE} active:shadow-pop-1`;

/** 濃い地の上で押すと沈む動き。影は地に負けない明るい色（shadow-pop-paper-2 と組む） */
export const PRESSABLE_ON_INK = `${PRESS_MOVE} active:shadow-pop-paper-1`;

/** 押したままの状態（選んでいるチップなど）。押したときの動きと同じ見た目にする */
export const PRESSED = "translate-x-0.5 translate-y-0.5 shadow-pop-1";

/** 大きいまるいボタンの形（トップのおまかせ、続きを足すボタン）。色、字、横の余白は部品ごとに足す */
export const PILL_BUTTON_SHAPE = `flex h-12.5 items-center gap-2 rounded-[25px] shadow-pop-3 ${BORDER} ${PRESSABLE}`;

/** 小さい札（食材の候補、タグ）の形 */
export const SMALL_CHIP_SHAPE = "h-9.5 rounded-[19px] px-3.5";

const BADGE_BASE = `flex h-8.5 items-center rounded-[17px] text-[13px] font-bold ${BORDER}`;

/** タグの札の形。色と影は部品ごとに足す */
export const BADGE_SHAPE = `${BADGE_BASE} px-3`;

/** 上のバーの札とボタンの形。幅 360px でも上のバーに並ぶよう、タグの札より余白を詰める */
export const BAR_BADGE_SHAPE = `${BADGE_BASE} px-2.5`;

/** 料理の詳細の上の、写真か表紙の枠 */
export const HERO_FRAME = `aspect-4/3 w-full rounded-[26px] shadow-pop-5 ${BORDER}`;

/** 見出しの文字 */
export const HEADING = "font-heading font-extrabold";

/** 並びの下で続きを足すボタン（一覧のもっと見る、詳細のほかの品を見る）。置く位置は部品ごとに足す */
export const MORE_BUTTON = `bg-white px-6 text-[17px] text-ink ${PILL_BUTTON_SHAPE} ${HEADING}`;
