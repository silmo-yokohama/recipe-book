// 仕様: docs/specs/screens.md#レシピ
// フェーズの色の丸。材料と手順の番号や、済みの印を中に書く。
import type { ReactNode } from "react";
import { BORDER, HEADING } from "./styles";

export function NumberDot({
  color,
  size,
  className = "",
  children,
}: {
  color: string;
  size: "sm" | "lg";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${BORDER} ${size === "sm" ? "size-6 text-[11px] font-bold" : `size-8.5 text-base ${HEADING}`} ${className}`}
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}
