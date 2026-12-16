"use client";
// 仕様: docs/specs/screens.md#一覧
// タグを選ぶ画面。一覧の「タグ」ボタンで、下からせり上がる。外側を押す、Esc、上のつまみを下へ引くと、下へ沈んで閉じる。
import { useEffect, useLayoutEffect, useRef, type PointerEvent } from "react";
import { releaseSpeed, sheetOffset, shouldCloseSheet } from "@/domain/sheet";
import type { TagGroup } from "@/domain/tags";
import { BORDER, HEADING, PRESSABLE, SMALL_CHIP_SHAPE } from "./styles";
import { ToggleChip } from "./ToggleChip";

/** 閉じるときに下へ沈む時間（ms） */
const CLOSE_MS = 220;
/** つまみを引いて離したのに閉じないとき、元の位置に戻る時間（ms） */
const SETTLE_MS = 180;

/** 動きを減らす設定の端末か */
function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 枠を今の位置から下へ沈め、後ろの幕を薄くしてから閉じる。
 * 動かさないときはすぐ閉じて null を返す。動かすときは、途中で止める関数を返す
 */
function slideClosed(element: HTMLDialogElement, onDone: () => void): (() => void) | null {
  if (prefersReducedMotion()) {
    element.close();
    // つまみで引いた位置を残すと、次に開いたときに枠がずれて出る
    element.style.transform = "";
    onDone();
    return null;
  }
  const options = { duration: CLOSE_MS, easing: "ease-in", fill: "forwards" } as const;
  const sheet = element.animate(
    [{ transform: element.style.transform || "translateY(0)" }, { transform: "translateY(100%)" }],
    options,
  );
  // 幕を薄くする動きは、::backdrop を動かせないブラウザでは省く（枠だけ沈む）
  let backdrop: Animation | null = null;
  try {
    backdrop = element.animate([{ opacity: 1 }, { opacity: 0 }], {
      ...options,
      pseudoElement: "::backdrop",
    });
  } catch {
    backdrop = null;
  }
  const stop = () => {
    sheet.cancel();
    backdrop?.cancel();
    element.style.transform = "";
  };
  sheet.onfinish = () => {
    element.close();
    stop();
    onDone();
  };
  return stop;
}

/** つまみを引いている途中の指。lastY、lastTime、speed は最後に動いたときの位置、時刻、下向きの速さ */
type Drag = { pointerId: number; startY: number; lastY: number; lastTime: number; speed: number };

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
  /** 下へ沈んでいる途中なら、それを止める関数 */
  const closing = useRef<(() => void) | null>(null);
  /** つまみを引いている途中の指の位置 */
  const drag = useRef<Drag | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open) {
      // 沈んでいる途中で開き直したら、沈むのをやめて元の位置に戻す
      closing.current?.();
      closing.current = null;
      if (!element.open) element.showModal();
    } else if (element.open && !closing.current) {
      closing.current = slideClosed(element, () => {
        closing.current = null;
      });
    }
  }, [open]);

  // 一覧のページは離れても隠れて残る。開いたまま離れたら閉じて、隠れた画面に modal を残さない
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => {
      closing.current?.();
      element?.close();
    };
  }, []);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      speed: 0,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    const element = dialog.current;
    if (!current || !element || current.pointerId !== event.pointerId) return;
    const elapsed = event.timeStamp - current.lastTime;
    if (elapsed > 0) current.speed = (event.clientY - current.lastY) / elapsed;
    current.lastY = event.clientY;
    current.lastTime = event.timeStamp;
    element.style.transform = `translateY(${sheetOffset(current.startY, event.clientY)}px)`;
  }

  /** 指を離したら、引いた量と速さで閉じるか戻すかを決める。指が取られたときは戻す */
  function endDrag(event: PointerEvent<HTMLDivElement>, canClose: boolean) {
    const current = drag.current;
    const element = dialog.current;
    if (!current || !element || current.pointerId !== event.pointerId) return;
    drag.current = null;
    const offset = sheetOffset(current.startY, event.clientY);
    const speed = releaseSpeed({
      lastSpeed: current.speed,
      lastMoveTime: current.lastTime,
      releaseTime: event.timeStamp,
    });
    if (canClose && shouldCloseSheet({ offset, height: element.offsetHeight, speed })) {
      onClose();
      return;
    }
    const from = element.style.transform;
    element.style.transform = "";
    if (offset > 0 && !prefersReducedMotion()) {
      element.animate([{ transform: from }, { transform: "translateY(0)" }], {
        duration: SETTLE_MS,
        easing: "ease-out",
      });
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="tag-sheet-title"
      onClose={onClose}
      onCancel={(event) => {
        // Esc ですぐ消さず、ほかの閉じ方と同じく下へ沈めてから閉じる
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // 枠の外（背景）を押したら閉じる
        if (event.target === event.currentTarget) onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] border-x-0 border-t-2 border-b-0 border-ink bg-paper p-0 text-ink backdrop:bg-ink/45 motion-safe:open:animate-sheet-up motion-safe:open:backdrop:animate-fade-in"
    >
      <section className="flex flex-col gap-4 px-5 pt-3 pb-6">
        {/* つまみ。下へ引くと閉じる。キーボードと読み上げでは Esc か「N品を見る」で閉じる */}
        <div
          aria-hidden="true"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={(event) => endDrag(event, true)}
          onPointerCancel={(event) => endDrag(event, false)}
          className="-mx-5 -mt-3 -mb-2 flex h-8 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
        >
          <div className="h-1.25 w-11 rounded-[3px] bg-crumb" />
        </div>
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
