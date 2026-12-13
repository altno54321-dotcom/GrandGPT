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
  title: "GrandGPT",
  description:
    "AI companion for GTA VI and the Grand Theft Auto series with live web search, video guides, and screenshot analysis.",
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
  themeColor: "#0A0A0F",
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
      <body className="min-h-screen bg-[#0A0A0F] text-zinc-100 antialiased selection:bg-rose-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
