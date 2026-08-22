"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

export default function CGUPage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1 min-h-[calc(100vh-72px)] py-12 px-4">
        <div className="container max-w-3xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-gray-200/80">
          <Link href="/" className="inline-flex items-center text-orange-500 hover:text-orange-600 mb-8 font-medium no-underline">
            <ArrowLeft size={16} className="mr-2" /> Retour à l'accueil
          </Link>
          
          <h1 className="text-3xl font-bold text-[#1A1730] mb-8" style={{ fontFamily: "var(--font-syne)" }}>
            Conditions Générales d'Utilisation (CGU)
          </h1>
          
          <div className="space-y-6 text-gray-600 leading-relaxed">
            <p><em>Dernière mise à jour : Juillet 2026</em></p>
            
            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>1. Objet</h2>
            <p>
              Les présentes Conditions Générales d'Utilisation ont pour objet de définir les modalités de mise à disposition des services du site Vendam, ci-après nommé "le Service", et les conditions d'utilisation du Service par l'Utilisateur.
            </p>
            
            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>2. Accès au site</h2>
            <p>
              Le Service est accessible gratuitement à tout Utilisateur disposant d'un accès à internet. Tous les frais supportés par l'Utilisateur pour accéder au service (matériel informatique, logiciels, connexion Internet, etc.) sont à sa charge. Vendam est une marketplace qui met en relation des vendeurs professionnels (Commerçants) et des acheteurs (Clients).
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>3. Engagements des vendeurs</h2>
            <p>
              Tout vendeur créant une boutique sur Vendam s'engage à :
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Fournir des informations exactes sur son identité et ses produits.</li>
              <li>Respecter les lois en vigueur au Burkina Faso et dans l'espace UEMOA concernant la vente à distance.</li>
              <li>Honorer les commandes reçues et respecter les délais de livraison annoncés.</li>
            </ul>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>4. Commissions et paiements</h2>
            <p>
              L'utilisation de la plateforme est soumise à des frais selon le plan choisi (Gratuit : 15% de commission par vente / Premium : 15 000 FCFA par mois et 10% de commission par vente). Les paiements sont sécurisés et gérés via nos partenaires (Mobile Money, Cartes bancaires).
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>5. Propriété intellectuelle</h2>
            <p>
              Les marques, logos, signes et tout autre contenu du site font l'objet d'une protection par le Code de la propriété intellectuelle et plus particulièrement par le droit d'auteur.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
