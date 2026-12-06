import type { Metadata, Viewport } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import { RegisterSW } from "@/components/RegisterSW";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://peacehomerental.com"),
  title: {
    default: "Peace Home Rental — Homes for rent",
    template: "%s · Peace Home Rental",
  },
  description:
    "Peace Home Rental, run by Peggy Howard in Palestine, Texas. Browse homes, apply, book a showing, and pay rent in writing.",
  applicationName: "Peace Home Rental",
  appleWebApp: {
    capable: true,
    title: "Peace Home",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "Peace Home Rental",
    description: "Homes for rent with clear terms, written answers, and online applications.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
    type: "website",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/icon-180.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#1B3A34",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${sourceSans.variable} ${sourceSerif.variable} antialiased`}>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
