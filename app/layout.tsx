import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Outfit } from "next/font/google";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-syne", // Keeping the variable name so we don't have to rewrite all inline styles in the app
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vendam — La marketplace des entrepreneurs africains",
  description:
    "Vendam est la plateforme e-commerce dédiée aux commerçants du Burkina Faso et d'Afrique de l'Ouest. Créez votre boutique, gérez vos produits et vendez en ligne.",
  keywords: "marketplace Burkina Faso, e-commerce Afrique, boutique en ligne, commerçants africains, Vendam",
  openGraph: {
    title: "Vendam — La marketplace des entrepreneurs africains",
    description: "Créez votre boutique et vendez en ligne au Burkina Faso.",
    type: "website",
    locale: "fr_BF",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1, // Prevent zoom on input focus on iOS
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${jakartaSans.variable} ${outfit.variable} overflow-x-hidden`}>
      <body className="min-h-screen antialiased overflow-x-hidden">{children}</body>
    </html>
  );
}
