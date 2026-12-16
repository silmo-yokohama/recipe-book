// 仕様: docs/specs/screens.md#レシピ
// 作り方の手順 1 つ。タップで済みの印を付け外しし、補足があれば吹き出しで、図解があれば下に出す。
import type { StepDiagram as Diagram } from "@/domain/recipe";
import type { StepSegment } from "@/domain/steps";
import { CheckIcon } from "./icons";
import { NumberDot } from "./NumberDot";
import { StepDiagram } from "./StepDiagram";
import { BORDER, HEADING } from "./styles";

/** 材料を差し込んだところを、下半分の色で目立たせる */
const INGREDIENT_MARK = "bg-[linear-gradient(transparent_55%,var(--color-butter)_55%)] font-bold";

export function StepCard({
  number,
  color,
  segments,
  tip,
  diagram,
  done,
  onToggle,
}: {
  number: number;
  color: string;
  segments: readonly StepSegment[];
  tip: string | null;
  diagram: Diagram | null;
  done: boolean;
  onToggle: () => void;
}) {
  return (
    <li className={`rounded-[20px] bg-white ${BORDER}`}>
      <button
        type="button"
        aria-pressed={done}
        onClick={onToggle}
        className="flex w-full cursor-pointer gap-3 rounded-[18px] p-3.5 text-left"
      >
        <NumberDot
          color={done ? "var(--color-ink)" : color}
          size="lg"
          className={done ? "text-white" : ""}
        >
          <span aria-hidden="true">{done ? <CheckIcon size={18} /> : number}</span>
          <span className="sr-only">{done ? `手順${number}、済み` : `手順${number}`}</span>
        </NumberDot>
        <span
          className={`min-w-0 flex-1 leading-[1.85] transition-opacity ${done ? "opacity-45" : ""}`}
        >
          {segments.map((segment, index) =>
            segment.kind === "ingredient" ? (
              <span key={index} className={INGREDIENT_MARK}>
                {segment.text}
              </span>
            ) : (
              segment.text
            ),
          )}
        </span>
      </button>
      {tip !== null && (
        <p
          className={`relative mx-3.5 mt-0 mb-3.5 rounded-2xl bg-cream-soft px-3 py-2 text-[13px] leading-[1.7] ${BORDER} before:absolute before:-top-[7px] before:left-5 before:size-3 before:rotate-45 before:border-t-2 before:border-l-2 before:border-ink before:bg-cream-soft before:content-[''] ${done ? "opacity-45" : ""}`}
        >
          <span className={`mr-1.5 text-tomato ${HEADING}`}>tips</span>
          {tip}
        </p>
      )}
      {diagram !== null && (
        <StepDiagram
          diagram={diagram}
          className={`mx-3.5 mb-3.5 transition-opacity ${done ? "opacity-45" : ""}`}
        />
      )}
    </li>
  );
}
