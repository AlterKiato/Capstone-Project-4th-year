import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./fonts/fallbacks.css";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { THEME_COLORS, THEME_INITIALIZATION } from "@/lib/theme";

const manrope = localFont({
  src: "./fonts/manrope-variable.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-manrope",
  display: "swap",
  adjustFontFallback: false, // Retain the existing Google-loader metrics in fallbacks.css.
  fallback: ["Manrope Metric Fallback", "Arial", "Helvetica", "sans-serif"],
});

const sourceSerif = localFont({
  src: "./fonts/source-serif-4-variable.woff2",
  variable: "--font-source-serif",
  style: "normal",
  weight: "200 900",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Source Serif Metric Fallback", "Georgia", "Times New Roman", "serif"],
  preload: false,
});

export const metadata: Metadata = {
  title: "ThesiSHS AI",
  description: "Research management, adviser review, and an approved research repository for Senior High School.",
  applicationName: "ThesiSHS AI",
  appleWebApp: { capable: true, title: "ThesiSHS AI", statusBarStyle: "default" },
  icons: {
    apple: { url: "/icons/thesishs-apple-180.png?v=3", sizes: "180x180", type: "image/png" },
  },
};

export const viewport: Viewport = {
  themeColor: THEME_COLORS.light,
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${manrope.variable} ${sourceSerif.variable} h-full antialiased`}
      // The previous Google request exposed weight only, holding Source Serif's opsz at 20.
      style={{ fontOpticalSizing: "none" }}
    >
      <head><script dangerouslySetInnerHTML={{ __html: THEME_INITIALIZATION }} /></head>
      <body className="min-h-full flex flex-col"><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
