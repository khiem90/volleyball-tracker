import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

// The text face, and its extra condensed cut for the numerals on the cards.
// Both are variable fonts, so every weight is one file.
const sofia = Sofia_Sans({
  variable: "--font-sofia",
  subsets: ["latin"],
});
const sofiaCondensed = Sofia_Sans_Extra_Condensed({
  variable: "--font-sofia-condensed",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tournament Tracker - Manage Your Competitions",
  description: "A flexible tournament management app. Track scores, manage teams, and organize competitions for any sport.",
  keywords: ["tournament", "score", "tracker", "sports", "competition", "bracket"],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    // White status bar text over the page, which is dark teal behind it.
    statusBarStyle: "black-translucent",
    title: "Tournaments",
  },
  icons: {
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

// Cover fit lets the page run under the notch and the home indicator; the
// shell and the scoring page pad themselves clear of both with the
// safe-area insets. The theme color is the ground token's value, the table the
// top bar stands on, and public/manifest.json says the same.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0d6466",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The fonts' variables go on <html> because the stylesheet's theme reads them
  // on :root. On <body> they are one element too low and no screen gets the faces.
  return (
    <html lang="en" className={`${sofia.variable} ${sofiaCondensed.variable}`}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
