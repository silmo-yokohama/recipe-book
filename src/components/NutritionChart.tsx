// 仕様: docs/specs/screens.md#栄養のグラフ
import {
  BAR_GUIDES,
  nutrientGroups,
  type NutrientGroupView,
  type NutrientRow,
  type Tone,
} from "@/domain/nutrition";
import type { NutrientKind } from "@/domain/nutrition-reference";
import type { Nutrition } from "@/domain/recipe";
import { SmilingPotIcon, ToneIcon } from "./icons";
import { BORDER, HEADING } from "./styles";

/** 判定の札の色 */
const CHIP_COLORS: Record<Tone, string> = {
  good: "bg-leaf-soft text-leaf-deep",
  warn: "bg-peach text-chili-deep",
  neutral: "bg-oat text-oat-ink",
};

/** 棒の真ん中（目安）の下に出す言葉 */
const MARK_TEXT: Record<NutrientKind, string> = {
  more: "目安",
  range: "ちょうどいい",
  less: "ここまでに",
};

/** まとまりの区切り線 */
const DIVIDER = "border-t-2 border-dashed border-crumb";

/** 目安と比べる棒。真ん中が目安で、右の端が目安の 2 倍 */
function NutrientBar({ kind, row }: { kind: NutrientKind; row: NutrientRow }) {
  const { percent } = row;
  const warn = row.verdict.tone === "warn";
  return (
    <div
      aria-hidden="true"
      className={`relative h-4 overflow-hidden rounded-[10px] bg-white ${BORDER}`}
    >
      {kind === "more" && (
        <>
          <div
            className={`absolute inset-y-0 left-0 ${row.verdict.tone === "good" ? "bg-leaf" : "bg-mustard"}`}
            style={{ width: `${percent}%` }}
          />
          <div
            className="absolute inset-y-0 -ml-px w-0.5 bg-ink"
            style={{ left: `${BAR_GUIDES.reference}%` }}
          />
        </>
      )}
      {kind === "range" && (
        <>
          <div
            className="absolute inset-y-0 bg-leaf-pale"
            style={{ left: `${BAR_GUIDES.near.left}%`, width: `${BAR_GUIDES.near.width}%` }}
          />
          <div
            className={`absolute top-1/2 -mt-[7px] size-3.5 rounded-full ${BORDER} ${warn ? "bg-chili" : "bg-mustard"}`}
            style={{ left: `calc(${percent}% - 7px)` }}
          />
        </>
      )}
      {kind === "less" && (
        <>
          <div
            className="absolute inset-y-0 right-0 bg-[repeating-linear-gradient(-45deg,var(--color-peach)_0_6px,white_6px_12px)]"
            style={{ left: `${BAR_GUIDES.reference}%` }}
          />
          <div
            className={`absolute inset-y-0 left-0 border-r-2 border-ink ${warn ? "bg-chili" : "bg-leaf"}`}
            style={{ width: `${percent}%` }}
          />
        </>
      )}
    </div>
  );
}

/** 栄養のはたらきを出す小さな窓。id は押す側の popoverTarget と合わせる */
function NutrientEffect({
  row,
  id,
  withDetail,
}: {
  row: NutrientRow;
  id: string;
  withDetail?: boolean;
}) {
  return (
    <div
      id={id}
      popover="auto"
      className={`m-auto w-[min(20rem,calc(100vw-2rem))] rounded-[18px] bg-white px-4 py-3.5 text-sm leading-[1.7] text-ink ${BORDER} backdrop:bg-ink/20`}
    >
      <p className="m-0 font-bold">{row.label}のはたらき</p>
      {withDetail && (
        <p className="m-0 text-xs text-ink-soft">
          {row.detail}・{row.verdict.label}
        </p>
      )}
      <p className="m-0 mt-1">{row.effect}</p>
    </div>
  );
}

/** 項目の名前。はたらきがあるものは、押すと小さな窓で出す */
function NutrientName({ row }: { row: NutrientRow }) {
  if (row.effect === null) return <span className="font-bold">{row.label}</span>;
  const id = `nutrient-effect-${row.key}`;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 font-bold"
      >
        {row.label}
        <span
          aria-hidden="true"
          className={`inline-flex size-[18px] items-center justify-center rounded-full bg-cream-soft text-[11px] leading-none ${BORDER}`}
        >
          ?
        </span>
        <span className="sr-only">のはたらき</span>
      </button>
      <NutrientEffect row={row} id={id} />
    </>
  );
}

