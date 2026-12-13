// 仕様: docs/specs/architecture.md#層の分け方
import { BORDER } from "./styles";

/**
 * 色の付いた小さな札。カテゴリー、更新した日、フェーズの名前に使う。
 * color は背景の色（var(--color-…) の形）
 */
export function Pill({
  color,
  inverted = false,
  as: Tag = "span",
  children,
}: {
  color: string;
  /** 濃い背景に白い字で出す */
  inverted?: boolean;
  as?: "span" | "h3";
  children: React.ReactNode;
}) {
  return (
    <Tag
      className={`m-0 inline-block rounded-xl px-3 py-0.5 text-[13px] font-bold ${BORDER} ${inverted ? "text-white" : ""}`}
      style={{ backgroundColor: color }}
    >
      {children}
    </Tag>
  );
}
