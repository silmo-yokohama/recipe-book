// 仕様: docs/specs/architecture.md#同じことを-2-か所に書かない
import type { Metadata } from "next";
import { M_PLUS_Rounded_1c, Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";

// 日本語の字は Google Fonts が細かく分けて配り、使う字の分だけ読み込まれる。
// subsets は先に読み込む（preload）分だけを決めるもので、英数字だけを指す
const heading = M_PLUS_Rounded_1c({
  weight: ["500", "800"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-m-plus-rounded",
});

const body = Zen_Maru_Gothic({
  weight: ["500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-zen-maru-gothic",
});

export const metadata: Metadata = {
  title: { default: "recipe-book", template: "%s | recipe-book" },
  description: "自分用のレシピのノート",
  // 誰でも開けるが、検索には出さない
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`h-full antialiased ${heading.variable} ${body.variable}`}>
      <body className="flex min-h-full flex-col">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
