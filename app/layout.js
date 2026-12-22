import { JetBrains_Mono, Pixelify_Sans, Press_Start_2P } from "next/font/google";
import "./globals.css";

const pixelFont = Press_Start_2P({
  variable: "--font-pixel",
  subsets: ["latin", "cyrillic"],
  weight: "400",
});

const displayFont = Pixelify_Sans({
  variable: "--font-display",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const monoFont = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "700"],
});

export const metadata = {
  title: "RESONANCE // 8-BIT MUSIC DECK",
  description:
    "Пиксельный музыкальный плеер с вращающейся виниловой обложкой и лучшими музыкальными API: Audius, Deezer, iTunes, Live Radio и LRCLIB.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body
        className={`${pixelFont.variable} ${displayFont.variable} ${monoFont.variable}`}
      >
        {children}
      </body>
    </html>
  );
}
