// 仕様: docs/specs/screens.md#ページの住所
import Link from "next/link";
import { BackIcon } from "./icons";

/** 画面の上の、前の画面へもどるリンク。right には右端に並べるものを渡す */
export function BackLink({
  href,
  children,
  right,
}: {
  href: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <nav className="flex h-15 items-center justify-between px-3">
      <Link
        href={href}
        className="flex h-11 shrink-0 items-center gap-0.5 px-2 text-sm font-bold whitespace-nowrap"
      >
        <BackIcon />
        {children}
      </Link>
      {right}
    </nav>
  );
}
