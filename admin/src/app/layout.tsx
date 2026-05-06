import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "拾光引擎 - 管理后台",
  description: "拾光引擎管理后台",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
