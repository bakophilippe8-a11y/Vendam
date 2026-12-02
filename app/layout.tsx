import type { Metadata } from "next";
import "./globals.css";
import JsonLd from "@/components/seo/JsonLd";
import PwaRegister from "@/components/ui/PwaRegister";

// Les polices sont définies dans globals.css (pile système) pour éviter
// une dépendance réseau au moment du build avec next/font/google.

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
  // Pas de maximumScale : le zoom reste autorisé (accessibilité WCAG 1.4.4).
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="overflow-x-hidden">
      <body className="min-h-screen antialiased overflow-x-hidden">
        <JsonLd data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Vendam",
          url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://vendam.africa",
          description: "Marketplace e-commerce dédiée aux entrepreneurs africains.",
        }} />
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
