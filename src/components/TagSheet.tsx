"use client";
// 仕様: docs/specs/screens.md#一覧
// タグを選ぶ画面。一覧の「タグ」ボタンで、下からせり上がる。外側を押すか Esc で閉じる。
import { useEffect, useLayoutEffect, useRef } from "react";
import type { TagGroup } from "@/domain/tags";
import { BORDER, HEADING, PRESSABLE, SMALL_CHIP_SHAPE } from "./styles";
import { ToggleChip } from "./ToggleChip";

export function TagSheet({
  open,
  groups,
  picked,
  matchCount,
  onToggle,
  onClear,
  onClose,
}: {
  open: boolean;
  groups: readonly TagGroup[];
  picked: readonly string[];
  /** 今の絞り込みで出る料理の数 */
  matchCount: number;
  onToggle: (name: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  // 一覧のページは離れても隠れて残る。開いたまま離れたら閉じて、隠れた画面に modal を残さない
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="tag-sheet-title"
      onClose={onClose}
      onClick={(event) => {
        // 枠の外（背景）を押したら閉じる
        if (event.target === event.currentTarget) onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] border-x-0 border-t-2 border-b-0 border-ink bg-paper p-0 text-ink backdrop:bg-ink/45"
    >
      <section className="flex flex-col gap-4 px-5 pt-3 pb-6">
        <div className="h-1.25 w-11 self-center rounded-[3px] bg-crumb" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h2 id="tag-sheet-title" className={`m-0 text-xl ${HEADING}`}>
            タグでしぼる
          </h2>
          <button
            type="button"
            onClick={onClear}
            disabled={picked.length === 0}
            className="h-11 px-1 text-sm font-bold text-muted underline disabled:opacity-40"
          >
            すべて外す
          </button>
        </div>
        {groups.map((group) => (
          <div
            key={group.kind}
            role="group"
            aria-label={group.label}
            className="flex flex-col gap-1.5"
          >
            <span className="text-[13px] font-bold text-muted" aria-hidden="true">
              {group.label}
            </span>
            <div className="flex flex-wrap gap-2">
              {group.names.map((name) => (
                <ToggleChip
                  key={name}
                  pressed={picked.includes(name)}
                  pressedColor="var(--color-mustard)"
                  onClick={() => onToggle(name)}
                  shape={SMALL_CHIP_SHAPE}
                  restShadow="shadow-pop-2"
                >
                  {name}
                </ToggleChip>
              ))}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={onClose}
          className={`h-13 rounded-[26px] bg-tomato text-base font-bold text-white shadow-pop-3 ${BORDER} ${PRESSABLE}`}
        >
          {matchCount}品を見る
        </button>
      </section>
    </dialog>
  );
}
