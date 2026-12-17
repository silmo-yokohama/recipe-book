"use client";
// 仕様: docs/specs/screens.md#料理のコピー
import { useEffect, useRef, useState } from "react";
import { dishCopyText } from "@/domain/copy";
import { CheckIcon, CopyIcon } from "./icons";
import { BAR_BADGE_SHAPE, PRESSABLE } from "./styles";

type Status = "idle" | "copied" | "failed";

const LABEL: Record<Status, string> = {
  idle: "コピー",
  copied: "コピーしました",
  failed: "コピー失敗",
};

/** 写せた、写せなかったを出しておく長さ。過ぎたら「コピー」に戻す */
const RESULT_MS = 2000;

/**
 * 上のバーの右に置く、料理名と開いているページの住所をクリップボードに写すボタン。path はそのページの住所。
 * 幅は、いちばん長い「コピーしました」が入る幅で決めておき、文が変わっても上のバーの並びを動かさない
 */
export function CopyDishButton({ title, path }: { title: string; path: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  /** 結果を出し、押すたびに 2 秒を数え直す */
  function show(next: Exclude<Status, "idle">) {
    setStatus(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), RESULT_MS);
  }

  async function copy() {
    try {
      // クリップボードの書き込みは https のページでしか使えない。使えないときも失敗として出す
      await navigator.clipboard.writeText(
        dishCopyText({ title, path, origin: window.location.origin }),
      );
      show("copied");
    } catch {
      show("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={status === "idle" ? "料理名とこのページの住所をコピー" : undefined}
      className={`min-w-33.75 shrink-0 justify-center gap-1 bg-white whitespace-nowrap text-ink shadow-pop-2 ${BAR_BADGE_SHAPE} ${PRESSABLE}`}
    >
      {status === "copied" ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
      <span aria-live="polite">{LABEL[status]}</span>
    </button>
  );
}
