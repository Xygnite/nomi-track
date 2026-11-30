import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { currentUser } from "@/lib/session";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Nomi Track",
  description: "A cute calorie, macro, water and weight tracker",
  appleWebApp: { capable: true, title: "Nomi Track" },
};

const userTheme = async () => (await currentUser())?.theme ?? DEFAULT_THEME;

export async function generateViewport(): Promise<Viewport> {
  const theme = await userTheme();
  return { width: "device-width", initialScale: 1, themeColor: THEMES.find((t) => t.id === theme)?.bar };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={await userTheme()} className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
