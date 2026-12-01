"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Megaphone, Loader2, Sparkles, MessageCircle,
  Play, Download, Share2, Smartphone, Monitor, TrendingUp, AlertCircle, CheckCircle2
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatPrix } from "@/lib/constants";

type Product = {
  id: string;
  titre: string;
  description: string;
  prix: number;
  prix_promo: number | null;
  photos: string[];
};

export default function MarketingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  // AI Content Generator states
  const [generating, setGenerating] = useState(false);
  const [slogan, setSlogan] = useState("Votre produit d'exception");
  const [whatsappMsg, setWhatsappMsg] = useState("");
  const [socialCaption, setSocialCaption] = useState("");
  const [bgColor, setBgColor] = useState("linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)");

  // Paid Ads states
  const [budget, setBudget] = useState("15000");
  const [platform, setPlatform] = useState("facebook");
  const [launchingAd, setLaunchingAd] = useState(false);
  const [adSuccess, setAdSuccess] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const loadProducts = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: com } = await supabase.from("commercants").select("id").eq("utilisateur_id", user.id).single();
    if (!com) return;

    const { data: bout } = await supabase.from("boutiques").select("id, est_verifiee").eq("commercant_id", com.id).single();
    if (bout) {
      if (bout.est_verifiee || (typeof window !== "undefined" && localStorage.getItem("vendam_premium") === "true")) {
        setIsPremium(true);
      }
      const { data: prods } = await supabase
        .from("produits")
        .select("id, titre, description, prix, prix_promo, photos")
        .eq("boutique_id", bout.id)
        .eq("est_actif", true);

      const items = (prods as Product[]) ?? [];
      setProducts(items);
      if (items.length > 0) {
        setSelectedProduct(items[0]);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProducts();
    if (typeof window !== "undefined") {
      setIsPremium(localStorage.getItem("vendam_premium") === "true");
    }
  }, [loadProducts]);

  const handleGenerateCampaign = async () => {
    if (!selectedProduct) return;
    setGenerating(true);

    try {
      const res = await fetch("/api/ia/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titre: selectedProduct.titre,
          description: selectedProduct.description,
          prix: selectedProduct.prix_promo ?? selectedProduct.prix,
        }),
      });

      const data = await res.json();
      if (data.slogan) setSlogan(data.slogan);
      if (data.whatsapp) setWhatsappMsg(data.whatsapp);
      if (data.social) setSocialCaption(data.social);
    } catch {
      alert("Erreur lors de la gÃ©nÃ©ration IA.");
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (selectedProduct) {
      handleGenerateCampaign();
    }
  }, [selectedProduct]);

  const handleLaunchAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(budget) < 15000) return;
    setLaunchingAd(true);
    
    try {
      const res = await fetch("/api/marketing/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plateforme: platform,
          produit_id: selectedProduct?.id,
          budget: budget,
          contenu_texte: socialCaption || slogan
        })
      });
      if (res.ok) {
        setAdSuccess(true);
        setTimeout(() => setAdSuccess(false), 4000);
      } else {
        alert("Erreur lors de l'enregistrement de la campagne");
      }
    } catch {
      alert("Erreur rÃ©seau");
    } finally {
      setLaunchingAd(false);
    }
  };

  const handlePublishOrganic = async () => {
    if (!selectedProduct) return;
    setPublishing(true);
    
    try {
      const res = await fetch("/api/marketing/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "post_texte",
          plateforme: "whatsapp",
          contenu_texte: whatsappMsg || slogan,
          produit_id: selectedProduct.id
        })
      });
      if (res.ok) {
        setPublishSuccess(true);
        setTimeout(() => setPublishSuccess(false), 4000);
      } else {
        alert("Erreur lors de la publication");
      }
    } catch {
      alert("Erreur rÃ©seau");
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 32, height: 32, borderWidth: 3 }} />
      </div>
    );
  }

  const GRADIENTS = [
    { name: "Orange Chaud", value: "linear-gradient(135deg, #E8541A 0%, #F5A623 100%)" },
    { name: "Violet Royal", value: "linear-gradient(135deg, #6366F1 0%, #A855F7 100%)" },
    { name: "FoncÃ© Minimal", value: "linear-gradient(135deg, #1E293B 0%, #0F172A 100%)" },
  ];

  const FRAIS_GESTION = Number(budget) * (isPremium ? 0.05 : 0.15);
  const TOTAL_AD = Number(budget) + FRAIS_GESTION;

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-16">
      <div className="border-b border-gray-200/60 pb-6">
        <div className="flex items-center gap-2 mb-2">
          {isPremium ? (
            <span className="badge badge-gold px-3 py-1 text-xs font-black tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm">
              <Sparkles size={14} /> Suite IA & Pubs VIP
            </span>
          ) : (
            <span className="badge badge-gray text-xs px-3 py-1 font-semibold">
              Plan Standard
            </span>
          )}
        </div>
        <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-4xl font-black text-[#1A1730] tracking-tight">
          Marketing & PublicitÃ©s IA
        </h1>
        <p className="text-gray-500 text-base md:text-lg mt-1.5">
          Boostez vos ventes avec nos outils de gÃ©nÃ©ration d'affiches IA Google Gemini et de diffusion sur rÃ©seaux sociaux
        </p>
      </div>

      {/* Bandeau de Statut IA (VIP vs Standard) */}
      {isPremium ? (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#1A1730] via-slate-900 to-[#1A1730] text-white border-2 border-amber-400/50 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/20 text-amber-300 flex items-center justify-center font-extrabold text-2xl flex-shrink-0 border border-amber-400/30 shadow-inner">
              ðŸ‘‘
            </div>
            <div>
              <div className="text-amber-400 font-extrabold text-xs tracking-wider uppercase flex items-center gap-1 mb-1">
                <Sparkles size={13} /> Moteur Google Gemini VIP DÃ©verrouillÃ©
              </div>
              <div className="text-white font-bold text-base md:text-lg" style={{ fontFamily: "var(--font-syne)" }}>
                GÃ©nÃ©ration illimitÃ©e â€¢ Frais publicitaires VIP rÃ©duits Ã  5%
              </div>
            </div>
          </div>
          <span className="badge badge-gold font-black text-xs px-4 py-2 uppercase tracking-wider shadow-sm flex-shrink-0">âœ“ Avantage VIP Actif</span>
        </div>
      ) : (
        <div className="p-6 rounded-3xl bg-orange-50 border border-orange-200 flex flex-col md:flex-row items-center justify-between gap-4 text-gray-800 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 text-orange-600 flex items-center justify-center text-2xl flex-shrink-0">
              ðŸ¤–
            </div>
            <div>
              <div className="text-orange-600 font-extrabold text-xs uppercase tracking-wider mb-0.5">Plan Standard (Mode restreint)</div>
              <div className="text-gray-900 font-bold text-base" style={{ fontFamily: "var(--font-syne)" }}>Passez Ã  Vendam Premium pour dÃ©bloquer la suite complÃ¨te IA Google Gemini et rÃ©duire vos frais !</div>
            </div>
          </div>
          <a href="/dashboard/premium" className="btn bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold px-6 py-3.5 rounded-2xl no-underline text-xs flex items-center gap-1.5 flex-shrink-0 shadow-md hover:scale-105 transition-all">
            <Sparkles size={15} /> <span>Passer VIP (15 000 FCFA)</span>
          </a>
        </div>
      )}

        {products.length === 0 ? (
          <div className="card p-16 text-center">
            <Megaphone size={48} className="text-gray-300 mx-auto mb-4" />
            <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730] mb-2">
              Ajoutez des produits pour lancer le marketing
            </h3>
            <p className="text-gray-400 mb-6 text-sm">
              Vous devez avoir au moins un produit actif dans votre boutique.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-8 items-start">
            
            {/* COLONNE 1 : ORGANIQUE */}
            <div className="space-y-6">
              <div className="card p-6 bg-white shadow-sm border-t-4 border-t-orange-500">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-[#1A1730] flex items-center gap-2" style={{ fontFamily: "var(--font-syne)" }}>
                    <Share2 size={20} className="text-orange-500" /> Organique (Inclus Premium)
                  </h2>
                  <span className="badge badge-orange">Gratuit</span>
                </div>

                <div className="space-y-6">
                  <div className="form-group mb-0">
                    <label className="form-label">Produit cible</label>
                    <select
                      className="form-input form-select"
                      value={selectedProduct?.id ?? ""}
                      onChange={(e) => {
                        const prod = products.find(p => p.id === e.target.value);
                        if (prod) setSelectedProduct(prod);
                      }}
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.titre}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={handleGenerateCampaign}
                    disabled={generating}
                    className="btn btn-primary w-full justify-center"
                  >
                    {generating ? (
                      <><Loader2 size={16} className="animate-spin" /> GÃ©nÃ©ration IA...</>
                    ) : (
                      <><Sparkles size={16} /> GÃ©nÃ©rer Affiche & Textes avec Gemini</>
                    )}
                  </button>

                  {/* Poster Preview */}
                  {selectedProduct && (
                    <div className="space-y-3">
                      <div className="flex gap-2 mb-3">
                        {GRADIENTS.map((g) => (
                          <button
                            key={g.name}
                            onClick={() => setBgColor(g.value)}
                            className={`w-6 h-6 rounded-full ${bgColor === g.value ? "ring-2 ring-offset-2 ring-orange-500" : ""}`}
                            style={{ background: g.value }}
                            title={g.name}
                          />
                        ))}
                      </div>
                      
                      <div className="w-full aspect-square rounded-2xl overflow-hidden relative p-6 flex flex-col justify-between shadow-inner" style={{ background: bgColor }}>
                        <div className="text-center my-auto px-2">
                          <h2 className="text-xl md:text-2xl font-extrabold text-white font-display leading-tight">
                            {slogan}
                          </h2>
                        </div>
                        <div className="w-32 h-32 bg-white/20 backdrop-blur-sm rounded-2xl mx-auto my-3 p-2">
                          {selectedProduct.photos[0] ? (
                            <img loading="lazy" decoding="async" src={selectedProduct.photos[0]} alt="" className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-4xl">ðŸ“¦</div>
                          )}
                        </div>
                        <div className="flex justify-between items-end text-white border-t border-white/20 pt-3">
                          <div className="text-sm font-bold truncate max-w-[60%]">{selectedProduct.titre}</div>
                          <div className="bg-white text-orange-600 font-extrabold px-2 py-1 rounded-lg text-sm">
                            {formatPrix(selectedProduct.prix_promo ?? selectedProduct.prix)}
                          </div>
                        </div>
                      </div>
                      <button className="btn btn-ghost w-full justify-center text-sm"><Download size={14} /> TÃ©lÃ©charger l'affiche</button>
                    </div>
                  )}

                  {/* Textes IA */}
                  <div className="space-y-4 pt-4 border-t border-gray-100">
                    <div>
                      <label className="form-label flex justify-between">
                        <span><MessageCircle size={14} className="inline mr-1" /> WhatsApp</span>
                      </label>
                      <textarea
                        className="form-input text-xs"
                        rows={3}
                        value={whatsappMsg}
                        onChange={(e) => setWhatsappMsg(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label flex justify-between">
                        <span><Share2 size={14} className="inline mr-1" /> Facebook / TikTok</span>
                      </label>
                      <textarea
                        className="form-input text-xs"
                        rows={3}
                        value={socialCaption}
                        onChange={(e) => setSocialCaption(e.target.value)}
                      />
                    </div>
                  </div>

                  <button 
                    onClick={handlePublishOrganic}
                    disabled={publishing}
                    className="btn btn-dark w-full justify-center"
                  >
                    {publishing ? <><Loader2 size={16} className="animate-spin" /> Publication...</> : "Publier automatiquement sur mes rÃ©seaux"}
                  </button>

                  {publishSuccess && (
                    <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm flex items-center justify-center gap-2 font-medium">
                      <CheckCircle2 size={16} />
                      Publication enregistrÃ©e avec succÃ¨s !
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* COLONNE 2 : SPONSORISÃ‰ */}
            <div className="space-y-6">
              <div className="card p-6 bg-white shadow-sm border-t-4 border-t-blue-500">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-[#1A1730] flex items-center gap-2" style={{ fontFamily: "var(--font-syne)" }}>
                    <TrendingUp size={20} className="text-blue-500" /> PublicitÃ© SponsorisÃ©e
                  </h2>
                  <span className="badge badge-blue bg-blue-50 text-blue-700 border border-blue-200">Mode Test</span>
                </div>

                <div className="bg-blue-50/50 border border-blue-100 p-3 rounded-xl mb-6">
                  <p className="text-xs text-blue-600 font-semibold flex gap-2">
                    <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                    Mode simulation actif. Tant que votre API Meta n'est pas branchÃ©e (Phase 8), les campagnes sont enregistrÃ©es en brouillon et aucun dÃ©bit rÃ©el ne sera effectuÃ©.
                  </p>
                </div>

                <p className="text-sm text-gray-500 mb-6">
                  Boostez la visibilitÃ© de <strong>{selectedProduct?.titre}</strong> en lanÃ§ant une campagne test sponsorisÃ©e.
                </p>

                <form onSubmit={handleLaunchAd} className="space-y-5">
                  <div>
                    <label className="form-label">Plateforme de diffusion</label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className={`flex items-center justify-center p-3 border rounded-xl cursor-pointer transition-all ${platform === 'facebook' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                        <input type="radio" name="platform" checked={platform === 'facebook'} onChange={() => setPlatform('facebook')} className="hidden" />
                        <span className="font-bold text-sm text-blue-700">Facebook & Insta</span>
                      </label>
                      <label className={`flex items-center justify-center p-3 border rounded-xl cursor-pointer transition-all ${platform === 'tiktok' ? 'border-black bg-gray-100' : 'border-gray-200'}`}>
                        <input type="radio" name="platform" checked={platform === 'tiktok'} onChange={() => setPlatform('tiktok')} className="hidden" />
                        <span className="font-bold text-sm text-black">TikTok Ads</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Budget publicitaire (FCFA)</label>
                    <input
                      type="number"
                      min={15000}
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="form-input text-lg font-bold text-center"
                    />
                    <p className="text-xs text-gray-400 mt-2 flex items-center justify-center gap-1">
                      <AlertCircle size={12} /> Minimum 15 000 FCFA
                    </p>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                    <div className="flex justify-between text-sm mb-2 text-gray-600">
                      <span>Budget de diffusion</span>
                      <span className="font-medium">{formatPrix(Number(budget) || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm mb-2 text-gray-600">
                      <span>Frais de gestion Vendam (15%)</span>
                      <span className="font-medium">{formatPrix(FRAIS_GESTION || 0)}</span>
                    </div>
                    <div className="border-t border-gray-200 pt-3 mt-3 flex justify-between font-bold text-lg">
                      <span>Total Ã  payer</span>
                      <span className="text-[#1A1730]">{formatPrix(TOTAL_AD || 0)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={launchingAd || Number(budget) < 15000}
                    className="btn btn-primary w-full justify-center text-base py-3"
                    style={{ background: "linear-gradient(135deg, #2563EB, #4F46E5)", border: "none" }}
                  >
                    {launchingAd ? <><Loader2 size={18} className="animate-spin mr-2" /> PrÃ©paration...</> : "Lancer la campagne publicitaire"}
                  </button>

                  {adSuccess && (
                    <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm flex items-center justify-center gap-2 font-medium">
                      <CheckCircle2 size={16} />
                      Test de campagne soumis en brouillon avec succÃ¨s !
                    </div>
                  )}
                </form>
              </div>
            </div>

          </div>
        )}
    </div>
  );
}
