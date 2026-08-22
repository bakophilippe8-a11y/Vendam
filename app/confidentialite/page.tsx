"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

export default function ConfidentialitePage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1 min-h-[calc(100vh-72px)] py-12 px-4">
        <div className="container max-w-3xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-gray-200/80">
          <Link href="/" className="inline-flex items-center text-orange-500 hover:text-orange-600 mb-8 font-medium no-underline">
            <ArrowLeft size={16} className="mr-2" /> Retour à l'accueil
          </Link>
          
          <h1 className="text-3xl font-bold text-[#1A1730] mb-8" style={{ fontFamily: "var(--font-syne)" }}>
            Politique de Confidentialité
          </h1>
          
          <div className="space-y-6 text-gray-600 leading-relaxed">
            <p><em>Dernière mise à jour : Juillet 2026</em></p>
            
            <p>
              Chez Vendam, la protection de vos données personnelles est une priorité. Cette politique décrit comment nous collectons, utilisons et protégeons vos informations.
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>1. Données collectées</h2>
            <p>
              Nous collectons les données suivantes : informations d'identité (nom, prénom, numéro de téléphone, email), données de transaction, adresses de livraison, et données de navigation.
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>2. Utilisation des données</h2>
            <p>
              Vos données sont utilisées exclusivement pour le traitement des commandes, la gestion de votre compte, l'amélioration de nos services, et pour vous envoyer des communications pertinentes (suivi de commande, offres).
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>3. Partage des données</h2>
            <p>
              Les données des clients sont partagées avec les commerçants uniquement dans le cadre de la livraison d'une commande. Nous ne vendons jamais vos données à des tiers.
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>4. Sécurité</h2>
            <p>
              Nous mettons en œuvre toutes les mesures techniques pour protéger vos informations contre l'accès non autorisé. Les mots de passe et données de paiement sont chiffrés.
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>5. Vos droits</h2>
            <p>
              Vous disposez d'un droit d'accès, de rectification et de suppression de vos données. Vous pouvez exercer ce droit à tout moment depuis les paramètres de votre compte ou en nous contactant.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
