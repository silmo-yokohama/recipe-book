"use client";
// 仕様: docs/specs/screens.md#レシピ
// 人前の切り替えと、それに合わせた材料と作り方。人前と手順の済みの印は、ここで持って 2 つの欄に渡す。
import { useState } from "react";
import { BASE_SERVINGS, formatAmount, SERVING_OPTIONS } from "@/domain/amount";
import {
  groupByStage,
  ingredientGroups,
  numberSteps,
  showsPhaseName,
  type NumberedPhase,
} from "@/domain/phases";
import type { Ingredient, Phase } from "@/domain/recipe";
import { ingredientsByNumber, renderStep } from "@/domain/steps";
import { HappyPotIcon } from "./icons";
import { NumberDot } from "./NumberDot";
import { Pill } from "./Pill";
import { StepCard } from "./StepCard";
import { BORDER, HEADING } from "./styles";
import { ToggleChip } from "./ToggleChip";

/** 大きな区切りの中の、小さな区切り（1 つの作業）の見出し */
function PhaseHeading({ color, children }: { color: string; children: string }) {
  return (
    <h4 className="mt-3.5 mb-0 flex items-center gap-2 text-[15px] font-bold">
      <span
        aria-hidden="true"
        className={`h-4 w-2 shrink-0 rounded-full ${BORDER}`}
        style={{ backgroundColor: color }}
      />
      {children}
    </h4>
  );
}

/** 材料の欄。人前に合わせた分量を、区切りごとに出す */
function IngredientsSection({ phases, servings }: { phases: readonly Phase[]; servings: number }) {
  return (
    <section
      className={`mx-4 mt-6.5 rounded-[26px] bg-white px-4 pt-5 pb-4 shadow-pop-4 ${BORDER}`}
    >
      <h2 className={`m-0 text-xl ${HEADING}`}>
        材料 <span className="font-sans text-sm font-bold text-muted">{servings}人分</span>
      </h2>
      {ingredientGroups(phases).map((stage) => (
        <div key={stage.name} className="mt-4">
          <Pill as="h3" color={stage.color}>
            {stage.name}
          </Pill>
          {stage.phases.map((phase, phaseIndex) => (
            <div key={phaseIndex}>
              {showsPhaseName(stage, phase) && (
                <PhaseHeading color={stage.color}>{phase.name}</PhaseHeading>
              )}
              <ul className="m-0 list-none p-0">
                {phase.ingredients.map((ingredient) => (
                  <li
                    key={ingredient.no}
                    className="flex min-h-10 items-center gap-2.5 border-b-2 border-dotted border-crumb"
                  >
                    <NumberDot color={stage.color} size="sm">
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
        </div>
      ))}
    </section>
  );
}

/** 作り方の欄。手順をタップすると済みの印が付く */
function StepsSection({
  phases,
  ingredients,
  servings,
  doneSteps,
  onToggleStep,
}: {
  phases: readonly NumberedPhase[];
  ingredients: ReadonlyMap<number, Ingredient>;
  servings: number;
  doneSteps: ReadonlySet<number>;
  onToggleStep: (number: number) => void;
}) {
  return (
    <section className="mx-4 mt-8">
      <h2 className={`mx-1 my-0 text-xl ${HEADING}`}>作り方</h2>
      {groupByStage(phases).map((stage) => (
        <div key={stage.name} className="mt-4.5">
          <Pill as="h3" color={stage.color}>
            {stage.name}
          </Pill>
          {stage.phases.map((phase, phaseIndex) => (
            <div key={phaseIndex}>
              {showsPhaseName(stage, phase) && (
                <PhaseHeading color={stage.color}>{phase.name}</PhaseHeading>
              )}
              <ol className="mt-2.5 mb-0 flex list-none flex-col gap-3 p-0">
                {phase.steps.map((step) => (
                  <StepCard
                    key={step.number}
                    number={step.number}
                    color={stage.color}
                    segments={renderStep(step.text, ingredients, servings)}
                    tip={step.tip}
                    diagram={step.diagram}
                    done={doneSteps.has(step.number)}
                    onToggle={() => onToggleStep(step.number)}
                  />
                ))}
              </ol>
            </div>
          ))}
        </div>
      ))}
      <div className="mt-4.5 flex items-center justify-center gap-2.5">
        <HappyPotIcon />
        <span className={`-rotate-3 text-[22px] ${HEADING}`}>できあがり！</span>
      </div>
    </section>
  );
}

export function RecipeHowTo({ title, phases }: { title: string; phases: readonly Phase[] }) {
  const [servings, setServings] = useState<number>(BASE_SERVINGS);
  // 済みにした手順の番号。保存せず、ページを開き直すと消える
  const [doneSteps, setDoneSteps] = useState<ReadonlySet<number>>(new Set());
  const toggleStep = (number: number) =>
    setDoneSteps((current) => {
      const next = new Set(current);
      if (!next.delete(number)) next.add(number);
      return next;
    });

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

      <IngredientsSection phases={phases} servings={servings} />
      <StepsSection
        phases={numberSteps(phases)}
        ingredients={ingredientsByNumber(phases)}
        servings={servings}
        doneSteps={doneSteps}
        onToggleStep={toggleStep}
      />
    </>
  );
}
