// 仕様: docs/specs/screens.md#料理の詳細
import { PAIR_COUNT } from "@/domain/pairs";
import type { PairedRecipe } from "@/domain/recipe";
import { PairCard } from "./PairCard";
import { RandomPairs } from "./RandomPairs";
import { HEADING } from "./styles";

/** 料理の詳細の、合わせやすい料理へのリンク */
export function PairedRecipes({ pairs }: { pairs: PairedRecipe[] }) {
  return (
    <section className="mx-4 mt-7.5 flex flex-col gap-3">
      <h2 className={`mx-1 my-0 text-xl ${HEADING}`}>いっしょに作るなら</h2>
      {pairs.length > PAIR_COUNT ? (
        <RandomPairs pairs={pairs} />
      ) : (
        pairs.map((pair) => <PairCard key={pair.id} pair={pair} />)
      )}
    </section>
  );
}
