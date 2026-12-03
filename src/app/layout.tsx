import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solfard — バンドルーム",
  description: "楽譜と音源をひとつのルームで共有しよう。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
