"use client";
// 仕様: docs/specs/data.md#閲覧数
import { useEffect } from "react";
import { countRecipeView, deviceId } from "@/data/views";

/** 料理の詳細を開いたら、閲覧数を 1 足す。画面には何も出さない */
export function ViewCounter({ recipeId }: { recipeId: string }) {
  useEffect(() => {
    // 数えられなくても料理は読めるので、失敗は画面に出さない。
    // 端末に ID を覚えられないとき（Cookie をすべて止めた設定など）も、例外を外へ出さない
    Promise.resolve()
      .then(() => countRecipeView(recipeId, deviceId(localStorage)))
      .catch(() => {});
  }, [recipeId]);
  return null;
}
