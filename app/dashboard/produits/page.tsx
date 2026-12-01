"use client";

import { useState, useEffect, useRef } from "react";
import {
  Plus, Loader2, Trash2, Edit3, Eye, EyeOff,
  Image as ImageIcon, Sparkles, RefreshCw, Package
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatPrix } from "@/lib/constants";

export type Produit = {
  id: string;
  boutique_id: string;
  titre: string;
  description: string;
  prix: number;
  prix_promo: number | null;
  stock: number;
  photos: string[];
  est_actif: boolean;
  created_at: string;
};

// â”€â”€â”€ Formulaire ajout/Ã©dition produit â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function ProduitForm({
  boutiqueId,
  produitEdite,
  onSuccess,
  onCancel,
}: {
  boutiqueId: string;
  produitEdite?: Produit;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [titre, setTitre] = useState(produitEdite?.titre ?? "");
  const [description, setDescription] = useState(produitEdite?.description ?? "");
  const [prix, setPrix] = useState(produitEdite?.prix?.toString() ?? "");
  const [prixPromo, setPrixPromo] = useState(produitEdite?.prix_promo?.toString() ?? "");
  const [stock, setStock] = useState(produitEdite?.stock?.toString() ?? "10");
  const [photos, setPhotos] = useState<string[]>(produitEdite?.photos ?? []);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError("");

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "jpg";
      const path = `produits/${boutiqueId}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("vendam-media").upload(path, file);

      if (!uploadErr) {
        const { data } = supabase.storage.from("vendam-media").getPublicUrl(path);
        setPhotos((prev) => [...prev, data.publicUrl]);
      } else {
        console.error("Storage Error:", uploadErr);
        setError("Erreur Supabase: " + (uploadErr.message || JSON.stringify(uploadErr)));
      }
    } catch (err: any) {
      console.error("JS Upload Error:", err);
      setError("Erreur technique de l'upload: " + (err.message || String(err)));
    } finally {
      setUploadingPhoto(false);
      if (fileRef.current) {
        fileRef.current.value = "";
      }
    }
  };

  const handleGenerateDesc = async (improve = false) => {
    if (!titre) { setError("Saisissez d'abord le nom du produit."); return; }
    setGeneratingDesc(true);
    setError("");

    try {
      const res = await fetch("/api/ia/description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titre, descriptionActuelle: improve ? description : undefined, ameliorer: improve }),
      });
      const data = await res.json();
      if (data.description) setDescription(data.description);
    } catch {
      setError("Erreur lors de la gÃ©nÃ©ration IA.");
    }
    setGeneratingDesc(false);
  };

  const handleSave = async () => {
    if (!titre || !prix) { setError("Le nom et le prix sont obligatoires."); return; }
    setSaving(true);
    setError("");

    try {
      const supabase = createClient();
      const payload = {
        boutique_id: boutiqueId,
        titre,
        description,
        prix: parseInt(prix),
        prix_promo: prixPromo ? parseInt(prixPromo) : null,
        stock: parseInt(stock) || 0,
        photos,
      };

      let err;
      if (produitEdite) {
        const { error } = await supabase.from("produits").update(payload).eq("id", produitEdite.id);
        err = error;
      } else {
        const { error } = await supabase.from("produits").insert(payload);
        err = error;
      }

      if (err) {
        console.error("Supabase Error:", err);
        setError(err.message || "Erreur inconnue lors de l'enregistrement en base de donnÃ©es.");
      } else {
        onSuccess();
      }
    } catch (err: any) {
      console.error("JS Error:", err);
      setError(err.message || "Une erreur technique s'est produite lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-8 md:p-10 mb-10 border-2 border-orange-100 rounded-3xl shadow-lg">
      <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-lg font-bold text-[#1A1730] mb-5">
        {produitEdite ? "Modifier le produit" : "Ajouter un produit"}
      </h3>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Titre */}
        <div className="form-group md:col-span-2">
          <label className="form-label">Nom du produit *</label>
          <input className="form-input" placeholder="Ex: Robe en Wax imprimÃ© fleuri" value={titre} onChange={(e) => setTitre(e.target.value)} />
        </div>

        {/* Description avec IA */}
        <div className="form-group md:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <label className="form-label mb-0">Description</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => handleGenerateDesc(false)} disabled={generatingDesc}
                className="btn btn-secondary btn-sm gap-1 text-xs">
                {generatingDesc ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                GÃ©nÃ©rer IA
              </button>
              {description && (
                <button type="button" onClick={() => handleGenerateDesc(true)} disabled={generatingDesc}
                  className="btn btn-ghost btn-sm gap-1 text-xs">
                  <RefreshCw size={12} /> AmÃ©liorer
                </button>
              )}
            </div>
          </div>
          <textarea
            className="form-input form-textarea"
            placeholder="DÃ©crivez votre produit ou laissez l'IA le faire pour vous..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ minHeight: 100 }}
          />
        </div>

        {/* Prix */}
        <div className="form-group">
          <label className="form-label">Prix (FCFA) *</label>
          <input type="number" className="form-input" placeholder="Ex: 15000" value={prix} onChange={(e) => setPrix(e.target.value)} />
        </div>

        {/* Prix promo */}
        <div className="form-group">
          <label className="form-label">Prix promotionnel (FCFA) <span className="text-gray-400">optionnel</span></label>
          <input type="number" className="form-input" placeholder="Ex: 12000" value={prixPromo} onChange={(e) => setPrixPromo(e.target.value)} />
        </div>

        {/* Stock */}
        <div className="form-group">
          <label className="form-label">Stock disponible</label>
          <input type="number" className="form-input" placeholder="10" value={stock} onChange={(e) => setStock(e.target.value)} />
        </div>

        {/* Photos */}
        <div className="form-group">
          <label className="form-label">Photos produit</label>
          <div className="flex flex-wrap gap-2">
            {photos.map((url, i) => (
              <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200">
                <img loading="lazy" decoding="async" src={url} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                  className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs"
                >Ã—</button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingPhoto}
              className="w-16 h-16 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center hover:border-orange-300 transition-colors"
            >
              {uploadingPhoto ? <Loader2 size={16} className="animate-spin text-orange-400" /> : <ImageIcon size={16} className="text-gray-400" />}
            </button>
            <input 
              ref={fileRef} 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onClick={(e) => { (e.target as HTMLInputElement).value = ""; }}
              onChange={handlePhotoUpload} 
            />
          </div>
        </div>
      </div>

      <div className="flex gap-3 mt-4">
        <button onClick={handleSave} disabled={saving} className="btn btn-primary">
          {saving ? <Loader2 size={16} className="animate-spin" /> : (produitEdite ? "Enregistrer" : "Ajouter le produit")}
        </button>
        <button onClick={onCancel} className="btn btn-ghost">Annuler</button>
      </div>
    </div>
  );
}

// â”€â”€â”€ Page Produits â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function ProduitsPage() {
  const [boutique, setBoutique] = useState<{ id: string; nom: string } | null>(null);
  const [produits, setProduits] = useState<Produit[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProduit, setEditProduit] = useState<Produit | undefined>();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [autoRepairError, setAutoRepairError] = useState<string | null>(null);

  useEffect(() => { 
    loadData(); 
    if (typeof window !== "undefined") {
      setIsPremium(localStorage.getItem("vendam_premium") === "true");
    }
  }, []);

  async function loadData() {
    const supabase = createClient();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: com } = await supabase.from("commercants").select("id").eq("utilisateur_id", user.id).single();
      if (!com) return;

      let { data: bout } = await supabase.from("boutiques").select("id, nom, est_verifiee").eq("commercant_id", com.id).single();
      
      // Auto-rÃ©paration si la boutique n'existe pas (par ex. compte de test incomplet)
      if (!bout) {
        const { data: newBout, error: insertErr } = await supabase.from("boutiques").insert({
          commercant_id: com.id,
          nom: "Ma Boutique " + Math.floor(Math.random() * 1000),
          slug: "boutique-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
          categorie: "restauration_food",
          est_active: true
        }).select("id, nom, est_verifiee").single();
        
        if (newBout) {
          bout = newBout;
        } else if (insertErr) {
          setAutoRepairError(insertErr.message || "Erreur de crÃ©ation de boutique par dÃ©faut");
        }
      }

      if (bout) {
        setBoutique(bout);
        if (bout.est_verifiee || (typeof window !== "undefined" && localStorage.getItem("vendam_premium") === "true")) {
          setIsPremium(true);
        }
        const { data: prods } = await supabase
          .from("produits")
          .select("*")
          .eq("boutique_id", bout.id)
          .order("created_at", { ascending: false });
        setProduits(prods ?? []);
      }
    } catch (err: any) {
      console.error("Erreur de chargement:", err);
      setAutoRepairError(err.message || "Erreur de connexion serveur");
    } finally {
      setLoading(false);
    }
  }

  const toggleActif = async (id: string, current: boolean) => {
    const supabase = createClient();
    await supabase.from("produits").update({ est_actif: !current }).eq("id", id);
    setProduits((prev) => prev.map((p) => p.id === id ? { ...p, est_actif: !current } : p));
  };

  const deleteProduit = async (id: string) => {
    if (!confirm("Supprimer ce produit ?")) return;
    setDeleting(id);
    const supabase = createClient();
    await supabase.from("produits").delete().eq("id", id);
    setProduits((prev) => prev.filter((p) => p.id !== id));
    setDeleting(null);
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-64">
      <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 32, height: 32, borderWidth: 3 }} />
    </div>
  );

  return (
    <div className="space-y-12 max-w-7xl w-full mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-gray-200/60 pb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            {isPremium ? (
              <span className="badge badge-gold px-3 py-1 text-xs font-black tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm">
                <Sparkles size={14} /> Compte VIP Premium
              </span>
            ) : (
              <span className="badge badge-gray text-xs px-3 py-1 font-semibold">
                Plan Standard
              </span>
            )}
          </div>
          <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-4xl font-extrabold text-[#1A1730] tracking-tight">
            Mes Produits
          </h1>
          <p className="text-gray-500 text-base md:text-lg mt-2">
            GÃ©rez et optimisez votre catalogue avec une prÃ©sentation professionnelle haute dÃ©finition
          </p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditProduit(undefined); }}
          className={`btn ${isPremium ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:opacity-95" : "btn-primary"} px-6 py-4 rounded-2xl shadow-lg font-bold text-base active:scale-95 transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 border-0`}
        >
          <Plus size={20} /> Ajouter un nouveau produit
        </button>
      </div>

      {/* Cartes KPI Statistiques du catalogue */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className={`card p-8 bg-white border shadow-sm flex items-center justify-between hover:shadow-md transition-all ${isPremium ? "border-amber-400/60 bg-amber-500/5 ring-2 ring-amber-500/10" : "border-gray-200/80"}`}>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Articles en ligne</span>
            <div className="text-3xl font-extrabold text-[#1A1730] mt-2" style={{ fontFamily: "var(--font-syne)" }}>{produits.length}</div>
            {isPremium && (
              <span className="text-xs text-amber-700 font-bold mt-1 inline-flex items-center gap-1">
                â­ Sceau CertifiÃ© Or actif sur vos fiches
              </span>
            )}
          </div>
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl shadow-inner flex-shrink-0 ${isPremium ? "bg-gradient-to-tr from-amber-400 to-orange-500 text-white" : "bg-orange-50 text-orange-600"}`}>
            <Package size={28} />
          </div>
        </div>
        
        <div className="card p-8 bg-white border border-gray-200/80 shadow-sm flex items-center justify-between hover:shadow-md transition-all">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Valorisation du stock</span>
            <div className="text-3xl font-extrabold text-[#1A1730] mt-2" style={{ fontFamily: "var(--font-syne)" }}>
              {formatPrix(produits.reduce((acc, p) => acc + ((p.prix_promo ?? p.prix) * (p.stock || 1)), 0))}
            </div>
            <span className="text-xs text-gray-400 font-medium mt-1 inline-block">Valeur marchande brute</span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center font-bold text-xl shadow-inner flex-shrink-0">
            ðŸ’°
          </div>
        </div>

        <div className="card p-8 bg-white border border-gray-200/80 shadow-sm flex items-center justify-between hover:shadow-md transition-all">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Articles en promotion</span>
            <div className="text-3xl font-extrabold text-[#1A1730] mt-2" style={{ fontFamily: "var(--font-syne)" }}>
              {produits.filter(p => p.prix_promo !== null).length}
            </div>
            <span className="text-xs text-orange-500 font-semibold mt-1 inline-block">ðŸ”¥ Attire +40% de conversion</span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xl shadow-inner flex-shrink-0">
            â­
          </div>
        </div>
      </div>

      {/* Formulaire */}
      {showForm && (
        boutique ? (
          <ProduitForm
            boutiqueId={boutique.id}
            produitEdite={editProduit}
            onSuccess={() => { setShowForm(false); setEditProduit(undefined); loadData(); }}
            onCancel={() => { setShowForm(false); setEditProduit(undefined); }}
          />
        ) : (
          <div className="alert alert-error mb-8">
            <h3 className="font-bold">Impossible de charger votre boutique</h3>
            <p>Une erreur critique est survenue lors de la tentative de crÃ©ation automatique de votre boutique de test :</p>
            <code className="block mt-2 p-2 bg-red-900/10 rounded">{autoRepairError || "Erreur inconnue"}</code>
            <p className="mt-2 text-sm">Veuillez me renvoyer ce code d'erreur rouge pour que je le corrige.</p>
          </div>
        )
      )}

      {/* Liste produits */}
      {produits.length === 0 && !showForm ? (
        <div className="card p-12 md:p-16 bg-white text-gray-900 rounded-3xl border border-gray-200/80 shadow-sm relative overflow-hidden">
          <div className="max-w-4xl mx-auto text-center relative z-10 space-y-8">
            <div className="w-20 h-20 rounded-3xl bg-orange-100 text-[#E8541A] flex items-center justify-center mx-auto shadow-md border border-orange-200">
              <Package size={42} />
            </div>

            <div className="space-y-3">
              <span className="badge bg-orange-100 text-[#E8541A] border border-orange-200 font-extrabold uppercase tracking-wider px-4 py-1.5 text-xs inline-block shadow-sm">
                ðŸš€ INTÃ‰GRATION MARCHAND VENDAM
              </span>
              <h2 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Votre vitrine professionnelle est prÃªte pour le lancement
              </h2>
              <p className="text-gray-500 text-lg md:text-xl leading-relaxed max-w-2xl mx-auto">
                Ajoutez vos articles et transformez votre boutique en un canal de vente haute conversion connectÃ© aux agrÃ©gateurs de paiement africains.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-white/10 text-left">
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <div className="text-orange-400 font-bold text-lg mb-1 flex items-center gap-2"><span>ðŸ“¸</span> Photos HD</div>
                <p className="text-sm text-white/60 leading-relaxed">PrÃ©sentation visuelle valorisante en haute dÃ©finition sur chaque appareil client.</p>
              </div>
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <div className="text-amber-400 font-bold text-lg mb-1 flex items-center gap-2"><span>âš¡</span> IA Marketing</div>
                <p className="text-sm text-white/60 leading-relaxed">GÃ©nÃ©ration automatique d'arguments de vente persuasifs par intelligence artificielle.</p>
              </div>
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <div className="text-green-400 font-bold text-lg mb-1 flex items-center gap-2"><span>ðŸ’³</span> Encaissement Direct</div>
                <p className="text-sm text-white/60 leading-relaxed">Paiement instantanÃ© par Mobile Money (Orange, Moov, Coris Bank) & WhatsApp.</p>
              </div>
            </div>

            <div className="pt-6">
              <button 
                onClick={() => { setShowForm(true); setEditProduit(undefined); }} 
                className="btn btn-primary px-10 py-5 rounded-2xl shadow-2xl font-extrabold text-lg active:scale-95 transition-all cursor-pointer inline-flex items-center gap-3"
              >
                <Plus size={24} /> CrÃ©er mon premier produit maintenant
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {produits.map((prod) => (
              <div key={prod.id} className={`card overflow-hidden hover:shadow-lg transition-shadow border border-gray-200/80 ${!prod.est_actif ? "opacity-60" : ""}`}>
                {/* Image */}
                <div className="h-52 bg-gray-100 relative">
                  {prod.photos[0] ? (
                    <img loading="lazy" decoding="async" src={prod.photos[0]} alt={prod.titre} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon size={32} className="text-gray-300" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2 flex gap-1">
                    {!prod.est_actif && <span className="badge badge-gray text-xs">MasquÃ©</span>}
                    {prod.prix_promo && <span className="badge badge-orange text-xs">Promo</span>}
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="font-bold text-lg text-[#1A1730] mb-2 truncate" style={{ fontFamily: "var(--font-syne)" }}>
                    {prod.titre}
                  </h3>
                  <p className="text-gray-400 text-xs line-clamp-2 mb-3">{prod.description}</p>

                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <span className="price-main">{formatPrix(prod.prix_promo ?? prod.prix)}</span>
                      {prod.prix_promo && (
                        <span className="price-promo ml-2">{formatPrix(prod.prix)}</span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">Stock: {prod.stock}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => { setEditProduit(prod); setShowForm(true); }}
                      className="btn btn-ghost btn-sm flex-1 justify-center"
                    >
                      <Edit3 size={14} /> Modifier
                    </button>
                    <button
                      onClick={() => toggleActif(prod.id, prod.est_actif)}
                      className="btn btn-ghost btn-sm px-3"
                      title={prod.est_actif ? "Masquer" : "Afficher"}
                    >
                      {prod.est_actif ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                    <button
                      onClick={() => deleteProduit(prod.id)}
                      disabled={deleting === prod.id}
                      className="btn btn-ghost btn-sm px-3 text-red-400 hover:bg-red-50 hover:border-red-200"
                    >
                      {deleting === prod.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
