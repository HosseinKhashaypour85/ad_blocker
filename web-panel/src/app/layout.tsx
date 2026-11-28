import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù† | Ø³Ø§Ù…Ø§Ù†Ù‡ Ù¾Ø§ÛŒØ´ Ùˆ Ú©Ù†ØªØ±Ù„ Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ ØªØ¨Ù„ÛŒØºØ§ØªÛŒ Ú©Ø´ÙˆØ±",
  description:
    "Ú©Ù†Ø³ÙˆÙ„ Ù¾Ø§ÛŒØ´ Ù…ØªÙ…Ø±Ú©Ø²ØŒ Ø±Ø§Ø³ØªÛŒâ€ŒØ¢Ø²Ù…Ø§ÛŒÛŒ ØªØ®Ù„ÙØ§Øª Ù¾ÛŒØ§Ù…Ú©ÛŒ Ùˆ Ù…Ø¯ÛŒØ±ÛŒØª ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} h-full antialiased`}>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-background text-on-surface font-sans persian-nums">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

