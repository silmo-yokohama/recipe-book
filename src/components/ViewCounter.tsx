"use client";
// 仕様: docs/specs/data.md#閲覧数
import { useEffect } from "react";
import { countRecipeView } from "@/data/views";

/** 料理の詳細を見せたら、閲覧数を 1 足す。画面には何も出さない */
export function ViewCounter({ recipeId }: { recipeId: string }) {
  useEffect(() => {
    // 開発のときは Strict Mode が effect を「動かす → 片付け → 動かす」と続けて動かす。
    // 呼ぶのを次の番に回し、片付けで取り消すと、1 回だけ数える。
    // 一度離れて戻ってきたとき（cacheComponents では隠したページをまた見せる）は、effect がもう一度動くので数える
    const timer = setTimeout(() => {
      // 数えられなくても料理は読めるので、失敗は画面に出さない
      countRecipeView(recipeId).catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, [recipeId]);
  return null;
}
