"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ProduitForm } from "../page";
import { ArrowLeft, PackagePlus } from "lucide-react";
import Link from "next/link";

export default function NouveauProduitPage() {
  const router = useRouter();
  const [boutiqueId, setBoutiqueId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: commercant } = await supabase
        .from("commercants")
        .select("id")
        .eq("utilisateur_id", user.id)
        .single();

      if (commercant) {
        const { data: bout } = await supabase
          .from("boutiques")
          .select("id")
          .eq("commercant_id", commercant.id)
          .single();

        if (bout) {
          setBoutiqueId(bout.id);
        }
      }
      setLoading(false);
    }
    init();
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 36, height: 36, borderWidth: 3 }} />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="border-b border-gray-200/60 pb-6 flex items-center justify-between">
        <div>
          <Link href="/dashboard/produits" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-orange-600 font-semibold mb-2 no-underline">
            <ArrowLeft size={16} /> Retour à mes produits
          </Link>
          <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl font-extrabold text-[#1A1730] tracking-tight flex items-center gap-3 mt-1">
            <PackagePlus className="text-orange-500" size={32} />
            Ajouter un nouveau produit
          </h1>
          <p className="text-gray-500 text-base mt-1.5">
            Remplissez les informations ci-dessous pour mettre votre article en vente sur votre boutique Vendam
          </p>
        </div>
      </div>

      {boutiqueId ? (
        <ProduitForm
          boutiqueId={boutiqueId}
          onSuccess={() => router.push("/dashboard/produits")}
          onCancel={() => router.push("/dashboard/produits")}
        />
      ) : (
        <div className="alert alert-error">
          Vous devez d'abord configurer une boutique avant d'ajouter des produits.
        </div>
      )}
    </div>
  );
}
