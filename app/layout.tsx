import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Jumpa's face, variable 100-900, so every weight comes from the one file.
const geist = localFont({
  src: "./fonts/Geist-Variable.woff2",
  variable: "--font-geist",
  display: "swap",
});

// Kept for code blocks in chat markdown.
const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Jumpa Autopilot",
  description:
    "A chat-first money agent that saves and pays within limits enforced on QoreChain, signed with post-quantum keys.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
