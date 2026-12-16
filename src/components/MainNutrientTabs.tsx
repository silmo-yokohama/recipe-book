"use client";
// 仕様: docs/specs/screens.md#栄養のグラフ
// エネルギー・PFC・食物繊維・食塩を、半円のメーターと六角形のレーダーのタブで切り替えて出す。
import { useId, useState, type KeyboardEvent } from "react";
import { GAUGE_ZONES, gaugePosition, type NutrientRow, type Tone } from "@/domain/nutrition";
import { ToneIcon } from "./icons";

/** 判定の札の色 */
const CHIP_COLORS: Record<Tone, string> = {
  good: "bg-leaf-soft text-leaf-deep",
  warn: "bg-peach text-chili-deep",
  neutral: "bg-oat text-oat-ink",
};

/** 判定ごとの、メーターの針の根元とレーダーの点の色 */
const DOT_COLORS: Record<Tone, string> = {
  good: "fill-leaf",
  warn: "fill-chili",
  neutral: "fill-mustard",
};

/** 塗る範囲の色 */
const ZONE_COLORS: Record<"good" | "warn", string> = {
  good: "stroke-leaf-pale",
  warn: "stroke-peach",
};

const TABS = [
  { key: "meter", label: "メーター" },
  { key: "radar", label: "レーダー" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

/** 半円のメーターの箱と、弧の中心、半径、太さ */
const GAUGE_WIDTH = 96;
const GAUGE_HEIGHT = 56;
const GAUGE_CX = 48;
const GAUGE_CY = 46;
const GAUGE_R = 34;
const GAUGE_STROKE = 9;

/** 半円の上の、左の端から pos（0〜1）だけ進んだ点 */
function arcPoint(pos: number, radius: number): { x: number; y: number } {
  const angle = ((180 - pos * 180) * Math.PI) / 180;
  return { x: GAUGE_CX + radius * Math.cos(angle), y: GAUGE_CY - radius * Math.sin(angle) };
}

/** 半円の from から to までの弧 */
function arcPath(from: number, to: number): string {
  const start = arcPoint(from, GAUGE_R);
  const end = arcPoint(to, GAUGE_R);
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${GAUGE_R} ${GAUGE_R} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/** 半円のメーター 1 つ。真上が目安、右の端が 2 倍 */
function Gauge({ row }: { row: NutrientRow }) {
  const needle = arcPoint(row.position, GAUGE_R - 3);
  const top = { inner: arcPoint(0.5, GAUGE_R - 5.5), outer: arcPoint(0.5, GAUGE_R + 5.5) };
  return (
    <svg
      width={GAUGE_WIDTH}
      height={GAUGE_HEIGHT}
      viewBox={`0 0 ${GAUGE_WIDTH} ${GAUGE_HEIGHT}`}
      aria-hidden="true"
    >
      <path d={arcPath(0, 1)} fill="none" strokeWidth={GAUGE_STROKE} className="stroke-crumb" />
      {GAUGE_ZONES[row.kind].map((zone) => (
        <path
          key={`${zone.from}-${zone.to}`}
          d={arcPath(zone.from, zone.to)}
          fill="none"
          strokeWidth={GAUGE_STROKE}
          className={ZONE_COLORS[zone.tone]}
        />
      ))}
      <line
        x1={top.inner.x}
        y1={top.inner.y}
        x2={top.outer.x}
        y2={top.outer.y}
        strokeWidth="2"
        className="stroke-ink"
      />
      <line
        x1={GAUGE_CX}
        y1={GAUGE_CY}
        x2={needle.x}
        y2={needle.y}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-ink"
      />
      <circle
        cx={GAUGE_CX}
        cy={GAUGE_CY}
        r="5"
        strokeWidth="2"
        className={`stroke-ink ${DOT_COLORS[row.verdict.tone]}`}
      />
    </svg>
  );
}

/** 判定の札 */
function VerdictChip({ row }: { row: NutrientRow }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-xl px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${CHIP_COLORS[row.verdict.tone]}`}
    >
      <ToneIcon tone={row.verdict.tone} size={11} />
      {row.verdict.label}
    </span>
  );
}

/** メーターを 3 列で並べる */
function MeterPanel({ rows }: { rows: NutrientRow[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="m-0 text-xs font-bold text-ink-soft">
        真上が1食の目安、右の端が2倍。緑の所がよい範囲
      </p>
      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
        {rows.map((row) => (
          <li
            key={row.key}
            className="flex flex-col items-center gap-0.5 rounded-2xl border-2 border-crumb px-0.5 py-2"
          >
            <span className="text-xs font-bold">{row.label}</span>
            <Gauge row={row} />
            <span className="text-[13px] font-extrabold">{row.amount}</span>
            <span className="sr-only">{row.ratio}</span>
            <VerdictChip row={row} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** レーダーの箱と、中心と、いちばん外（目安の 2 倍）までの半径 */
const RADAR_WIDTH = 318;
const RADAR_HEIGHT = 262;
const RADAR_CX = 159;
const RADAR_CY = 136;
const RADAR_R = 84;
/** うすい六角形を引く位置。いちばん外（軸の端と同じ 1）と、目安の 1.5 倍、0.5 倍 */
const RADAR_GRID = [1, ...[1.5, 0.5].map(gaugePosition)];
/** 目安の点線の位置 */
const RADAR_REFERENCE = gaugePosition(1);
/** 名前を置く位置。いちばん外から少し離す */
const RADAR_LABEL = 1 + 14 / RADAR_R;

/** i 番目の軸の上で、位置 pos（いちばん外を 1）の点。真上から時計回りに並べる */
function radarPoint(i: number, count: number, pos: number): { x: number; y: number } {
  const angle = ((90 - (i * 360) / count) * Math.PI) / 180;
  const radius = RADAR_R * pos;
  return { x: RADAR_CX + radius * Math.cos(angle), y: RADAR_CY - radius * Math.sin(angle) };
}

function polygon(points: { x: number; y: number }[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

/** 六角形のレーダー。点線が目安、いちばん外が 2 倍 */
function RadarPanel({ rows }: { rows: NutrientRow[] }) {
  const count = rows.length;
  const ring = (pos: number) => polygon(rows.map((_, i) => radarPoint(i, count, pos)));
  const dish = rows.map((row, i) => radarPoint(i, count, row.position));
  const label = rows.map((row) => `${row.label} ${row.ratio}、${row.verdict.label}`).join("。");
  return (
    <div className="flex flex-col gap-2.5">
      <p className="m-0 text-xs font-bold text-ink-soft">
        点線の六角形が1食の目安、外の線が2倍。食塩だけは内側ほど安心
      </p>
      <svg
        viewBox={`0 0 ${RADAR_WIDTH} ${RADAR_HEIGHT}`}
        role="img"
        aria-label={label}
        className="h-auto w-full"
      >
        {RADAR_GRID.map((pos) => (
          <polygon
            key={pos}
            points={ring(pos)}
            fill="none"
            strokeWidth="1.5"
            className="stroke-crumb"
          />
        ))}
        {rows.map((row, i) => {
          const end = radarPoint(i, count, 1);
          return (
            <line
              key={row.key}
              x1={RADAR_CX}
              y1={RADAR_CY}
              x2={end.x}
              y2={end.y}
              strokeWidth="1.5"
              className="stroke-crumb"
            />
          );
        })}
        <polygon
          points={ring(RADAR_REFERENCE)}
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="5 4"
          className="stroke-ink"
        />
        <polygon
          points={polygon(dish)}
          fillOpacity="0.45"
          strokeWidth="2"
          strokeLinejoin="round"
          className="fill-leaf stroke-ink"
        />
        {rows.map((row, i) => (
          <circle
            key={row.key}
            cx={dish[i].x}
            cy={dish[i].y}
            r="5.5"
            strokeWidth="2"
            className={`stroke-ink ${DOT_COLORS[row.verdict.tone]}`}
          />
        ))}
        {rows.map((row, i) => {
          const at = radarPoint(i, count, RADAR_LABEL);
          const anchor =
            Math.abs(at.x - RADAR_CX) < 1 ? "middle" : at.x > RADAR_CX ? "start" : "end";
          return (
            <text
              key={row.key}
              x={at.x}
              y={at.y}
              textAnchor={anchor}
              dominantBaseline="middle"
              className="fill-ink text-xs font-bold"
            >
              {row.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

/** メーターとレーダーを、下線のタブで切り替える */
export function MainNutrientTabs({ rows }: { rows: NutrientRow[] }) {
  const [active, setActive] = useState<TabKey>("meter");
  const id = useId();
  const tabId = (key: TabKey) => `${id}-tab-${key}`;
  const panelId = (key: TabKey) => `${id}-panel-${key}`;

  /** 左右の矢印で、となりのタブへ移る */
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = TABS.findIndex((tab) => tab.key === active);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = TABS[(index + step + TABS.length) % TABS.length].key;
    setActive(next);
    document.getElementById(tabId(next))?.focus();
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="tablist"
        aria-label="グラフの形"
        className="grid grid-cols-2 border-b-2 border-crumb"
      >
        {TABS.map((tab) => {
          const selected = tab.key === active;
          return (
            <button
              key={tab.key}
              id={tabId(tab.key)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(tab.key)}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.key)}
              onKeyDown={onKeyDown}
              className={`-mb-0.5 min-h-11 cursor-pointer border-b-[3px] bg-transparent text-base ${
                selected
                  ? "border-ink font-extrabold text-ink"
                  : "border-transparent font-medium text-muted"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {TABS.map((tab) => (
        <div
          key={tab.key}
          id={panelId(tab.key)}
          role="tabpanel"
          aria-labelledby={tabId(tab.key)}
          hidden={tab.key !== active}
        >
          {tab.key === "meter" ? <MeterPanel rows={rows} /> : <RadarPanel rows={rows} />}
        </div>
      ))}
    </div>
  );
}
