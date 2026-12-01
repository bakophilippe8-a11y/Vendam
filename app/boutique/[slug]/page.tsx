"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Store, Star, MapPin, ShoppingBag, Phone, Mail, Award, ArrowLeft, Users, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatPrix, getCategorieLabel } from "@/lib/constants";
import PublicHeader from "@/components/layout/PublicHeader";

type Boutique = {
  id: string;
  nom: string;
  slug: string;
  logo_url: string | null;
  banniere_url: string | null;
  description: string | null;
  categorie: string;
  adresse: string | null;
  zone_livraison: string | null;
  est_verifiee: boolean;
  note_moyenne: number;
  nombre_avis: number;
  commercants: {
    telephone: string | null;
    email: string;
  };
};

type Produit = {
  id: string;
  titre: string;
  description: string;
  prix: number;
  prix_promo: number | null;
  photos: string[];
  stock: number;
};

type GaleriePhoto = {
  id: string;
  url_photo: string;
  legende: string | null;
};

export default function PublicBoutiquePage() {
  const { slug } = useParams();
  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const [produits, setProduits] = useState<Produit[]>([]);
  const [galerie, setGalerie] = useState<GaleriePhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"produits" | "galerie" | "infos">("produits");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subCount, setSubCount] = useState(0);
  const [subLoading, setSubLoading] = useState(false);

  const loadBoutiqueData = useCallback(async () => {
    const supabase = createClient();

    // 1. Fetch boutique details
    const { data: boutiqueData, error: boutiqueError } = await supabase
      .from("boutiques")
      .select(`
        id, nom, slug, logo_url, banniere_url, description, categorie, adresse, zone_livraison, est_verifiee, note_moyenne, nombre_avis,
        commercants:commercant_id (
          rccm,
          utilisateurs:utilisateur_id (telephone, email)
        )
      `)
      .eq("slug", slug)
      .eq("est_active", true)
      .single();

    if (boutiqueError || !boutiqueData) {
      setLoading(false);
      return;
    }

    const commercantObj: any = Array.isArray(boutiqueData.commercants) ? boutiqueData.commercants[0] : boutiqueData.commercants;
    const userObj: any = commercantObj ? (Array.isArray(commercantObj.utilisateurs) ? commercantObj.utilisateurs[0] : commercantObj.utilisateurs) : null;
    const mappedBoutique: Boutique = {
      id: boutiqueData.id,
      nom: boutiqueData.nom,
      slug: boutiqueData.slug ?? "",
      logo_url: boutiqueData.logo_url,
      banniere_url: boutiqueData.banniere_url,
      description: boutiqueData.description,
      categorie: boutiqueData.categorie,
      adresse: boutiqueData.adresse,
      zone_livraison: boutiqueData.zone_livraison,
      est_verifiee: boutiqueData.est_verifiee,
      note_moyenne: Number(boutiqueData.note_moyenne),
      nombre_avis: Number(boutiqueData.nombre_avis),
      commercants: {
        telephone: userObj?.telephone ?? null,
        email: userObj?.email ?? "",
      }
    };

    setBoutique(mappedBoutique);

    // Fetch subscriber count
    const { count: subscriberCount } = await supabase
      .from("abonnements_boutique")
      .select("*", { count: "exact", head: true })
      .eq("boutique_id", boutiqueData.id);
    setSubCount(subscriberCount || 0);

    // Check if current user is subscribed
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: sub } = await supabase
        .from("abonnements_boutique")
        .select("id")
        .eq("boutique_id", boutiqueData.id)
        .eq("utilisateur_id", user.id)
        .maybeSingle();
      setIsSubscribed(!!sub);
    }

    // 2. Fetch products
    const { data: productsData } = await supabase
      .from("produits")
      .select("id, titre, description, prix, prix_promo, photos, stock")
      .eq("boutique_id", boutiqueData.id)
      .eq("est_actif", true)
      .order("created_at", { ascending: false });

    setProduits((productsData as Produit[]) ?? []);

    // 3. Fetch gallery
    const { data: galleryData } = await supabase
      .from("galerie_boutique")
      .select("id, url_photo, legende")
      .eq("boutique_id", boutiqueData.id)
      .order("date_ajout", { ascending: false });

    setGalerie((galleryData as GaleriePhoto[]) ?? []);
    setLoading(false);
  }, [slug]);

  const handleSubscribe = async () => {
    if (!boutique) return;
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      window.location.href = `/login?redirect=/boutique/${slug}`;
      return;
    }

    setSubLoading(true);
    if (isSubscribed) {
      setIsSubscribed(false);
      setSubCount((c) => Math.max(0, c - 1));
      await supabase
        .from("abonnements_boutique")
        .delete()
        .eq("boutique_id", boutique.id)
        .eq("utilisateur_id", user.id);
    } else {
      setIsSubscribed(true);
      setSubCount((c) => c + 1);
      await supabase
        .from("abonnements_boutique")
        .insert({ boutique_id: boutique.id, utilisateur_id: user.id });
    }
    setSubLoading(false);
  };

  useEffect(() => {
    if (slug) {
      loadBoutiqueData();
    }
  }, [slug, loadBoutiqueData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFBF8]">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 36, height: 36, borderWidth: 3 }} />
      </div>
    );
  }

  if (!boutique) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FFFBF8] p-4 text-center">
        <Store size={64} className="text-gray-300 mb-4" />
        <h1 className="text-2xl font-bold text-[#1A1730] mb-2" style={{ fontFamily: "var(--font-syne)" }}>Boutique introuvable</h1>
        <p className="text-gray-400 max-w-sm mb-6">Cette boutique n'existe pas ou a Ã©tÃ© dÃ©sactivÃ©e temporairement.</p>
        <Link href="/catalogue" className="btn btn-primary no-underline">Retour au catalogue</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-16">
      <PublicHeader />

      {/* Banner */}
      <div
        className="h-48 md:h-72 w-full relative"
        style={{
          background: boutique.banniere_url
            ? `url(${boutique.banniere_url}) center/cover`
            : `linear-gradient(135deg, var(--vendam-orange) 0%, var(--vendam-gold) 100%)`
        }}
      >
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Shop Info Card */}
      <div className="container -mt-16 md:-mt-24 relative z-10 mb-8">
        <div className="card p-6 md:p-8 bg-white shadow-xl border-0 flex flex-col md:flex-row gap-6 items-start">
          {/* Logo */}
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl border-4 border-white shadow-md bg-white overflow-hidden flex-shrink-0 flex items-center justify-center text-4xl">
            {boutique.logo_url ? (
              <img loading="lazy" decoding="async" src={boutique.logo_url} alt="" className="w-full h-full object-cover" />
            ) : "ðŸª"}
          </div>

          {/* Details */}
          <div className="flex-1 space-y-3 w-full">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-extrabold text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>
                  {boutique.nom}
                </h1>
                {boutique.est_verifiee && (
                  <span className="badge badge-green text-xs">âœ“ Boutique VÃ©rifiÃ©e</span>
                )}
                <span className="badge badge-orange text-xs">{getCategorieLabel(boutique.categorie)}</span>
              </div>

              {/* Bouton S'abonner interactif connectÃ© Ã  la base rÃ©elle */}
              <button
                onClick={handleSubscribe}
                disabled={subLoading}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 cursor-pointer shadow-sm ${
                  isSubscribed
                    ? "bg-gray-100 text-gray-700 hover:bg-red-50 hover:text-red-600 border border-gray-200"
                    : "bg-[#E8541A] text-white hover:bg-orange-600 active:scale-95"
                }`}
              >
                {isSubscribed ? <Check size={16} /> : <Users size={16} />}
                <span>{isSubscribed ? "AbonnÃ©(e)" : "S'abonner"}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${isSubscribed ? "bg-gray-200 text-gray-700" : "bg-white/20 text-white"}`}>
                  {subCount}
                </span>
              </button>
            </div>

            <p className="text-gray-500 text-sm md:text-base leading-relaxed max-w-2xl">
              {boutique.description || "Bienvenue dans notre boutique ! Retrouvez nos produits de qualitÃ© en vente directe."}
            </p>

            <div className="flex flex-wrap gap-4 text-xs text-gray-400 font-semibold pt-1">
              {boutique.adresse && (
                <div className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-orange-500" />
                  {boutique.adresse}
                </div>
              )}
              {boutique.note_moyenne > 0 && (
                <div className="flex items-center gap-1">
                  <Star size={14} className="text-yellow-400 fill-yellow-400" />
                  <span className="text-gray-700">{boutique.note_moyenne.toFixed(1)}</span>
                  <span>({boutique.nombre_avis} avis)</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="container">
        <div className="flex border-b border-gray-200 mb-8">
          <button
            onClick={() => setActiveTab("produits")}
            className={`px-6 py-3 font-bold text-sm border-b-2 transition-all ${
              activeTab === "produits"
                ? "border-orange-500 text-orange-500"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            Produits ({produits.length})
          </button>
          <button
            onClick={() => setActiveTab("galerie")}
            className={`px-6 py-3 font-bold text-sm border-b-2 transition-all ${
              activeTab === "galerie"
                ? "border-orange-500 text-orange-500"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            Galerie ({galerie.length})
          </button>
          <button
            onClick={() => setActiveTab("infos")}
            className={`px-6 py-3 font-bold text-sm border-b-2 transition-all ${
              activeTab === "infos"
                ? "border-orange-500 text-orange-500"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            Ã€ propos & Contact
          </button>
        </div>

        {/* â”€â”€ Tab: PRODUITS â”€â”€ */}
        {activeTab === "produits" && (
          <div>
            {produits.length === 0 ? (
              <div className="card p-12 text-center">
                <ShoppingBag size={48} className="text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-[#1A1730] mb-1" style={{ fontFamily: "var(--font-syne)" }}>Aucun produit en ligne</h3>
                <p className="text-gray-400 text-sm">Cette boutique n'a pas encore de produits en vente.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                {produits.map((prod) => (
                  <Link
                    key={prod.id}
                    href={`/boutique/${boutique.slug}/produit/${prod.id}`}
                    className="product-card no-underline block"
                  >
                    <div className="h-52 bg-gray-100 relative overflow-hidden">
                      {prod.photos[0] ? (
                        <img loading="lazy" decoding="async" src={prod.photos[0]} alt={prod.titre} className="w-full h-full object-cover transition-transform hover:scale-105 duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl">ðŸ“¦</div>
                      )}
                      {prod.prix_promo && (
                        <span className="absolute top-2 left-2 badge badge-orange text-xs">Promo</span>
                      )}
                    </div>
                    <div className="product-card-body">
                      <div className="product-card-title">{prod.titre}</div>
                      <div className="product-card-price mt-2">
                        <span className="price-main">{formatPrix(prod.prix_promo ?? prod.prix)}</span>
                        {prod.prix_promo && <span className="price-promo">{formatPrix(prod.prix)}</span>}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* â”€â”€ Tab: GALERIE â”€â”€ */}
        {activeTab === "galerie" && (
          <div>
            {galerie.length === 0 ? (
              <div className="card p-12 text-center">
                <div className="text-4xl mb-3">ðŸ–¼ï¸</div>
                <h3 className="text-lg font-bold text-[#1A1730] mb-1" style={{ fontFamily: "var(--font-syne)" }}>Galerie vide</h3>
                <p className="text-gray-400 text-sm">Le commerÃ§ant n'a pas encore ajoutÃ© de photos libres de son atelier ou magasin.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {galerie.map((img) => (
                  <div key={img.id} className="card overflow-hidden group relative">
                    <img loading="lazy" decoding="async" src={img.url_photo} alt="" className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105" />
                    {img.legende && (
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 p-2 text-white text-xs backdrop-blur-sm truncate">
                        {img.legende}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* â”€â”€ Tab: INFOS â”€â”€ */}
        {activeTab === "infos" && (
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div className="card p-6">
                <h3 className="font-bold text-lg text-[#1A1730] mb-4" style={{ fontFamily: "var(--font-syne)" }}>
                  Description de l'activitÃ©
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                  {boutique.description || "Aucune description dÃ©taillÃ©e fournie."}
                </p>
              </div>

              {boutique.zone_livraison && (
                <div className="card p-6">
                  <h3 className="font-bold text-lg text-[#1A1730] mb-3" style={{ fontFamily: "var(--font-syne)" }}>
                    Zones & Conditions de livraison
                  </h3>
                  <p className="text-gray-600 text-sm">{boutique.zone_livraison}</p>
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="card p-6 border-2 border-orange-50 bg-orange-50/20">
                <h3 className="font-bold text-[#1A1730] mb-4" style={{ fontFamily: "var(--font-syne)" }}>
                  Contact direct
                </h3>
                <ul className="space-y-4 text-sm font-semibold">
                  {boutique.commercants.telephone && (
                    <li className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
                        <Phone size={16} />
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">TÃ©lÃ©phone</div>
                        <a href={`tel:${boutique.commercants.telephone}`} className="text-[#1A1730] hover:text-orange-500 no-underline">
                          {boutique.commercants.telephone}
                        </a>
                      </div>
                    </li>
                  )}
                  <li className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
                      <Mail size={16} />
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">Adresse email</div>
                      <a href={`mailto:${boutique.commercants.email}`} className="text-[#1A1730] hover:text-orange-500 no-underline">
                        {boutique.commercants.email}
                      </a>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="card p-6 flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-green-500/10 text-green-500 flex items-center justify-center flex-shrink-0">
                  <Award size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#1A1730] mb-1" style={{ fontFamily: "var(--font-syne)" }}>
                    Garantie Vendam
                  </h4>
                  <p className="text-gray-400 text-xs leading-relaxed">
                    Les transactions sur Vendam sont sÃ©curisÃ©es. Les avis des clients sont 100% vÃ©rifiÃ©s et rÃ©els.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
