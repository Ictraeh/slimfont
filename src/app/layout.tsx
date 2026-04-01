import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "@fontsource/cal-sans/latin-400.css";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const siteTitle = "Font File Compressor";
const siteDescription =
  "Compress TTF and OTF font files online: subset glyphs you need, remove the rest, and download a smaller WOFF2 for websites. Free, private—runs in your browser.";

export const metadata: Metadata = {
  title: {
    default: `${siteTitle} | Reduce TTF & OTF Size, Export WOFF2`,
    template: `%s | ${siteTitle}`,
  },
  description: siteDescription,
  keywords: [
    "font file compressor",
    "compress font",
    "subset font",
    "reduce font file size",
    "TTF to WOFF2",
    "OTF to WOFF2",
    "font subsetting",
    "smaller web fonts",
    "WOFF2 generator",
    "TrueType OpenType compress",
  ],
  openGraph: {
    title: `${siteTitle} — Smaller fonts for the web`,
    description: siteDescription,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
