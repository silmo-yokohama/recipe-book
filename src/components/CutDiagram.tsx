// 仕様: docs/specs/screens.md#手順の図解
// 切り方の図。左に切る前の形と包丁を入れる線、右に切ったあとの形を描く。
// 食材ごとの形ではなく、切り方ごとの決まった形で描き、食材の名前は下に書く。
import type { ReactNode } from "react";
import { cutStyle, type CutPattern, type FiberDirection } from "@/domain/diagrams";

/** 食材の形 */
const SHAPE = "fill-white stroke-ink";
/** 包丁を入れる線 */
const CUT_LINE = "fill-none stroke-tomato";
/** 繊維や断面の模様 */
const GRAIN = "fill-none stroke-crumb";

function CutLines({ d }: { d: string }) {
  return <path d={d} className={CUT_LINE} strokeWidth={3} strokeDasharray="7 5" />;
}

function Grain({ d }: { d: string }) {
  return <path d={d} className={GRAIN} strokeWidth={2} />;
}

/** 横に寝かせた細長い食材（大根、人参、きゅうり など） */
function Log() {
  return <rect x={20} y={42} width={120} height={48} rx={24} className={SHAPE} strokeWidth={3} />;
}

/** かたまりの食材 */
function Block({ rx = 14 }: { rx?: number }) {
  return <rect x={24} y={30} width={112} height={72} rx={rx} className={SHAPE} strokeWidth={3} />;
}

function polar(cx: number, cy: number, r: number, degrees: number): string {
  const radians = (degrees * Math.PI) / 180;
  return `${(cx + r * Math.cos(radians)).toFixed(1)} ${(cy + r * Math.sin(radians)).toFixed(1)}`;
}

/** 中心から半径 r の扇形（くし形） */
function wedgePath(cx: number, cy: number, r: number, from: number, to: number): string {
  return `M${cx} ${cy}L${polar(cx, cy, r, from)}A${r} ${r} 0 0 1 ${polar(cx, cy, r, to)}Z`;
}

/** 横にずらして並べる位置 */
const ROW = [220, 252, 284];

/** みじん切りの粒の位置。山に盛ったように散らす */
const MINCED = [
  [232, 96],
  [244, 98],
  [256, 95],
  [268, 97],
  [280, 96],
  [238, 86],
  [250, 84],
  [262, 87],
  [274, 85],
  [244, 74],
  [257, 73],
  [268, 76],
  [252, 63],
];

/** 角切りの立方体の位置（前の面の左上） */
const CUBES = [
  [216, 78],
  [252, 78],
  [234, 48],
];

function cubePath(x: number, y: number, size: number): string[] {
  const depth = 8;
  return [
    `M${x} ${y}h${size}v${size}h${-size}z`,
    `M${x} ${y}l${depth} ${-depth}h${size}l${-depth} ${depth}z`,
    `M${x + size} ${y}l${depth} ${-depth}v${size}l${-depth} ${depth}z`,
  ];
}

