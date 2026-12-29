"use client";
// 仕様: docs/specs/screens.md#料理の詳細
// 「いっしょに作るなら」の相手が多いときの並び。開くたびに無作為に選んだ相手を出し、残りはボタンで足す。
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { PAIR_COUNT, pickPairs } from "@/domain/pairs";
import type { PairedRecipe } from "@/domain/recipe";
import { PairCard } from "./PairCard";
import { HEADING, PILL_BUTTON_SHAPE } from "./styles";

const subscribeNothing = () => () => {};

export function RandomPairs({ pairs }: { pairs: PairedRecipe[] }) {
  // ページは組み立てのときに書き出すので、組み立てたときの顔ぶれに固まらないよう、端末に来てから選ぶ
  const onDevice = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  // 前に開いたページは隠して残してあり、そのまま出すと同じ顔ぶれになる。リンクで開き直したら選び直し、
  // ブラウザの戻るで戻ったときは、さっき見た料理が消えないよう前の顔ぶれのままにする。この番号がちょうどそう変わる
  const { bfcacheId } = useRouter();

  if (!onDevice) {
    // 選ぶ前に別の顔ぶれが見えてから入れ替わらないよう、見えない札で場所だけ取っておく
    return (
      <div aria-hidden="true" className="invisible flex flex-col gap-3">
        {pairs.slice(0, PAIR_COUNT).map((pair) => (
          <PairCard key={pair.id} pair={pair} />
        ))}
      </div>
    );
  }
  return <PickedPairs key={bfcacheId} pairs={pairs} />;
}

/** 選んだ相手と、残りを足すボタン。選び直すときは key を変えて作り直す */
function PickedPairs({ pairs }: { pairs: PairedRecipe[] }) {
  const [{ picked, rest }] = useState(() => pickPairs(pairs, Math.random));
  const [showsRest, setShowsRest] = useState(false);

  return (
    <>
      {[...picked, ...(showsRest ? rest : [])].map((pair) => (
        <PairCard key={pair.id} pair={pair} />
      ))}
      {!showsRest && (
        <button
          type="button"
          onClick={() => setShowsRest(true)}
          className={`mx-auto mt-1 bg-white px-6 text-[17px] text-ink ${PILL_BUTTON_SHAPE} ${HEADING}`}
        >
          ほか{rest.length}品を見る
        </button>
      )}
    </>
  );
}
