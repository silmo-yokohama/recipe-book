// 仕様: docs/specs/screens.md#レシピ
import type { SourceChange } from "@/domain/recipe";
import { BORDER, HEADING } from "./styles";

/** 元のレシピから変えたところ。変えたところがなければ何も出さない */
export function SourceChanges({ changes }: { changes: readonly SourceChange[] }) {
  if (changes.length === 0) return null;
  return (
    <section
      className={`mx-4 mt-8.5 flex flex-col gap-3 rounded-[26px] bg-ice px-4 py-5 ${BORDER}`}
    >
      <h2 className={`m-0 text-lg ${HEADING}`}>元のレシピから変えたところ</h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {changes.map((change, index) => (
          <li key={index} className={`flex flex-col gap-1.5 rounded-2xl bg-white p-3 ${BORDER}`}>
            <span className="font-bold">{change.what}</span>
            <span className="text-sm text-ink-soft">{change.why}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
