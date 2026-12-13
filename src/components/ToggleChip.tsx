// 仕様: docs/specs/architecture.md#層の分け方
import { BORDER, PRESSABLE, PRESSED } from "./styles";

/**
 * 押すと選んだ状態になるボタン。選んでいるあいだは沈んだまま、pressedColor の色になる。
 * shape は形と大きさのクラス（高さ、角の丸み、余白）
 */
export function ToggleChip({
  pressed,
  pressedColor,
  onClick,
  shape,
  restShadow = "shadow-pop-3",
  children,
}: {
  pressed: boolean;
  pressedColor: string;
  onClick: () => void;
  shape: string;
  /** 選んでいないときの影 */
  restShadow?: "shadow-pop-2" | "shadow-pop-3";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex shrink-0 items-center justify-center gap-1.5 text-sm font-bold whitespace-nowrap text-ink ${BORDER} ${PRESSABLE} ${shape} ${pressed ? PRESSED : `bg-white ${restShadow}`}`}
      style={pressed ? { backgroundColor: pressedColor } : undefined}
    >
      {children}
    </button>
  );
}
