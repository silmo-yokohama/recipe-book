"use client";
// 仕様: docs/specs/screens.md#レシピ
// 人前の切り替えと、それに合わせた材料と作り方。
import { useState } from "react";
import { BASE_SERVINGS, formatAmount, SERVING_OPTIONS } from "@/domain/amount";
import { numberSteps, phaseColor } from "@/domain/phases";
import type { Phase } from "@/domain/recipe";
import { ingredientsByNumber, renderStep } from "@/domain/steps";
import { HappyPotIcon } from "./icons";
import { Pill } from "./Pill";
import { BORDER, HEADING } from "./styles";
import { ToggleChip } from "./ToggleChip";

/** フェーズの色の丸に番号を書く */
function NumberDot({
  color,
  size,
  children,
}: {
  color: string;
  size: "sm" | "lg";
  children: number;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${BORDER} ${size === "sm" ? "size-6 text-[11px] font-bold" : `size-8.5 text-base ${HEADING}`}`}
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}

export function RecipeHowTo({ title, phases }: { title: string; phases: readonly Phase[] }) {
  const [servings, setServings] = useState<number>(BASE_SERVINGS);
  const ingredients = ingredientsByNumber(phases);
  const numbered = numberSteps(phases);

  return (
    <>
      <header className="flex flex-col gap-4 px-5">
        <h1 className={`m-0 text-2xl leading-[1.35] ${HEADING}`}>{title}</h1>
        <div className="flex flex-col gap-2.5">
          <div role="group" aria-label="何人分" className="grid grid-cols-4 gap-2">
            {SERVING_OPTIONS.map((option) => (
              <ToggleChip
                key={option}
                pressed={servings === option}
                pressedColor="var(--color-mustard)"
                onClick={() => setServings(option)}
                shape="h-12 rounded-2xl text-[15px]"
              >
                {option}人分
              </ToggleChip>
            ))}
          </div>
          {servings !== BASE_SERVINGS && (
            <p
              className={`m-0 -rotate-1 self-start rounded-xl bg-cream-soft px-3 py-1 text-[13px] font-bold ${BORDER}`}
            >
              加熱時間は {BASE_SERVINGS} 人分の目安です
            </p>
          )}
        </div>
      </header>

      <section
        className={`mx-4 mt-6.5 rounded-[26px] bg-white px-4 pt-5 pb-4 shadow-pop-4 ${BORDER}`}
      >
        <h2 className={`m-0 text-xl ${HEADING}`}>
          材料 <span className="font-sans text-sm font-bold text-muted">{servings}人分</span>
        </h2>
        {phases.map((phase, index) => (
          <div key={index} className="mt-4">
            <Pill as="h3" color={phaseColor(index)}>
              {phase.name}
            </Pill>
            <ul className="m-0 list-none p-0">
              {phase.ingredients.map((ingredient) => (
                <li
                  key={ingredient.no}
                  className="flex min-h-10 items-center gap-2.5 border-b-2 border-dotted border-crumb"
                >
                  <NumberDot color={phaseColor(index)} size="sm">
                    {ingredient.no}
                  </NumberDot>
                  <span className="min-w-0 flex-1 leading-[1.4]">{ingredient.name}</span>
                  <span className={`shrink-0 tabular-nums ${HEADING}`}>
                    {formatAmount(ingredient, servings)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mx-4 mt-8">
        <h2 className={`mx-1 my-0 text-xl ${HEADING}`}>作り方</h2>
        {numbered.map((phase, index) => (
          <div key={index} className="mt-4.5">
            <Pill as="h3" color={phaseColor(index)}>
              {phase.name}
            </Pill>
            <ol className="mt-2.5 mb-0 flex list-none flex-col gap-3 p-0">
              {phase.steps.map((step) => (
                <li
                  key={step.number}
                  className={`flex gap-3 rounded-[20px] bg-white p-3.5 ${BORDER}`}
                >
                  <NumberDot color={phaseColor(index)} size="lg">
                    {step.number}
                  </NumberDot>
                  <p className="m-0 min-w-0 flex-1 leading-[1.85]">
                    {renderStep(step.text, ingredients, servings).map((segment, segmentIndex) =>
                      segment.kind === "ingredient" ? (
                        <span
                          key={segmentIndex}
                          className="bg-[linear-gradient(transparent_55%,var(--color-butter)_55%)] font-bold"
                        >
                          {segment.text}
                        </span>
                      ) : (
                        segment.text
                      ),
                    )}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <div className="mt-4.5 flex items-center justify-center gap-2.5">
          <HappyPotIcon />
          <span className={`-rotate-3 text-[22px] ${HEADING}`}>できあがり！</span>
        </div>
      </section>
    </>
  );
}
