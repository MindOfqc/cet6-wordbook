import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "拾词 · 六级学习手帐",
  description: "收录你的六级单词、短语与表达，按记忆情况安排复习。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
