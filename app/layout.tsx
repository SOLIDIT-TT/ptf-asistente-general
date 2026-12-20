import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, Geist_Mono, Caveat } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { ThemeInitScript } from "./theme-init-script";

// Texto general
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

// Títulos (serif con carácter: es lo que le da el tono "cuaderno")
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SOLID IT — Sistema de Gestión",
  description: "Asistente general SOLID IT",
  applicationName: "SOLID IT",
  // iOS ignora buena parte del manifest: estos metadatos son los que usa
  // Safari para "Agregar a pantalla de inicio".
  appleWebApp: {
    capable: true,
    title: "SOLID IT",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f1e7" },
    { media: "(prefers-color-scheme: dark)", color: "#171513" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${dmSans.variable} ${fraunces.variable} ${geistMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <head>
        <ThemeInitScript />
      </head>
      <body className="flex h-dvh flex-col overflow-hidden bg-paper font-sans text-ink transition-colors duration-300">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}