/** 丸いメーターの輪の半径と、ひと回りの長さ */
const RING_RADIUS = 24;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** 丸いメーター 1 つ。輪がひと回りで目安。押すと、はたらきを小さな窓で出す */
function NutrientRing({ row }: { row: NutrientRow }) {
  const { ring } = row;
  const id = `nutrient-effect-${row.key}`;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={`${row.label} ${ring.amount}、${row.verdict.label}。はたらきを見る`}
        className="flex cursor-pointer flex-col items-center gap-0.5 rounded-[14px] py-1.5 text-ink"
      >
        <span className="relative size-[60px]">
          <svg
            width="60"
            height="60"
            viewBox="0 0 60 60"
            aria-hidden="true"
            className="absolute inset-0"
          >
            <circle
              cx="30"
              cy="30"
              r={RING_RADIUS}
              strokeWidth="7"
              className={`stroke-crumb ${ring.over ? "fill-leaf-soft" : "fill-white"}`}
            />
            <circle
              cx="30"
              cy="30"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="7"
              strokeDasharray={`${(ring.fraction * RING_LENGTH).toFixed(1)} ${RING_LENGTH.toFixed(1)}`}
              transform="rotate(-90 30 30)"
              className={ring.enough ? "stroke-leaf" : "stroke-mustard"}
            />
            <circle cx="30" cy="30" r="27.5" fill="none" strokeWidth="1.5" className="stroke-ink" />
          </svg>
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center text-[11px] leading-none font-extrabold"
          >
            {ring.amount}
          </span>
        </span>
        <span aria-hidden="true" className="text-xs leading-[1.3] font-bold whitespace-nowrap">
          {row.short}
        </span>
      </button>
      <NutrientEffect row={row} id={id} withDetail />
    </>
  );
}

/** まとまりの見出し */
function GroupHeading({ group }: { group: NutrientGroupView }) {
  return (
    <div className="flex flex-col">
      <h3 className={`m-0 text-base ${HEADING}`}>{group.title}</h3>
      <span className="text-xs text-muted">{group.note}</span>
    </div>
  );
}

/** 丸いメーターを並べるまとまり */
function NutrientRingGroup({ group }: { group: NutrientGroupView }) {
  return (
    <div className={`flex flex-col gap-2.5 pt-3.5 ${DIVIDER}`}>
      <GroupHeading group={group} />
      <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-bold text-ink-soft">
        <span>輪がひと回りで1食の目安</span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-3.5 rounded-full bg-leaf-soft ${BORDER}`} />
          中の色 ＝ 目安より多い
        </span>
      </div>
      <ul className="m-0 grid list-none grid-cols-4 gap-x-1 gap-y-2 p-0">
        {group.rows.map((row) => (
          <li key={row.key} className="flex justify-center">
            <NutrientRing row={row} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 目安と比べる棒を並べるまとまり */
function NutrientBarGroup({ group }: { group: NutrientGroupView }) {
  return (
    <div className={`flex flex-col gap-3 pt-3.5 ${DIVIDER}`}>
      <GroupHeading group={group} />
      {group.rows.map((row) => (
        <div key={row.key} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <NutrientName row={row} />
            <span
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-[13px] font-bold ${CHIP_COLORS[row.verdict.tone]}`}
            >
              <ToneIcon tone={row.verdict.tone} />
              {row.verdict.label}
            </span>
          </div>
          <NutrientBar kind={group.kind} row={row} />
          <div aria-hidden="true" className="relative -mt-1 h-4">
            <span
              className="absolute top-0 -translate-x-1/2 text-[11px] font-bold whitespace-nowrap text-ink-soft"
              style={{ left: `${BAR_GUIDES.reference}%` }}
            >
              {MARK_TEXT[group.kind]}
            </span>
          </div>
          <span className="text-[13px] text-ink-soft">{row.detail}</span>
        </div>
      ))}
    </div>
  );
}

/** 開くと中身が出る欄。右に「ひらく」「とじる」を出す */
function Disclosure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className={`group pt-3 ${DIVIDER}`}>
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-[13px] font-normal text-blueberry">
          <span className="group-open:hidden">ひらく</span>
          <span className="hidden group-open:inline">とじる</span>
        </span>
      </summary>
      {children}
    </details>
  );
}

/** 料理の詳細の、栄養の概算のグラフ */
export function NutritionChart({ nutrition }: { nutrition: Nutrition }) {
  return (
    <section
      className={`mx-4 mt-7.5 flex flex-col gap-4 rounded-[26px] bg-white px-4 py-5 ${BORDER}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className={`m-0 text-xl ${HEADING}`}>栄養バランス</h2>
        <span className="text-xs text-muted">1人分・AI による概算</span>
      </div>
      {nutrition.summary && (
        <div className="flex items-start gap-2.5">
          <SmilingPotIcon />
          <p
            className={`m-0 rounded-[4px_18px_18px_18px] bg-cream-soft px-3.5 py-2.5 text-sm leading-[1.6] font-bold ${BORDER}`}
          >
            {nutrition.summary}
          </p>
        </div>
      )}
      {nutrientGroups(nutrition).map((group) =>
        group.chart === "ring" ? (
          <NutrientRingGroup key={group.title} group={group} />
        ) : (
          <NutrientBarGroup key={group.title} group={group} />
        ),
      )}
      <Disclosure title="「1食の目安」って？">
        <p className="mt-1.5 mb-0 text-[13px] leading-[1.7]">
          大人（30〜49歳の男女の平均）が1日にとりたい量の 3 分の 1 です。
          日本人の食事摂取基準（2025年版）の値から計算しています。食塩はスープや煮汁を全部飲んだときの値です。
        </p>
      </Disclosure>
    </section>
  );
}
