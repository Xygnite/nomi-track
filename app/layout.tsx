import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Nunito } from "next/font/google";
import { currentUser } from "@/lib/session";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: "800" });

const userTheme = async () => (await currentUser())?.theme ?? DEFAULT_THEME;

// Icons come from scripts/make-icons.mjs. iOS keeps the icon from when the app was added to the home screen.
export async function generateMetadata(): Promise<Metadata> {
  const theme = await userTheme();
  return {
    title: "Nomi Track",
    description: "A cute calorie, macro, water and weight tracker",
    appleWebApp: { capable: true, title: "Nomi Track" },
    icons: { icon: `/icons/${theme}.svg`, apple: `/icons/${theme}-180.png` },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const theme = await userTheme();
  return { width: "device-width", initialScale: 1, themeColor: THEMES.find((t) => t.id === theme)?.bar };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={await userTheme()} className={`${nunito.variable} ${bricolage.variable}`}>
      <body>{children}</body>
    </html>
  );
}
