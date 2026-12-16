// 仕様: docs/specs/screens.md#レシピ
// 変更履歴。点線の縦の線に、記録を新しい順に並べ、いちばん下に登録した日を置く。
import { historyEntries, type HistoryEntry } from "@/domain/history";
import type { Recipe } from "@/domain/recipe";
import { HEADING } from "./styles";

/** 線の上の丸の色。いちばん新しい記録、それより前の記録、登録 */
const MARK_COLORS: Record<HistoryEntry["mark"], string> = {
  latest: "bg-tomato",
  past: "bg-mustard",
  created: "bg-white",
};

export function ChangeHistory({ recipe }: { recipe: Pick<Recipe, "changes" | "createdAt"> }) {
  return (
    <section className="mx-5 mt-8.5">
      <h2 className={`mt-0 mb-3.5 text-lg ${HEADING}`}>変更履歴</h2>
      <ol className="m-0 ml-2 flex list-none flex-col gap-5 border-l-3 border-dashed border-ink p-0 pl-5">
        {historyEntries(recipe).map((entry, index) => (
          <li key={index} className="relative">
            <span
              aria-hidden="true"
              className={`absolute top-[3px] -left-8 size-5 rounded-full border-2 border-ink ${MARK_COLORS[entry.mark]}`}
            />
            <span className={HEADING}>{entry.date}</span>
            {entry.mark === "created" && <p className="mt-0.5 mb-0">登録</p>}
            {entry.feedback !== null && <p className="mt-0.5 mb-0">{entry.feedback}</p>}
            {entry.adjustments !== null && (
              <p className="mt-0.5 mb-0 text-sm text-ink-soft">調整：{entry.adjustments}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
