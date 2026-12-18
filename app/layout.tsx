import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", weight: ["400", "500", "600"] });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: "3-day holiday planner",
  description: "Plan a 3-day, 2-night holiday: compare hotels, build an itinerary with restaurants, and track bookings.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-SG" className={`${inter.variable} ${sora.variable}`}>
      <body>{children}</body>
    </html>
  );
}
