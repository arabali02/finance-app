import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Golos_Text } from "next/font/google";
import "./globals.css";

const golos = Golos_Text({ variable: "--font-golos", subsets: ["latin", "cyrillic"] });
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin", "cyrillic"], weight: ["500", "600"] });

export const metadata: Metadata = {
  title: "Касса — учёт KEMEL и JARYQ",
  description: "Учёт финансов магазинов и личного бюджета",
  applicationName: "Касса",
  manifest: "/manifest.webmanifest",
  // на экране «Домой» iPhone открывается как приложение, без панелей Safari
  appleWebApp: { capable: true, title: "Касса", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // контент под закруглёнными краями iPhone; отступы задаём через env(safe-area-inset-*)
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eceef1" },
    { media: "(prefers-color-scheme: dark)", color: "#0c111d" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className={`${golos.variable} ${cormorant.variable} antialiased`}>{children}</body>
    </html>
  );
}
