import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
});

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "GrandGPT — GTA VI & Series AI Companion",
  description:
    "Smart AI chatbot for GTA 6 (Leonida & Vice City) and classic GTA titles with live internet search, YouTube video guides, and image analysis.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GrandGPT",
  },
  icons: {
    icon: "/icon?size=192",
    apple: "/icon?size=180",
  },
};

export const viewport: Viewport = {
  themeColor: "#090514",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bebasNeue.variable} ${jakartaSans.variable} dark`}
    >
      <body className="min-h-screen bg-[#090514] text-white antialiased selection:bg-[#FF2E93] selection:text-white">
        {children}
      </body>
    </html>
  );
}
