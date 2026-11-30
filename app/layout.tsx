import type { Metadata, Viewport } from "next";
import { Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { THEME_COLORS, THEME_INITIALIZATION } from "@/lib/theme";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
  fallback: ["Arial", "Helvetica", "sans-serif"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  style: "normal",
  weight: "variable",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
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
    >
      <head><script dangerouslySetInnerHTML={{ __html: THEME_INITIALIZATION }} /></head>
      <body className="min-h-full flex flex-col"><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
