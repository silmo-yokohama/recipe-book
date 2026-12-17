// 仕様: docs/specs/screens.md#栄養のグラフ
import { nutrientGroups, type NutrientGroupView, type NutrientRow } from "@/domain/nutrition";
import { INTAKE_STANDARD } from "@/domain/nutrition-reference";
import type { Nutrition } from "@/domain/recipe";
import { SmilingPotIcon } from "./icons";
import { MainNutrientTabs } from "./MainNutrientTabs";
import { BORDER, HEADING } from "./styles";

/** まとまりの区切り線 */
const DIVIDER = "border-t-2 border-dashed border-crumb";

/** 丸いメーターの箱の大きさと、輪の太さと半径。縁の黒い線は輪のすぐ外に引く */
const RING_SIZE = 60;
const RING_CENTER = RING_SIZE / 2;
const RING_STROKE = 7;
const RING_RADIUS = 24;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const RING_EDGE_RADIUS = RING_RADIUS + RING_STROKE / 2;

/** 丸いメーター 1 つ。輪がひと回りで目安。押すと、はたらきを小さな窓で出す */
function NutrientRing({ row }: { row: NutrientRow }) {
  const { ring } = row;
  const id = `nutrient-effect-${row.key}`;
  const circle = { cx: RING_CENTER, cy: RING_CENTER };
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={`${row.label} ${ring.amount}、${row.verdict.label}。はたらきを見る`}
        className="flex cursor-pointer flex-col items-center gap-0.5 rounded-[14px] py-1.5 text-ink"
      >
        <span className="relative" style={{ width: RING_SIZE, height: RING_SIZE }}>
          <svg
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            aria-hidden="true"
            className="absolute inset-0"
          >
            <circle
              {...circle}
              r={RING_RADIUS}
              strokeWidth={RING_STROKE}
              className={`stroke-crumb ${ring.over ? "fill-leaf-soft" : "fill-white"}`}
            />
            <circle
              {...circle}
              r={RING_RADIUS}
              fill="none"
              strokeWidth={RING_STROKE}
              strokeDasharray={`${(ring.fraction * RING_LENGTH).toFixed(1)} ${RING_LENGTH.toFixed(1)}`}
              transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
              className={ring.enough ? "stroke-leaf" : "stroke-mustard"}
            />
            <circle
              {...circle}
              r={RING_EDGE_RADIUS}
              fill="none"
              strokeWidth="1.5"
              className="stroke-ink"
            />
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
      <div
        id={id}
        popover="auto"
        className={`m-auto w-[min(20rem,calc(100vw-2rem))] rounded-[18px] bg-white px-4 py-3.5 text-sm leading-[1.7] text-ink ${BORDER} backdrop:bg-ink/20`}
      >
        <p className="m-0 font-bold">{row.label}のはたらき</p>
        <p className="m-0 text-xs text-ink-soft">
          {row.detail}・{row.verdict.label}
        </p>
        <p className="m-0 mt-1">{row.effect}</p>
      </div>
    </>
  );
}

type RingGroupView = Extract<NutrientGroupView, { chart: "ring" }>;

/** まとまりの見出し */
function GroupHeading({ group }: { group: RingGroupView }) {
  return (
    <div className="flex flex-col">
      <h3 className={`m-0 text-base ${HEADING}`}>{group.title}</h3>
      <span className="text-xs text-muted">{group.note}</span>
    </div>
  );
}

/** 丸いメーターを並べるまとまり */
function NutrientRingGroup({ group }: { group: RingGroupView }) {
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

/** 1 食のバランスをよくするために、合わせる料理や食材を勧めるひとこと */
function NutritionAdvice({ advice }: { advice: string }) {
  return (
    <div className={`flex flex-col gap-2 pt-3.5 ${DIVIDER}`}>
      <h3 className={`m-0 text-base ${HEADING}`}>バランスをよくするなら</h3>
      <p className="m-0 rounded-2xl bg-leaf-soft px-3.5 py-2.5 text-sm leading-[1.7]">{advice}</p>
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
          <MainNutrientTabs key="gauge" rows={group.rows} />
        ),
      )}
      {nutrition.advice && <NutritionAdvice advice={nutrition.advice} />}
      <Disclosure title="「1食の目安」って？">
        <p className="mt-1.5 mb-0 text-[13px] leading-[1.7]">
          大人（30〜49歳の男女の平均）が1日にとりたい量の 3 分の 1 です。
          {INTAKE_STANDARD}の値から計算しています。食塩はスープや煮汁を全部飲んだときの値です。
        </p>
      </Disclosure>
    </section>
  );
}
