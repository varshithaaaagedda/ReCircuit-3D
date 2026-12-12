import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ReCircuit 3D — 3D X-Ray & E-Waste Salvage Triage",
  description:
    "AI-powered 3D PCB Digital Twin and E-Waste Salvage Triage built with Next.js, Three.js, and Gemini 3.8 Flash for Arbiter Hacks V1 (Rethinking Waste).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="h-full overflow-hidden bg-[#070B14] font-sans text-slate-100">
        {children}
      </body>
    </html>
  );
}
