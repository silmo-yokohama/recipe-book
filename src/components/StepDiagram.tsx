// 仕様: docs/specs/screens.md#手順の図解
// 手順の図解。点線の枠の中に、種類ごとの図と一言を出す。
import { flowBars, totalMinutes } from "@/domain/diagrams";
import type { FlowSegment, HeatLevel, StepDiagram as Diagram } from "@/domain/recipe";
import { CutDiagram } from "./CutDiagram";
import { HEADING } from "./styles";

type Flames = {
  /** 炎の先の高さ（y）。鍋の底は 66 で、小さいほど高く上がる */
  tip: number;
  /** 炎の数。多いほど鍋底に広く当たる */
  count: number;
  /** 火の強さの札の色 */
  badge: string;
};

/** 火の強さごとの炎の描き方。中火で炎の先が鍋底にちょうど届く */
const FLAMES: Record<HeatLevel, Flames> = {
  弱火: { tip: 92, count: 5, badge: "fill-sky" },
  弱めの中火: { tip: 80, count: 5, badge: "fill-butter" },
  中火: { tip: 64, count: 5, badge: "fill-salmon" },
  強めの中火: { tip: 60, count: 6, badge: "fill-salmon" },
  強火: { tip: 52, count: 7, badge: "fill-chili" },
};

/** 炎の根元の高さと、1 つの炎の幅 */
const FLAME_BASE = 116;
const FLAME_GAP = 22;

function HeatDiagram({ level }: { level: HeatLevel }) {
  const { tip, count, badge } = FLAMES[level];
  const badgeWidth = 24 + level.length * 20;
  const firstFlame = 220 - ((count - 1) * FLAME_GAP) / 2;
  return (
    <svg
      viewBox="0 0 320 136"
      role="img"
      aria-label={`${level}の炎の大きさ`}
      className="block w-full"
    >
      <rect
        x={16}
        y={50}
        width={badgeWidth}
        height={44}
        rx={22}
        className={`${badge} stroke-ink`}
        strokeWidth={3}
      />
      <text
        x={16 + badgeWidth / 2}
        y={79}
        textAnchor="middle"
        className={`fill-ink text-[20px] ${HEADING}`}
      >
        {level}
      </text>
      {Array.from({ length: count }, (_, index) => {
        const x = firstFlame + index * FLAME_GAP;
        // 2 次の曲線の頂は、根元と制御点の真ん中に来る。頂を tip に置くため、制御点はその倍の高さにする
        const inner = FLAME_BASE - (FLAME_BASE - tip) / 2;
        return (
          <g key={x}>
            <path
              d={`M${x - 9} ${FLAME_BASE}Q${x} ${2 * tip - FLAME_BASE} ${x + 9} ${FLAME_BASE}Z`}
              className="fill-flame stroke-ink"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <path
              d={`M${x - 4} ${FLAME_BASE}Q${x} ${2 * inner - FLAME_BASE} ${x + 4} ${FLAME_BASE}Z`}
              className="fill-butter"
            />
          </g>
        );
      })}
      <path
        d="M150 30h140v26a10 10 0 0 1-10 10H160a10 10 0 0 1-10-10z"
        className="fill-chili stroke-ink"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M138 30h164" className="stroke-ink" strokeWidth={3} strokeLinecap="round" />
      <rect
        x={156}
        y={116}
        width={128}
        height={10}
        rx={4}
        className="fill-muted stroke-ink"
        strokeWidth={2}
      />
    </svg>
  );
}

/** 流れの区間の色。前から順に使い、足りなければ最初に戻る */
const SEGMENT_COLORS = ["bg-salmon", "bg-butter", "bg-sky", "bg-mint", "bg-lavender"];

function segmentColor(index: number): string {
  return SEGMENT_COLORS[index % SEGMENT_COLORS.length];
}

function minutesText(minutes: number): string {
  return `${minutes}分`;
}

function FlowDiagram({ segments }: { segments: readonly FlowSegment[] }) {
  return (
    <div className="flex flex-col gap-2.5 px-0.5 pt-0.5">
      <div aria-hidden="true" className="flex h-7 gap-1">
        {flowBars(segments).map((bar, index) => (
          <span
            key={index}
            className={`rounded-lg border-2 border-ink ${segmentColor(index)}`}
            style={{ width: `${bar.percent}%` }}
          />
        ))}
      </div>
      <ol className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
        {segments.map((segment, index) => (
          <li key={index} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`size-3 shrink-0 rounded-full border-2 border-ink ${segmentColor(index)}`}
            />
            <span className="min-w-0 flex-1 leading-snug">{segment.label}</span>
            <span className={`shrink-0 tabular-nums ${HEADING}`}>
              {minutesText(segment.minutes)}
            </span>
          </li>
        ))}
      </ol>
      <p className="m-0 text-right text-sm font-bold">
        全部で {minutesText(totalMinutes(segments))}
      </p>
    </div>
  );
}

/** 自由な図。読み出しの層で安全な形に整えた SVG をそのまま埋め込む。var(--acc) はアクセントの色 */
function FreeDiagram({ svg }: { svg: string }) {
  return (
    <div
      className="text-ink [--acc:var(--color-tomato)] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

function DiagramBody({ diagram }: { diagram: Diagram }) {
  switch (diagram.kind) {
    case "cut":
      return <CutDiagram food={diagram.food} name={diagram.name} />;
    case "heat":
      return <HeatDiagram level={diagram.level} />;
    case "flow":
      return <FlowDiagram segments={diagram.segments} />;
    case "free":
      return <FreeDiagram svg={diagram.svg} />;
  }
}

export function StepDiagram({ diagram, className = "" }: { diagram: Diagram; className?: string }) {
  return (
    <figure
      className={`rounded-2xl border-2 border-dashed border-ink bg-paper px-2.5 pt-2.5 pb-2 ${className}`}
    >
      <DiagramBody diagram={diagram} />
      <figcaption className="mt-1 text-[13px] leading-normal text-muted">
        {diagram.caption}
      </figcaption>
    </figure>
  );
}
