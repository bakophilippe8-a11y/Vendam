"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, UploadCloud, Video, Store, Package, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function UploadVideoPage() {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [commercantId, setCommercantId] = useState<string | null>(null);
  const [boutiqueId, setBoutiqueId] = useState<string | null>(null);
  const [produits, setProduits] = useState<any[]>([]);
  
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  
  const [typeLien, setTypeLien] = useState<"boutique" | "produit">("boutique");
  const [produitId, setProduitId] = useState<string>("");
  const [legende, setLegende] = useState("");
  const [categorie, setCategorie] = useState("mode & vetements");
  
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBoutiqueData = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return;

      const { data: commercant } = await supabase
        .from("commercants")
        .select("id")
        .eq("utilisateur_id", userData.user.id)
        .single();

      if (!commercant) return;
      setCommercantId(commercant.id);

      const { data: boutique } = await supabase
        .from("boutiques")
        .select("id")
        .eq("commercant_id", commercant.id)
        .single();

      if (boutique) {
        setBoutiqueId(boutique.id);
        // Charger les produits pour le menu déroulant
        const { data: prods } = await supabase
          .from("produits")
          .select("id, titre")
          .eq("boutique_id", boutique.id)
          .eq("est_actif", true)
          .order("titre");
        
        if (prods) setProduits(prods);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    void fetchBoutiqueData();
  }, []);

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      setError("Le fichier vidéo est trop lourd. La limite est de 50 Mo.");
      return;
    }

    setVideoFile(file);
    setError(null);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile || !commercantId || !boutiqueId) return;
    if (typeLien === "produit" && !produitId) {
      setError("Veuillez sélectionner un produit à lier.");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      // 1. Upload du fichier vers Supabase Storage
      const fileExt = videoFile.name.split('.').pop();
      const fileName = `${boutiqueId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from("vendam-videos")
        .upload(fileName, videoFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw new Error("Erreur lors de l'upload de la vidéo : " + uploadError.message);

      // 2. Récupérer l'URL publique
      const { data: urlData } = supabase.storage
        .from("vendam-videos")
        .getPublicUrl(fileName);
      
      const videoUrl = urlData.publicUrl;

      // 3. Insérer dans la table videos
      const { error: dbError } = await supabase
        .from("videos")
        .insert({
          commercant_id: commercantId,
          boutique_id: boutiqueId,
          type_lien: typeLien,
          produit_id: typeLien === "produit" ? produitId : null,
          url_video: videoUrl,
          legende,
          categorie,
          // statut_moderation reste 'en_attente' : publication après modération admin.
        });

      if (dbError) throw new Error("Erreur lors de l'enregistrement en base de données : " + dbError.message);

      // Succès ! Redirection
      router.push("/dashboard/videos");
      router.refresh();

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Une erreur inattendue est survenue.");
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-16">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard/videos" className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors">
          <ArrowLeft size={20} className="text-gray-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>Publier une nouvelle vidéo</h1>
          <p className="text-gray-500 text-sm">Créez du contenu court pour engager votre audience</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 md:p-8">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-600 border border-red-200 flex items-center gap-3 text-sm font-medium">
            <AlertCircle size={18} className="flex-shrink-0" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-8">
          
          {/* Colonne gauche : Upload Vidéo */}
          <div className="w-full md:w-1/3 flex flex-col gap-4">
            <label className="text-sm font-bold text-[#1A1730]">Fichier vidéo (format vertical 9:16)</label>
            <input 
              type="file" 
              accept="video/mp4,video/quicktime,video/webm" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleVideoSelect} 
            />
            
            {videoPreview ? (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-[9/16] shadow-inner group">
                <video src={videoPreview} className="w-full h-full object-cover" controls playsInline />
                <button 
                  type="button"
                  onClick={() => { setVideoFile(null); setVideoPreview(null); }}
                  className="absolute top-2 right-2 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center text-white backdrop-blur hover:bg-red-500 transition-colors"
                  title="Changer de vidéo"
                >
                  <ArrowLeft size={14} className="rotate-45" /> {/* Simule une croix */}
                </button>
              </div>
            ) : (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="rounded-2xl border-2 border-dashed border-gray-300 aspect-[9/16] flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-orange-500 hover:bg-orange-50/50 transition-colors p-6 text-center"
              >
                <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center">
                  <UploadCloud size={28} className="text-orange-500" />
                </div>
                <div>
                  <div className="font-bold text-[#1A1730] mb-1">Sélectionner une vidéo</div>
                  <div className="text-xs text-gray-500">MP4, MOV. Max 50 Mo.</div>
                </div>
              </div>
            )}
          </div>

          {/* Colonne droite : Informations */}
          <div className="w-full md:w-2/3 flex flex-col gap-6">
            
            {/* Type de lien */}
            <div>
              <label className="block text-sm font-bold text-[#1A1730] mb-3">Où doit rediriger cette vidéo ?</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div 
                  onClick={() => setTypeLien("boutique")}
                  className={`p-4 rounded-xl border-2 cursor-pointer flex items-start gap-3 transition-colors ${typeLien === "boutique" ? "border-orange-500 bg-orange-50" : "border-gray-200 hover:border-orange-300"}`}
                >
                  <Store size={20} className={typeLien === "boutique" ? "text-orange-500" : "text-gray-400"} />
                  <div>
                    <div className={`font-bold text-sm ${typeLien === "boutique" ? "text-orange-700" : "text-gray-700"}`}>Toute la boutique</div>
                    <div className="text-xs text-gray-500 mt-1">Idéal pour présenter votre marque ou un arrivage global.</div>
                  </div>
                </div>
                
                <div 
                  onClick={() => setTypeLien("produit")}
                  className={`p-4 rounded-xl border-2 cursor-pointer flex items-start gap-3 transition-colors ${typeLien === "produit" ? "border-orange-500 bg-orange-50" : "border-gray-200 hover:border-orange-300"}`}
                >
                  <Package size={20} className={typeLien === "produit" ? "text-orange-500" : "text-gray-400"} />
                  <div>
                    <div className={`font-bold text-sm ${typeLien === "produit" ? "text-orange-700" : "text-gray-700"}`}>Un produit précis</div>
                    <div className="text-xs text-gray-500 mt-1">Redirige directement vers la fiche pour acheter.</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sélection du produit (si type_lien === 'produit') */}
            {typeLien === "produit" && (
              <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                <label className="block text-sm font-bold text-[#1A1730] mb-2">Produit mis en avant <span className="text-red-500">*</span></label>
                <select 
                  className="input" 
                  value={produitId}
                  onChange={(e) => setProduitId(e.target.value)}
                  required
                >
                  <option value="" disabled>-- Sélectionnez un produit --</option>
                  {produits.map(p => (
                    <option key={p.id} value={p.id}>{p.titre}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Légende */}
            <div>
              <label className="block text-sm font-bold text-[#1A1730] mb-2">Légende de la vidéo</label>
              <textarea 
                className="input min-h-[100px] resize-none" 
                placeholder="Décrivez votre vidéo, ajoutez des hashtags... (ex: Nouvelle collection d'été ! ☀️ #mode #tendance)"
                value={legende}
                onChange={(e) => setLegende(e.target.value)}
                maxLength={500}
              />
              <div className="text-right text-xs text-gray-400 mt-1">{legende.length}/500</div>
            </div>

            {/* Catégorie */}
            <div>
              <label className="block text-sm font-bold text-[#1A1730] mb-2">Catégorie</label>
              <select className="input" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
                <option value="mode & vetements">Mode & Vêtements</option>
                <option value="cosmetique & beaute">Cosmétique & Beauté</option>
                <option value="technologie & electronique">Technologie & Électronique</option>
                <option value="restauration_food">Restauration & Food</option>
                <option value="maison & decoration">Maison & Décoration</option>
                <option value="instruments_gadgets">Instruments & Gadgets</option>
                <option value="location de voiture">Location de voiture</option>
                <option value="autre">Autre</option>
              </select>
            </div>

            {/* Submit */}
            <div className="pt-4 border-t border-gray-100 mt-2 flex justify-end">
              <button 
                type="submit" 
                disabled={uploading || !videoFile}
                className="btn btn-primary px-8 py-3 rounded-xl font-bold flex items-center gap-2"
              >
                {uploading ? (
                  <><Loader2 size={20} className="animate-spin" /> Publication en cours...</>
                ) : (
                  <><Video size={20} /> Publier la vidéo</>
                )}
              </button>
            </div>

          </div>
        </form>
      </div>
    </div>
  );
}
