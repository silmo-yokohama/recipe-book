"use client";
// 仕様: docs/specs/screens.md#トップ
import { useEffect } from "react";
import { recordRecentRecipe } from "./useRecentRecipes";

/** 料理の詳細を見せたら、トップの「最近見たレシピ」のために端末に残す。画面には何も出さない */
export function RecentRecorder({ recipeId }: { recipeId: string }) {
  useEffect(() => {
    recordRecentRecipe(recipeId);
  }, [recipeId]);
  return null;
}
