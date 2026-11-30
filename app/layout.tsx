import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Nutri Track",
  description: "A cute calorie, macro, water and weight tracker",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fff6ef" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="a" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
