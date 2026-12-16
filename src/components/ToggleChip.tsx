// 仕様: docs/specs/architecture.md#層の分け方
import { BORDER, PRESSABLE, PRESSED } from "./styles";

/** 選んでいないときの影 */
type RestShadow = "shadow-pop-2" | "shadow-pop-3";

/**
 * 札の形のボタンの見た目。選んでいるあいだは沈んだままにする。色は呼ぶ側で style に入れる。
 * shape は形と大きさのクラス（高さ、角の丸み、余白）
 */
export function chipClass(pressed: boolean, shape: string, restShadow: RestShadow): string {
  return `flex shrink-0 items-center justify-center gap-1.5 text-sm font-bold whitespace-nowrap text-ink ${BORDER} ${PRESSABLE} ${shape} ${pressed ? PRESSED : `bg-white ${restShadow}`}`;
}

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
  restShadow?: RestShadow;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={chipClass(pressed, shape, restShadow)}
      style={pressed ? { backgroundColor: pressedColor } : undefined}
    >
      {children}
    </button>
  );
}
