import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "@/ui/Footer";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "ScoutLab: TFT scouting practice",
  description: "Scout seven TFT boards against the clock, then see what each miscount does to your odds.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <header className="header">
          <Link href="/" className="wordmark">
            ScoutLab
          </Link>
          <Link href="/report">Your report</Link>
        </header>
        {children}
        <Footer />
      </body>
    </html>
  );
}
