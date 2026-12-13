"use client";
// 仕様: docs/specs/data.md#閲覧数
import { useEffect, useRef } from "react";
import { countRecipeView } from "@/data/views";

/** 料理の詳細を開いたら、閲覧数を 1 足す。画面には何も出さない */
export function ViewCounter({ recipeId }: { recipeId: string }) {
  // 開発のときは Strict Mode が effect を 2 回動かすので、同じ表示のうちに 2 回数えないよう覚えておく。
  // ref は Strict Mode の 2 回目でも残り、ページを開き直せば作り直される
  const countedId = useRef<string | null>(null);
  useEffect(() => {
    if (countedId.current === recipeId) return;
    countedId.current = recipeId;
    // 数えられなくても料理は読めるので、失敗は画面に出さない
    countRecipeView(recipeId).catch(() => {});
  }, [recipeId]);
  return null;
}
