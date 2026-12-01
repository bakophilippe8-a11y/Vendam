"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, User, MapPin, Calendar, ShieldCheck, 
  Store, ShoppingBag, Heart, Loader2, CheckCircle2 
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function PublicUserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params?.id as string;

  const [userData, setUserData] = useState<{
    nom_complet: string | null;
    photo_profil: string | null;
    ville: string | null;
    pays: string | null;
    role: string;
    created_at: string;
  } | null>(null);

  const [boutique, setBoutique] = useState<{ nom: string; slug: string; logo_url: string | null } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      if (!userId) return;
      const supabase = createClient();
      
      const { data: user } = await supabase
        .from("utilisateurs")
        .select("nom_complet, photo_profil, ville, pays, role, created_at")
        .eq("id", userId)
        .maybeSingle();

      if (user) {
        setUserData(user);

        // Si l'utilisateur est commerÃ§ant, charger sa boutique
        if (user.role === "commercant") {
          const { data: com } = await supabase
            .from("commercants")
            .select("id")
            .eq("utilisateur_id", userId)
            .maybeSingle();

          if (com) {
            const { data: bout } = await supabase
              .from("boutiques")
              .select("nom, slug, logo_url")
              .eq("commercant_id", com.id)
              .maybeSingle();
            if (bout) setBoutique(bout);
          }
        }
      }
      setLoading(false);
    }
    loadProfile();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <Loader2 className="animate-spin text-orange-600" size={36} />
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 mb-4">
          <User size={32} />
        </div>
        <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-2xl font-bold text-[#1A1730] mb-2">
          Utilisateur introuvable
        </h1>
        <p className="text-gray-500 mb-6 max-w-sm">
          Ce profil n'existe pas ou a Ã©tÃ© dÃ©sactivÃ©.
        </p>
        <button
          onClick={() => router.back()}
          className="btn btn-primary px-6 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
        >
          Retour
        </button>
      </div>
    );
  }

  const memberDate = userData.created_at
    ? new Date(userData.created_at).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })
    : "RÃ©cemment";

  return (
    <div className="min-h-screen bg-[#F5F5F7] py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Bouton retour */}
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-gray-900 transition-colors cursor-pointer bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-200"
        >
          <ArrowLeft size={16} /> Retour
        </button>

        {/* Carte de profil */}
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-200 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-orange-500/5" />

          <div className="relative pt-6">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-full mx-auto border-4 border-white shadow-md overflow-hidden bg-orange-100 flex items-center justify-center text-3xl font-black text-orange-700">
              {userData.photo_profil ? (
                <img loading="lazy" decoding="async" src={userData.photo_profil} alt="" className="w-full h-full object-cover" />
              ) : (
                (userData.nom_complet?.[0] || "U").toUpperCase()
              )}
            </div>

            {/* Nom & RÃ´le */}
            <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-2xl font-black text-[#1A1730] mt-4">
              {userData.nom_complet || "Utilisateur Vendam"}
            </h1>

            <div className="flex items-center justify-center gap-2 mt-2">
              <span className={`text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
                userData.role === "commercant" 
                  ? "bg-orange-100 text-orange-700 border border-orange-200" 
                  : "bg-blue-100 text-blue-700 border border-blue-200"
              }`}>
                {userData.role === "commercant" ? "ðŸª CommerÃ§ant" : "ðŸ›’ Client Acheteur"}
              </span>
              <span className="text-xs px-3 py-1 rounded-full bg-green-50 text-green-700 border border-green-200 font-semibold inline-flex items-center gap-1">
                <CheckCircle2 size={12} /> VÃ©rifiÃ©
              </span>
            </div>

            {/* DÃ©tails : Ville & Date d'inscription */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500 mt-6 pt-6 border-t border-gray-100">
              <div className="flex items-center gap-1.5">
                <MapPin size={16} className="text-orange-600" />
                <span>{userData.ville || "Ouagadougou"}, {userData.pays || "Burkina Faso"}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar size={16} className="text-orange-600" />
                <span>Membre depuis {memberDate}</span>
              </div>
            </div>

            {/* Si commerÃ§ant : lien vers sa boutique */}
            {boutique && (
              <div className="mt-8 p-4 rounded-2xl bg-orange-50/60 border border-orange-200 flex items-center justify-between gap-4 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white border border-orange-200 flex items-center justify-center text-xl overflow-hidden flex-shrink-0">
                    {boutique.logo_url ? <img loading="lazy" decoding="async" src={boutique.logo_url} alt="" className="w-full h-full object-cover" /> : "ðŸª"}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#1A1730]">{boutique.nom}</h3>
                    <p className="text-xs text-gray-500">Boutique officielle sur Vendam</p>
                  </div>
                </div>
                <Link
                  href={`/boutique/${boutique.slug}`}
                  className="btn btn-primary px-4 py-2 rounded-xl text-xs font-bold no-underline whitespace-nowrap shadow-sm"
                >
                  Visiter la boutique
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
