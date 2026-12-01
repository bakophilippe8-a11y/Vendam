"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Store, Loader2, Upload, MapPin, CheckCircle,
  AlertCircle, Image as ImageIcon, Trash2, Plus, ExternalLink, Pencil, ChevronUp, ChevronDown
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, getCategorieLabel } from "@/lib/constants";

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
  est_active: boolean;
};

type PhotoGalerie = {
  id: string;
  url_photo: string;
  legende: string | null;
};

export default function BoutiqueManagementPage() {
  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const [galerie, setGalerie] = useState<PhotoGalerie[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditForm, setShowEditForm] = useState(false);

  // Form states
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [categorie, setCategorie] = useState("");
  const [adresse, setAdresse] = useState("");
  const [zoneLivraison, setZoneLivraison] = useState("");
  
  // Media upload states
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingGal, setUploadingGal] = useState(false);
  
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const logoRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);

  const loadBoutique = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: com } = await supabase.from("commercants").select("id").eq("utilisateur_id", user.id).single();
    if (!com) return;

    // Load boutique
    const { data: bout } = await supabase
      .from("boutiques")
      .select("*")
      .eq("commercant_id", com.id)
      .single();

    if (bout) {
      setBoutique(bout);
      setNom(bout.nom);
      setDescription(bout.description ?? "");
      setCategorie(bout.categorie);
      setAdresse(bout.adresse ?? "");
      setZoneLivraison(bout.zone_livraison ?? "");

      // Load gallery
      const { data: galData } = await supabase
        .from("galerie_boutique")
        .select("id, url_photo, legende")
        .eq("boutique_id", bout.id)
        .order("date_ajout", { ascending: false });

      setGalerie(galData ?? []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadBoutique();
  }, [loadBoutique]);

  const handleMediaUpload = async (file: File, folder: "logo" | "banniere" | "galerie") => {
    if (!boutique) return;
    const supabase = createClient();
    const ext = file.name.split(".").pop();
    const path = `boutiques/${boutique.id}/${folder}_${Date.now()}.${ext}`;

    const { error: uploadErr } = await supabase.storage.from("vendam-media").upload(path, file);
    if (uploadErr) {
      setError("Erreur lors de l'upload.");
      return;
    }

    const { data } = supabase.storage.from("vendam-media").getPublicUrl(path);
    const publicUrl = data.publicUrl;

    if (folder === "logo") {
      await supabase.from("boutiques").update({ logo_url: publicUrl }).eq("id", boutique.id);
      setBoutique((p) => p ? { ...p, logo_url: publicUrl } : null);
    } else if (folder === "banniere") {
      await supabase.from("boutiques").update({ banniere_url: publicUrl }).eq("id", boutique.id);
      setBoutique((p) => p ? { ...p, banniere_url: publicUrl } : null);
    } else if (folder === "galerie") {
      const legende = prompt("Entrez une lÃ©gende optionnelle pour cette photo :");
      const { data: newPhoto } = await supabase
        .from("galerie_boutique")
        .insert({ boutique_id: boutique.id, url_photo: publicUrl, legende })
        .select("id, url_photo, legende")
        .single();
      
      if (newPhoto) {
        setGalerie((prev) => [newPhoto, ...prev]);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boutique) return;
    setSaving(true);
    setSuccess(false);
    setError("");

    const supabase = createClient();
    const { error: err } = await supabase
      .from("boutiques")
      .update({
        nom,
        description,
        categorie,
        adresse,
        zone_livraison: zoneLivraison,
      })
      .eq("id", boutique.id);

    if (err) {
      setError(err.message);
    } else {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }
    setSaving(false);
  };

  const deletePhoto = async (id: string) => {
    if (!confirm("Supprimer cette photo de la galerie ?")) return;
    const supabase = createClient();
    const { error: err } = await supabase.from("galerie_boutique").delete().eq("id", id);
    if (!err) {
      setGalerie((prev) => prev.filter((p) => p.id !== id));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 32, height: 32, borderWidth: 3 }} />
      </div>
    );
  }

  if (!boutique) return null;

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-200/60 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl font-extrabold text-[#1A1730] tracking-tight">
            Ma Boutique
          </h1>
          <p className="text-gray-500 text-base mt-1.5">
            Configurez l'aspect visuel, la localisation et la galerie de votre commerce en ligne
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link
            href={`/boutique/${boutique.slug}`}
            target="_blank"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-bold text-[#1A1730] hover:bg-gray-50 shadow-sm transition-all no-underline"
          >
            <ExternalLink size={16} />
            Voir ma boutique
          </Link>
          <button
            onClick={() => setShowEditForm((v) => !v)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E8541A] text-white text-sm font-bold hover:bg-orange-600 shadow-md transition-all"
          >
            <Pencil size={16} />
            {showEditForm ? "Fermer" : "Modifier"}
            {showEditForm ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

        {success && (
          <div className="alert alert-success mb-6">
            <CheckCircle size={18} /> Boutique mise Ã  jour avec succÃ¨s !
          </div>
        )}

        {error && (
          <div className="alert alert-error mb-6">
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {/* Formulaire d'Ã©dition â€” accordÃ©on, masquÃ© par dÃ©faut */}
        {showEditForm && (
        <div className="grid lg:grid-cols-3 gap-8 items-start">

          {/* Main settings form */}
          <div className="lg:col-span-2 card p-6 md:p-8 bg-white shadow-sm">
            <form onSubmit={handleSave} className="space-y-5">
              
              <div className="form-group mb-0">
                <label className="form-label">Nom de la boutique *</label>
                <input
                  type="text"
                  className="form-input"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  required
                />
              </div>

              <div className="form-group mb-0">
                <label className="form-label">CatÃ©gorie d'activitÃ© *</label>
                <select
                  className="form-input form-select"
                  value={categorie}
                  onChange={(e) => setCategorie(e.target.value)}
                  required
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.nom}</option>
                  ))}
                </select>
              </div>

              <div className="form-group mb-0">
                <label className="form-label">Description / PrÃ©sentation</label>
                <textarea
                  className="form-input form-textarea"
                  style={{ minHeight: 120 }}
                  placeholder="DÃ©crivez votre boutique, vos valeurs, vos horaires..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="form-group mb-0">
                <label className="form-label">Adresse physique du commerce</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ex: Rue 15.42, Ã  cÃ´tÃ© du grand marchÃ©, Ouagadougou"
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
                />
              </div>

              <div className="form-group mb-0">
                <label className="form-label">Zones & DÃ©lais de livraison</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ex: Ouagadougou sous 24h (1500 FCFA), ExpÃ©ditions en province..."
                  value={zoneLivraison}
                  onChange={(e) => setZoneLivraison(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary px-6"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : "Enregistrer les modifications"}
              </button>

            </form>
          </div>

          {/* Banner, Logo & Gallery */}
          <div className="space-y-6">
            
            {/* Visuals card */}
            <div className="card p-6 bg-white shadow-sm space-y-5">
              <h3 className="font-bold text-sm text-[#1A1730] uppercase tracking-wider" style={{ fontFamily: "var(--font-syne)" }}>
                Visuels boutique
              </h3>

              {/* Banner */}
              <div>
                <span className="form-label text-xs">BanniÃ¨re (format large)</span>
                <div
                  className="h-28 rounded-xl bg-gray-100 relative overflow-hidden mt-1.5 flex items-center justify-center border border-gray-200"
                  style={{
                    background: boutique.banniere_url ? `url(${boutique.banniere_url}) center/cover` : ""
                  }}
                >
                  <button
                    onClick={() => bannerRef.current?.click()}
                    disabled={uploadingBanner}
                    className="btn btn-dark btn-sm gap-1 bg-black/50 border-0 hover:bg-black/70 absolute inset-0 w-full h-full flex flex-col justify-center items-center rounded-xl"
                  >
                    {uploadingBanner ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    <span className="text-[11px] font-bold">Uploader une banniÃ¨re</span>
                  </button>
                  <input
                    ref={bannerRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) { setUploadingBanner(true); handleMediaUpload(file, "banniere").then(() => setUploadingBanner(false)); }
                    }}
                  />
                </div>
              </div>

              {/* Logo */}
              <div>
                <span className="form-label text-xs">Logo / Photo de profil</span>
                <div className="flex items-center gap-4 mt-2">
                  <div className="w-16 h-16 rounded-xl border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center text-2xl flex-shrink-0">
                    {boutique.logo_url ? <img loading="lazy" decoding="async" src={boutique.logo_url} alt="" className="w-full h-full object-cover" /> : "ðŸª"}
                  </div>
                  <button
                    onClick={() => logoRef.current?.click()}
                    disabled={uploadingLogo}
                    className="btn btn-ghost btn-sm gap-1 text-xs"
                  >
                    {uploadingLogo ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                    Changer l'image
                  </button>
                  <input
                    ref={logoRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) { setUploadingLogo(true); handleMediaUpload(file, "logo").then(() => setUploadingLogo(false)); }
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Gallery photos card */}
            <div className="card p-6 bg-white shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#1A1730] uppercase tracking-wider" style={{ fontFamily: "var(--font-syne)" }}>
                  Galerie boutique
                </h3>
                <button
                  onClick={() => galRef.current?.click()}
                  disabled={uploadingGal}
                  className="btn btn-ghost btn-sm p-2 rounded-xl text-orange-500 hover:bg-orange-50 hover:border-orange-200"
                >
                  {uploadingGal ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                </button>
                <input
                  ref={galRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) { setUploadingGal(true); handleMediaUpload(file, "galerie").then(() => setUploadingGal(false)); }
                  }}
                />
              </div>

              {galerie.length === 0 ? (
                <div className="p-6 text-center border-2 border-dashed border-gray-100 rounded-xl">
                  <ImageIcon size={28} className="text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-400 text-xs leading-relaxed">
                    Ajoutez des photos de votre magasin, atelier, restaurant ou Ã©quipe pour rassurer vos clients.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {galerie.map((photo) => (
                    <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group">
                      <img loading="lazy" decoding="async" src={photo.url_photo} alt="" className="w-full h-full object-cover" />
                      <button
                        onClick={() => deletePhoto(photo.id)}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                      >
                        Ã—
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>
        )}
    </div>
  );
}
