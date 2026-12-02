"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Store, Star, MapPin, ShoppingCart, ShieldCheck,
  ChevronRight, ArrowLeft, Heart, MessageCircle, AlertCircle, CheckCircle2
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatPrix } from "@/lib/constants";
import PublicHeader from "@/components/layout/PublicHeader";
import JsonLd from "@/components/seo/JsonLd";

type Product = {
  id: string;
  titre: string;
  description: string | null;
  prix: number;
  prix_promo: number | null;
  photos: string[];
  stock: number;
  boutique_id: string;
  boutiques: {
    nom: string;
    slug: string;
    logo_url: string | null;
    est_verifiee: boolean;
    adresse: string | null;
  };
};

export default function ProductDetailPage() {
  const { slug, id } = useParams();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<any[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [note, setNote] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState("");

  const fetchProductData = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("produits")
      .select(`
        id, titre, description, prix, prix_promo, photos, stock, boutique_id,
        boutiques (nom, slug, logo_url, est_verifiee, adresse)
      `)
      .eq("id", id)
      .single();

    if (error || !data) {
      setLoading(false);
      return;
    }

    const boutiqueObj: any = Array.isArray(data.boutiques) ? data.boutiques[0] : data.boutiques;
    if (!boutiqueObj) {
      setLoading(false);
      return;
    }

    const mappedProduct: Product = {
      id: data.id,
      titre: data.titre,
      description: data.description,
      prix: Number(data.prix),
      prix_promo: data.prix_promo ? Number(data.prix_promo) : null,
      photos: data.photos ?? [],
      stock: Number(data.stock),
      boutique_id: data.boutique_id,
      boutiques: {
        nom: boutiqueObj.nom,
        slug: boutiqueObj.slug ?? "",
        logo_url: boutiqueObj.logo_url,
        est_verifiee: boutiqueObj.est_verifiee,
        adresse: boutiqueObj.adresse,
      }
    };

    setProduct(mappedProduct);
    if (mappedProduct.photos.length > 0) {
      setSelectedPhoto(mappedProduct.photos[0]);
    }

    // Vérification de l'éligibilité "Achat Vérifié & Livré" de l'utilisateur connecté
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: cmdItems } = await supabase
        .from("commande_items")
        .select("id, commandes!inner(client_id, statut)")
        .eq("produit_id", id)
        .eq("commandes.client_id", user.id)
        .eq("commandes.statut", "livree");
      if (cmdItems && cmdItems.length > 0) {
        setCanReview(true);
      }
    }

    // Chargement des avis certifiés de ce produit
    const { data: avisData } = await supabase
      .from("avis")
      .select("id, note, commentaire, created_at, utilisateurs(nom_complet)")
      .eq("produit_id", id)
      .order("created_at", { ascending: false });
    if (avisData) setReviews(avisData);

    setLoading(false);
  }, [id]);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !product) return;

    const { error } = await supabase.from("avis").insert({
      produit_id: product.id,
      boutique_id: product.boutique_id,
      utilisateur_id: user.id,
      note,
      commentaire: comment,
    });

    if (!error) {
      setReviewMsg("✓ Votre avis certifié a été publié avec succès !");
      setComment("");
      // Refresh list
      const { data: avisData } = await supabase
        .from("avis")
        .select("id, note, commentaire, created_at, utilisateurs(nom_complet)")
        .eq("produit_id", product.id)
        .order("created_at", { ascending: false });
      if (avisData) setReviews(avisData);
    } else {
      setReviewMsg("Impossible de publier votre avis. Vérifiez votre connexion.");
    }
    setSubmittingReview(false);
  };

  useEffect(() => {
    if (id) {
      fetchProductData();
    }
  }, [id, fetchProductData]);

  const handleAddToCart = () => {
    if (!product) return;

    // Get current cart items
    const existingCart = JSON.parse(localStorage.getItem("vendam_cart") ?? "[]");

    // Add item or increment qty
    const existingIndex = existingCart.findIndex((item: any) => item.id === product.id);

    if (existingIndex > -1) {
      existingCart[existingIndex].quantity += quantity;
    } else {
      existingCart.push({
        id: product.id,
        titre: product.titre,
        prix: product.prix_promo ?? product.prix,
        photo: product.photos[0] ?? "",
        boutiqueId: product.boutique_id,
        boutiqueNom: product.boutiques.nom,
        boutiqueSlug: product.boutiques.slug,
        quantity,
      });
    }

    localStorage.setItem("vendam_cart", JSON.stringify(existingCart));
    setAddedToCart(true);

    setTimeout(() => {
      setAddedToCart(false);
    }, 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFBF8]">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 36, height: 36, borderWidth: 3 }} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FFFBF8] p-4 text-center">
        <AlertCircle size={64} className="text-red-300 mb-4" />
        <h1 className="text-2xl font-bold text-[#1A1730] mb-2" style={{ fontFamily: "var(--font-syne)" }}>Produit introuvable</h1>
        <p className="text-gray-400 max-w-sm mb-6">Ce produit n'est plus en vente ou a été supprimé par le vendeur.</p>
        <Link href={`/boutique/${slug}`} className="btn btn-primary no-underline">Retourner à la boutique</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-16">
      <PublicHeader />

      {product && (
        <JsonLd data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.titre,
          description: product.description || "",
          image: product.photos ?? [],
          brand: { "@type": "Brand", name: product.boutiques?.nom || "Vendam" },
          offers: {
            "@type": "Offer",
            priceCurrency: "XOF",
            price: product.prix_promo || product.prix,
            availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        }} />
      )}

      <main className="container mt-8">
        <div className="grid md:grid-cols-2 gap-8 items-start">
          
          {/* Photo Gallery */}
          <div className="space-y-4">
            <div className="card overflow-hidden bg-white border-0 shadow-md h-96 md:h-[480px] flex items-center justify-center relative">
              {selectedPhoto ? (
                <img loading="lazy" decoding="async" src={selectedPhoto} alt={product.titre} className="w-full h-full object-contain p-4" />
              ) : (
                <div className="text-6xl">📦</div>
              )}
            </div>

            {/* Thumbnails */}
            {product.photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.photos.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedPhoto(url)}
                    className={`w-16 h-16 rounded-xl border-2 overflow-hidden flex-shrink-0 bg-white ${
                      selectedPhoto === url ? "border-orange-500" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <img loading="lazy" decoding="async" src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Actions */}
          <div className="space-y-6">
            <div className="card p-6 md:p-8 bg-white border-0 shadow-md space-y-4">
              
              {/* Boutique header */}
              <Link
                href={`/boutique/${product.boutiques.slug}`}
                className="flex items-center gap-2 text-xs text-orange-500 font-bold hover:underline no-underline"
              >
                <Store size={14} />
                <span>{product.boutiques.nom}</span>
                {product.boutiques.est_verifiee && <span>✓</span>}
              </Link>

              <h1 className="text-2xl md:text-3xl font-extrabold text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>
                {product.titre}
              </h1>

              {/* Price */}
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-orange-500 font-display">
                  {formatPrix(product.prix_promo ?? product.prix)}
                </span>
                {product.prix_promo && (
                  <span className="text-gray-400 text-sm line-through">
                    {formatPrix(product.prix)}
                  </span>
                )}
              </div>

              {/* Stock status */}
              <div>
                {product.stock > 0 ? (
                  <span className="badge badge-green text-xs">En Stock ({product.stock} disponibles)</span>
                ) : (
                  <span className="badge badge-gray text-xs bg-red-100 text-red-500">Rupture de Stock</span>
                )}
              </div>

              <hr className="border-gray-100" />

              {/* Quantity */}
              {product.stock > 0 && (
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-gray-500">Quantité :</span>
                  <div className="flex border border-gray-200 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 transition-colors"
                    >-</button>
                    <span className="px-4 py-1.5 bg-white font-bold text-gray-800 flex items-center">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-600 transition-colors"
                    >+</button>
                  </div>
                </div>
              )}

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                {product.stock > 0 ? (
                  <button
                    onClick={handleAddToCart}
                    className="btn btn-primary flex-1 justify-center py-3.5 relative overflow-hidden"
                  >
                    <ShoppingCart size={18} />
                    {addedToCart ? "Ajouté avec succès !" : "Ajouter au Panier"}
                  </button>
                ) : (
                  <button disabled className="btn btn-ghost flex-1 justify-center py-3.5" style={{ cursor: "not-allowed" }}>
                    Indisponible
                  </button>
                )}

                <a
                  href={`https://wa.me/226?text=${encodeURIComponent(`Bonjour, je suis intéressé par votre produit "${product.titre}" en vente sur Vendam.`)}`}
                  target="_blank"
                  className="btn btn-secondary flex-shrink-0 justify-center py-3.5 text-orange-600 no-underline"
                >
                  <MessageCircle size={18} />
                  Contacter le vendeur
                </a>
              </div>

            </div>

            {/* Description Card */}
            <div className="card p-6 bg-white border-0 shadow-md">
              <h3 className="font-bold text-[#1A1730] mb-3 text-lg" style={{ fontFamily: "var(--font-syne)" }}>
                Description du produit
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                {product.description || "Aucune description fournie pour ce produit."}
              </p>
            </div>

            {/* Delivery Info */}
            {product.boutiques.adresse && (
              <div className="card p-6 bg-white border-0 shadow-md flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center flex-shrink-0">
                  <MapPin size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#1A1730] mb-0.5" style={{ fontFamily: "var(--font-syne)" }}>
                    Lieu de retrait / expédition
                  </h4>
                  <p className="text-gray-400 text-xs leading-relaxed">
                    Ce produit est vendu et expédié depuis : {product.boutiques.adresse}
                  </p>
                </div>
              </div>
            )}

            {/* Avis & Réputation de confiance */}
            <div className="card p-8 bg-white border border-gray-100 shadow-md rounded-3xl space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div>
                  <h3 className="text-xl font-extrabold text-[#1A1730] flex items-center gap-2" style={{ fontFamily: "var(--font-syne)" }}>
                    <span>Avis Clients Certifiés</span>
                    <span className="text-sm px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 font-black">{reviews.length}</span>
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">L&apos;authenticité des avis est rigoureusement contrôlée par Vendam.</p>
                </div>
                <div className="flex items-center gap-1 text-amber-500 font-black text-lg">
                  <Star fill="currentColor" size={20} />
                  <span>
                    {reviews.length > 0 
                      ? (reviews.reduce((a, b) => a + b.note, 0) / reviews.length).toFixed(1) 
                      : "5.0"}
                  </span>
                </div>
              </div>

              {/* Formulaire ou encart Achat Vérifié obligatoire */}
              {canReview ? (
                <form onSubmit={handleAddReview} className="p-5 rounded-2xl bg-orange-50/50 border border-orange-100 space-y-4">
                  <h5 className="text-xs font-black uppercase tracking-wide text-orange-700 flex items-center gap-1.5">
                    <CheckCircle2 size={15} className="text-green-600" /> Votre Achat Vérifié est confirmé ! Évaluez cet article :
                  </h5>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-gray-600">Votre note :</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(n => (
                        <button 
                          type="button" 
                          key={n} 
                          onClick={() => setNote(n)} 
                          className={`w-8 h-8 rounded-lg font-black text-xs transition-transform active:scale-90 ${n <= note ? "bg-amber-500 text-white shadow-sm" : "bg-gray-200 text-gray-500"}`}
                        >
                          {n}★
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Partagez votre expérience avec la communauté (qualité du tissu, conformité de la livraison...)"
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    className="form-input text-xs rounded-xl w-full"
                  ></textarea>
                  {reviewMsg && <p className="text-xs font-bold text-green-600">{reviewMsg}</p>}
                  <button type="submit" disabled={submittingReview} className="btn btn-primary btn-sm px-6 rounded-xl text-xs font-extrabold shadow-md">
                    {submittingReview ? "Publication..." : "✓ Publier mon avis certifié"}
                  </button>
                </form>
              ) : (
                <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200/80 flex items-start gap-3 text-amber-950 text-xs shadow-sm">
                  <ShieldCheck size={22} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-sm text-amber-950 mb-1">⭐ Avis 100% Certifiés par Vendam</h5>
                    <p className="leading-relaxed text-amber-900/90">
                      Conformément à notre charte de protection anti-fraude, <strong>seuls les acheteurs ayant une commande livrée et validée</strong> pour cet article peuvent laisser un commentaire. Aucun avis factice de complaisance n&apos;est toléré.
                    </p>
                  </div>
                </div>
              )}

              {/* Liste des avis */}
              <div className="divide-y divide-gray-100 space-y-4 pt-2">
                {reviews.length === 0 ? (
                  <p className="text-xs text-gray-400 italic text-center py-4">Aucun avis publié sur cet article pour le moment.</p>
                ) : (
                  reviews.map(av => (
                    <div key={av.id} className="pt-4 first:pt-0 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>
                            {av.utilisateurs?.nom_complet || "Client Vendam"}
                          </span>
                          <span className="text-[10px] bg-green-100 text-green-700 border border-green-200/80 px-2 py-0.5 rounded-md font-extrabold inline-flex items-center gap-1 shadow-xs">
                            ✓ Achat Vérifié
                          </span>
                        </div>
                        <div className="flex items-center text-amber-500 text-xs font-bold">
                          {"★".repeat(av.note)}
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">{av.commentaire}</p>
                      <span className="text-[10px] text-gray-400 block font-medium">
                        Posté le {new Date(av.created_at).toLocaleDateString("fr-BF", { day: "numeric", month: "long", year: "numeric" })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
