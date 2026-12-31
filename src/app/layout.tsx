import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "TRADING WITH INSOMNIA — Phân tích XAU/USD, Forex & Hàng hóa với Gemini AI",
  description:
    "Ứng dụng phân tích XAU/USD, EUR/USD, GBP/USD, BTC/USD và Dầu thô giao diện xanh Navy nền trắng hiện đại, hỗ trợ chế độ Sáng/Tối, tối ưu điện thoại và tích hợp Gemini AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans selection:bg-[#1D4ED8]/20">
        {children}
      </body>
    </html>
  );
}