/** 切り方ごとの、切る前（左）と切ったあと（右）の絵 */
function drawings(pattern: CutPattern, fiber: FiberDirection | null): [ReactNode, ReactNode] {
  switch (pattern) {
    case "ring":
      return [
        <>
          <Log />
          <CutLines d="M52 32V100M76 32V100M100 32V100M124 32V100" />
        </>,
        ROW.map((x) => (
          <g key={x}>
            <circle cx={x} cy={66} r={22} className={SHAPE} strokeWidth={3} />
            <circle cx={x} cy={66} r={13} className={GRAIN} strokeWidth={2} />
          </g>
        )),
      ];
    case "half-moon":
      return [
        <>
          <Log />
          <CutLines d="M12 66H148M52 32V100M76 32V100M100 32V100M124 32V100" />
        </>,
        ROW.map((x) => (
          <path
            key={x}
            d={`M${x - 22} 84a22 22 0 0 1 44 0z`}
            className={SHAPE}
            strokeWidth={3}
            strokeLinejoin="round"
          />
        )),
      ];
    case "ginkgo":
      return [
        <>
          <circle cx={80} cy={66} r={46} className={SHAPE} strokeWidth={3} />
          <circle cx={80} cy={66} r={36} className={GRAIN} strokeWidth={2} />
          <CutLines d="M26 66H134M80 12V120" />
        </>,
        <>
          <path
            d="M226 108V60A48 48 0 0 1 274 108Z"
            className={SHAPE}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Grain d="M244 108A18 18 0 0 0 226 90" />
          <CutLines d="M290 60V108" />
        </>,
      ];
    case "slice":
      return [
        <>
          <Block rx={16} />
          {fiber !== null && <Grain d="M34 44H126M34 56H126M34 68H126M34 80H126M34 92H126" />}
          <CutLines
            d={
              fiber === "along"
                ? "M12 50H148M12 62H148M12 74H148M12 86H148"
                : "M44 20V112M68 20V112M92 20V112M116 20V112"
            }
          />
        </>,
        [214, 234, 254, 274].map((x, index) => (
          <g key={x}>
            <rect
              x={x}
              y={34 + index * 4}
              width={12}
              height={64}
              rx={6}
              className={SHAPE}
              strokeWidth={2.5}
            />
            {fiber === "along" && <Grain d={`M${x + 6} ${42 + index * 4}V${90 + index * 4}`} />}
            {fiber === "across" && (
              <Grain
                d={`M${x + 3} ${50 + index * 4}h6M${x + 3} ${62 + index * 4}h6M${x + 3} ${74 + index * 4}h6`}
              />
            )}
          </g>
        )),
      ];
    case "diagonal":
      return [
        <>
          <rect x={16} y={44} width={128} height={44} rx={22} className={SHAPE} strokeWidth={3} />
          <CutLines d="M30 100L58 32M58 100L86 32M86 100L114 32M114 100L142 32" />
        </>,
        [
          [230, 52],
          [254, 68],
          [278, 84],
        ].map(([cx, cy]) => (
          <g key={cx}>
            <ellipse cx={cx} cy={cy} rx={28} ry={14} className={SHAPE} strokeWidth={3} />
            <ellipse cx={cx} cy={cy} rx={17} ry={7} className={GRAIN} strokeWidth={2} />
          </g>
        )),
      ];
    case "julienne":
      return [
        <>
          {[0, 1, 2].map((index) => (
            <rect
              key={index}
              x={40 - index * 8}
              y={28 + index * 8}
              width={96}
              height={64}
              rx={8}
              className={SHAPE}
              strokeWidth={2.5}
            />
          ))}
          <CutLines d="M44 36V112M58 36V112M72 36V112M86 36V112M100 36V112M114 36V112" />
        </>,
        [44, 52, 60, 68, 76, 84, 92].map((y, index) => (
          <rect
            key={y}
            x={index % 2 === 0 ? 210 : 222}
            y={y}
            width={80}
            height={5}
            rx={2.5}
            className={SHAPE}
            strokeWidth={2}
          />
        )),
      ];
    case "mince":
      return [
        <>
          <Block />
          <CutLines d="M46 22V110M68 22V110M90 22V110M112 22V110M16 48H144M16 66H144M16 84H144" />
        </>,
        MINCED.map(([x, y]) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={8}
            height={8}
            rx={2}
            className={SHAPE}
            strokeWidth={2}
          />
        )),
      ];
    case "wedge":
      return [
        <>
          <circle cx={80} cy={66} r={46} className={SHAPE} strokeWidth={3} />
          <CutLines
            d={`M${polar(80, 66, 54, 90)}L${polar(80, 66, 54, 270)}M${polar(80, 66, 54, 30)}L${polar(80, 66, 54, 210)}M${polar(80, 66, 54, 150)}L${polar(80, 66, 54, 330)}`}
          />
        </>,
        ROW.map((x) => (
          <path
            key={x}
            d={wedgePath(x, 112, 64, -106, -74)}
            className={SHAPE}
            strokeWidth={3}
            strokeLinejoin="round"
          />
        )),
      ];
    case "dice":
      return [
        <>
          <Block rx={10} />
          <CutLines d="M52 22V110M80 22V110M108 22V110M16 54H144M16 78H144" />
        </>,
        CUBES.map(([x, y]) => (
          <g key={`${x}-${y}`} strokeWidth={2.5} strokeLinejoin="round">
            {cubePath(x, y, 26).map((d, index) => (
              <path key={index} d={d} className={index === 1 ? "fill-oat stroke-ink" : SHAPE} />
            ))}
          </g>
        )),
      ];
  }
}

/** 切り方の図。描き方を用意していない切り方は、食材と切り方の名前だけを出す */
export function CutDiagram({ food, name }: { food: string; name: string }) {
  const { pattern, fiber } = cutStyle(name);
  if (pattern === null) {
    return (
      <p className="m-0 py-1 text-center font-bold">
        {food}
        <span className="mx-2 text-muted">→</span>
        {name}
      </p>
    );
  }
  const [before, after] = drawings(pattern, fiber);
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label={`${food}の${name}`} className="block w-full">
      {before}
      <path
        d="M160 66H192M184 57l10 9-10 9"
        className="fill-none stroke-ink"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {after}
      <text x={80} y={142} textAnchor="middle" className="fill-ink text-[14px] font-bold">
        {food}
      </text>
      <text x={252} y={142} textAnchor="middle" className="fill-ink text-[13px] font-bold">
        {name}
      </text>
    </svg>
  );
}
