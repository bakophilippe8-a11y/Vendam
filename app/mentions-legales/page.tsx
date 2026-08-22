"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

export default function MentionsLegalesPage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1 min-h-[calc(100vh-72px)] py-12 px-4">
        <div className="container max-w-3xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-gray-200/80">
          <Link href="/" className="inline-flex items-center text-orange-500 hover:text-orange-600 mb-8 font-medium no-underline">
            <ArrowLeft size={16} className="mr-2" /> Retour à l'accueil
          </Link>
          
          <h1 className="text-3xl font-bold text-[#1A1730] mb-8" style={{ fontFamily: "var(--font-syne)" }}>
            Mentions Légales
          </h1>
          
          <div className="space-y-6 text-gray-600 leading-relaxed">
            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>1. Éditeur du site</h2>
            <p>
              Le site Vendam est édité par la société Vendam SAS, immatriculée au Registre du Commerce et du Crédit Mobilier (RCCM) du Burkina Faso.<br />
              <strong>Siège social :</strong> Ouagadougou, Burkina Faso.<br />
              <strong>Contact email :</strong> contact@vendam.africa
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>2. Hébergement</h2>
            <p>
              L'hébergement de la plateforme est assuré par Vercel Inc. et les bases de données par Supabase Inc., garantissant une disponibilité et une sécurité optimales de vos données.
            </p>

            <h2 className="text-xl font-bold text-[#1A1730] mt-8 mb-4" style={{ fontFamily: "var(--font-syne)" }}>3. Rôle de l'éditeur</h2>
            <p>
              Vendam agit en tant qu'intermédiaire technique. Les produits présentés sur la plateforme sont vendus par des commerçants indépendants qui sont seuls responsables de leurs offres, de la facturation et des modalités de livraison.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
