"use client";
// 仕様: docs/specs/screens.md#料理のコピー
import { useEffect, useState } from "react";
import { dishCopyText } from "@/domain/copy";
import { CheckIcon, CopyIcon } from "./icons";
import { BADGE_SHAPE, PRESSABLE } from "./styles";

type Status = "idle" | "copied" | "failed";

const LABEL: Record<Status, string> = {
  idle: "コピー",
  copied: "コピーしました",
  failed: "コピーできませんでした",
};

/** 写せた、写せなかったを出しておく長さ。過ぎたら「コピー」に戻す */
const RESULT_MS = 2000;

/** 上のバーの右に置く、料理名と開いているページの住所をクリップボードに写すボタン。path はそのページの住所 */
export function CopyDishButton({ title, path }: { title: string; path: string }) {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), RESULT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      // クリップボードの書き込みは https のページでしか使えない。使えないときも失敗として出す
      await navigator.clipboard.writeText(
        dishCopyText({ title, path, origin: window.location.origin }),
      );
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={status === "idle" ? "料理名とこのページの住所をコピー" : undefined}
      className={`gap-1.5 bg-white text-ink shadow-pop-2 ${BADGE_SHAPE} ${PRESSABLE}`}
    >
      {status === "copied" ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
      <span aria-live="polite">{LABEL[status]}</span>
    </button>
  );
}
