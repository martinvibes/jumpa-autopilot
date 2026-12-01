import localFont from "next/font/local";

// Plus Jakarta Sans for the marketing copy and Inter for the FAQ, scoped to the landing's `<main>`.
export const jakarta = localFont({
  src: "./fonts/PlusJakartaSans-Variable.woff2",
  variable: "--font-plus-jakarta-sans",
  weight: "200 800",
  display: "swap",
});

export const inter = localFont({
  src: "./fonts/Inter-Variable.woff2",
  variable: "--font-inter-sans",
  weight: "100 900",
  display: "swap",
});
