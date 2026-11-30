import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "recipe-book",
  description: "自分用のレシピのノート",
  // 誰でも開けるが、検索には出さない
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
