// 仕様: docs/specs/screens.md#料理の詳細
// 「いっしょに作るなら」に初めに出す相手の選び方。

/** 初めに出す相手の数 */
export const PAIR_COUNT = 3;

/**
 * 初めに出す相手を無作為に選び、残りと分ける。どちらの中も、渡した並び（相手の新しい順）のまま。
 * 相手が決まった数以下なら、全部を初めに出す。
 * random は 0 以上 1 未満の数を返す関数（Math.random）
 */
export function pickPairs<T>(
  pairs: readonly T[],
  random: () => number,
): { picked: T[]; rest: T[] } {
  const picked: T[] = [];
  const rest: T[] = [];
  pairs.forEach((pair, index) => {
    // 「あと選ぶ数 ÷ まだ見ていない数」の割合で選ぶと、どの相手も同じ割合で選ばれ、並びも変わらない
    const left = pairs.length - index;
    const isPicked = random() * left < PAIR_COUNT - picked.length;
    (isPicked ? picked : rest).push(pair);
  });
  return { picked, rest };
}
