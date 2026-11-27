import type { Metadata } from "next";
import {
  Hind_Siliguri,
  Inter,
  Amiri,
  Noto_Sans_Bengali,
  Geist_Mono,
} from "next/font/google";

import "./globals.css";

// Primary Bengali font
const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// English font
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Arabic font
const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

// Bengali fallback font
const notoSansBengali = Noto_Sans_Bengali({
  variable: "--font-noto-sans-bengali",
  subsets: ["bengali"],
  display: "swap",
  preload: false,
});

// Monospace font
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// Website metadata
export const metadata: Metadata = {
  title: "খালাছির বাড়ি উন্নয়নমূলক সংগঠন",
  description:
    "সংগঠনের উন্নয়নমূলক কার্যক্রম, দান, আয়-ব্যয়ের স্বচ্ছ হিসাব এবং সামাজিক সেবার তথ্য জানুন।",
};

// Application root layout
export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="bn"
      className={`
        ${hindSiliguri.variable}
        ${inter.variable}
        ${amiri.variable}
        ${notoSansBengali.variable}
        ${geistMono.variable}
        h-full antialiased
      `}
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}