"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Filter, X, Store, Star, MapPin, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { CATEGORIES, formatPrix, getCategorieLabel, getCategorieEmoji } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import PublicHeader from "@/components/layout/PublicHeader";

type ProduitResult = {
  id: string;
  titre: string;
  description: string;
  prix: number;
  prix_promo: number | null;
  photos: string[];
  stock: number;
  boutique_id: string;
  boutiques: {
    id: string;
    nom: string;
    slug: string;
    logo_url: string | null;
    est_verifiee: boolean;
    categorie: string;
    ville?: string;
    adresse?: string;
  };
};

type Boutique = {
  id: string;
  nom: string;
  slug: string;
  logo_url: string | null;
  banniere_url: string | null;
  categorie: string;
  est_verifiee: boolean;
  note_moyenne: number;
  nombre_avis: number;
  adresse?: string;
};

function CatalogueContent() {
  const router = useRouter();
  const params = useSearchParams();
  const queryParam = params.get("q") ?? "";
  const categorieParam = params.get("categorie") ?? "";

  const [searchInput, setSearchInput] = useState(queryParam);
  const [activeQuery, setActiveQuery] = useState(queryParam);
  const [activeCategorie, setActiveCategorie] = useState(categorieParam);
  const [view, setView] = useState<"produits" | "boutiques">(queryParam ? "produits" : "boutiques");

  const [produits, setProduits] = useState<ProduitResult[]>([]);
  const [boutiques, setBoutiques] = useState<Boutique[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [prixMin, setPrixMin] = useState("");
  const [prixMax, setPrixMax] = useState("");
  const [ville, setVille] = useState("");
  const [noteMin, setNoteMin] = useState("");
  const [tri, setTri] = useState("pertinence");

  const [userRole, setUserRole] = useState<"guest" | "client" | "commercant">("guest");

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        setUserRole("guest");
        return;
      }
      
      const { data: commercant } = await supabase
        .from("commercants")
        .select("id")
        .eq("utilisateur_id", session.user.id)
        .single();
        
      if (commercant) {
        setUserRole("commercant");
      } else {
        setUserRole("client");
      }
    };
    checkUser();
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    if (activeQuery || view === "produits") {
      // â”€â”€ Recherche globale produits (Full-Text Search PostgreSQL) â”€â”€
      let req = supabase
        .from("produits")
        .select(`
          id, titre, description, prix, prix_promo, photos, stock, boutique_id,
          boutiques (id, nom, slug, logo_url, est_verifiee, categorie, adresse)
        `)
        .eq("est_actif", true);

      if (activeQuery) {
        req = req.textSearch("search_vector", activeQuery, { type: "websearch", config: "french" });
      }

      if (activeCategorie) {
        req = req.eq("boutiques.categorie", activeCategorie);
      }
      if (prixMin) req = req.gte("prix", parseInt(prixMin));
      if (prixMax) req = req.lte("prix", parseInt(prixMax));

      if (tri === "prix_asc") {
        req = req.order("prix", { ascending: true });
      } else if (tri === "prix_desc") {
        req = req.order("prix", { ascending: false });
      }

      req = req.limit(40);

      const { data } = await req;
      let res = (data as unknown as ProduitResult[]) ?? [];
      if (ville) {
        res = res.filter(p => p.boutiques?.adresse?.toLowerCase().includes(ville.toLowerCase()));
      }
      setProduits(res);
      setView("produits");
    } else {
      // â”€â”€ Catalogue boutiques par catÃ©gorie â”€â”€
      let req = supabase
        .from("boutiques")
        .select("id, nom, slug, logo_url, banniere_url, categorie, est_verifiee, note_moyenne, nombre_avis, adresse")
        .eq("est_active", true);

      if (activeCategorie) {
        req = req.eq("categorie", activeCategorie);
      }
      if (ville) {
        req = req.ilike("adresse", `%${ville}%`);
      }
      if (noteMin) {
        req = req.gte("note_moyenne", parseInt(noteMin));
      }

      if (tri === "populaire") {
        req = req.order("nombre_avis", { ascending: false }).order("note_moyenne", { ascending: false });
      } else {
        req = req.order("est_verifiee", { ascending: false }).order("note_moyenne", { ascending: false });
      }

      req = req.limit(48);
      const { data } = await req;
      setBoutiques((data as Boutique[]) ?? []);
      setView("boutiques");
    }

    setLoading(false);
  }, [activeQuery, activeCategorie, prixMin, prixMax, ville, noteMin, tri, view]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchInput);
    
    const url = new URL(window.location.href);
    if (searchInput) url.searchParams.set("q", searchInput);
    else url.searchParams.delete("q");
    router.replace(url.pathname + url.search, { scroll: false });
  };

  const handleSearchChange = (val: string) => {
    setSearchInput(val);
  };

  const handleCategorie = (catId: string) => {
    const next = activeCategorie === catId ? "" : catId;
    setActiveCategorie(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("categorie", next);
    else url.searchParams.delete("categorie");
    router.replace(url.pathname + url.search, { scroll: false });
  };

  const clearSearch = () => {
    setSearchInput("");
    setActiveQuery("");
    const url = new URL(window.location.href);
    url.searchParams.delete("q");
    router.replace(url.pathname + url.search, { scroll: false });
  };

  return (
    <div className="min-h-screen" style={{ background: "#FAFAF9" }}>
      <PublicHeader 
        showSearch={true} 
        onSearch={handleSearch}
        searchValue={searchInput}
        onSearchChange={handleSearchChange}
      />

      <div className="container max-w-7xl mx-auto py-12 px-4 sm:px-6">
        {/* â”€â”€ Filtres catÃ©gories â”€â”€â”€ */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <button
            onClick={() => handleCategorie("")}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all border ${
              !activeCategorie
                ? "bg-[#1A1730] text-white border-[#1A1730]"
                : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
            }`}
          >
            Tout
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategorie(cat.id)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all border ${
                activeCategorie === cat.id
                  ? "gradient-bg text-white border-transparent"
                  : "bg-white text-gray-600 border-gray-200 hover:border-orange-300"
              }`}
            >
              <span>{cat.emoji}</span> {cat.nom}
            </button>
          ))}
        </div>

        {/* â”€â”€ Header rÃ©sultats â”€â”€â”€ */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            {activeQuery ? (
              <div>
                <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730]">
                  RÃ©sultats pour "<span className="gradient-text">{activeQuery}</span>"
                </h1>
                {!loading && (
                  <p className="text-gray-400 text-sm mt-0.5">{produits.length} produit(s) trouvÃ©(s)</p>
                )}
              </div>
            ) : (
              <div>
                <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730]">
                  {activeCategorie
                    ? `${getCategorieEmoji(activeCategorie)} ${getCategorieLabel(activeCategorie)}`
                    : "Toutes les boutiques"}
                </h1>
                {!loading && (
                  <p className="text-gray-400 text-sm mt-0.5">{boutiques.length} boutique(s)</p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
            {/* Toggle vue (produits / boutiques) si pas de recherche */}
            {!activeQuery && (
              <div className="flex flex-1 sm:flex-none bg-gray-100 p-1 rounded-xl">
                <button
                  onClick={() => setView("boutiques")}
                  className={`flex-1 sm:flex-none px-4 py-2 text-sm font-bold rounded-lg transition-all ${view === "boutiques" ? "bg-[#1A1730] text-white shadow-md" : "text-gray-500 hover:text-gray-900"}`}
                >
                  Boutiques
                </button>
                <button
                  onClick={() => { setView("produits"); fetchData(); }}
                  className={`flex-1 sm:flex-none px-4 py-2 text-sm font-bold rounded-lg transition-all ${view === "produits" ? "bg-[#1A1730] text-white shadow-md" : "text-gray-500 hover:text-gray-900"}`}
                >
                  Produits
                </button>
              </div>
            )}

            {/* Bouton filtre toujours visible */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`btn flex items-center justify-center gap-1.5 px-4 py-2 h-[44px] rounded-xl border transition-all flex-1 sm:flex-none ${showFilters ? "bg-orange-50 text-orange-600 border-orange-200" : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"}`}
            >
              <SlidersHorizontal size={16} /> Filtres & Tri
            </button>
          </div>
        </div>

        {/* Panneau filtres & tris avancÃ©s */}
        {showFilters && (
          <div className="card p-6 mb-6 bg-white border border-gray-100 rounded-3xl shadow-lg space-y-5">
            <div className="flex flex-wrap items-center gap-6">
              {view === "produits" && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase text-gray-500">Prix :</span>
                  <input
                    type="number"
                    className="form-input text-xs rounded-xl"
                    style={{ width: 105, padding: "8px 12px" }}
                    placeholder="Min FCFA"
                    value={prixMin}
                    onChange={(e) => setPrixMin(e.target.value)}
                  />
                  <span className="text-gray-400 font-bold">â€‘</span>
                  <input
                    type="number"
                    className="form-input text-xs rounded-xl"
                    style={{ width: 105, padding: "8px 12px" }}
                    placeholder="Max FCFA"
                    value={prixMax}
                    onChange={(e) => setPrixMax(e.target.value)}
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase text-gray-500">Ville :</span>
                <select 
                  className="form-input text-xs rounded-xl py-2 px-3 bg-white font-semibold"
                  value={ville}
                  onChange={(e) => setVille(e.target.value)}
                >
                  <option value="">Toutes les villes / rÃ©gions</option>
                  <option value="Ouagadougou">Ouagadougou</option>
                  <option value="Bobo-Dioulasso">Bobo-Dioulasso</option>
                  <option value="Koudougou">Koudougou</option>
                  <option value="Ouahigouye">Ouahigouye</option>
                  <option value="Banfora">Banfora</option>
                  <option value="ZiniarÃ©">ZiniarÃ©</option>
                </select>
              </div>

              {view === "boutiques" && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase text-gray-500">Note :</span>
                  <select 
                    className="form-input text-xs rounded-xl py-2 px-3 bg-white font-semibold text-amber-600"
                    value={noteMin}
                    onChange={(e) => setNoteMin(e.target.value)}
                  >
                    <option value="">Tous les vendeurs</option>
                    <option value="4">â˜…â˜…â˜…â˜… 4â˜… et plus (Excellence)</option>
                    <option value="3">â˜…â˜…â˜… 3â˜… et plus</option>
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase text-gray-500">Trier par :</span>
                <select 
                  className="form-input text-xs rounded-xl py-2 px-3 bg-white font-semibold"
                  value={tri}
                  onChange={(e) => setTri(e.target.value)}
                >
                  <option value="pertinence">Pertinence (RecommandÃ©)</option>
                  <option value="populaire">PopularitÃ© & Avis</option>
                  {view === "produits" && (
                    <>
                      <option value="prix_asc">Prix : moins cher au plus cher</option>
                      <option value="prix_desc">Prix : plus cher au moins cher</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button onClick={() => { setPrixMin(""); setPrixMax(""); setVille(""); setNoteMin(""); setTri("pertinence"); }} className="btn btn-ghost btn-sm px-5 rounded-xl text-xs font-bold text-gray-500">
                RÃ©initialiser les filtres
              </button>
              <button onClick={fetchData} className="btn btn-primary btn-sm px-6 py-2 rounded-xl text-xs font-bold shadow-md">
                âœ“ Appliquer les critÃ¨res
              </button>
            </div>
          </div>
        )}

        {/* â”€â”€ Loading â”€â”€â”€ */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card overflow-hidden">
                <div className="skeleton h-44 w-full" />
                <div className="p-4 space-y-2">
                  <div className="skeleton h-4 w-3/4" />
                  <div className="skeleton h-3 w-1/2" />
                  <div className="skeleton h-5 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* â”€â”€ RÃ©sultats PRODUITS â”€â”€â”€ */}
        {!loading && view === "produits" && (
          <>
            {produits.length === 0 ? (
              <div className="text-center py-20">
                <div className="text-5xl mb-4">ðŸ”</div>
                <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730] mb-2">
                  Aucun produit trouvÃ©
                </h3>
                <p className="text-gray-400">Essayez d'autres mots-clÃ©s ou explorez les boutiques</p>
                <button onClick={clearSearch} className="btn btn-primary mt-4">
                  Voir toutes les boutiques
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                {produits.map((prod) => (
                  <Link
                    key={prod.id}
                    href={`/boutique/${prod.boutiques?.slug}/produit/${prod.id}`}
                    className="product-card no-underline block"
                  >
                    <div className="h-48 bg-gray-100 relative overflow-hidden">
                      {prod.photos[0] ? (
                        <img loading="lazy" decoding="async" src={prod.photos[0]} alt={prod.titre} className="w-full h-full object-cover transition-transform duration-300 hover:scale-105" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl">ðŸ“¦</div>
                      )}
                      {prod.prix_promo && (
                        <span className="absolute top-2 left-2 badge badge-orange text-xs">Promo</span>
                      )}
                    </div>
                    <div className="product-card-body">
                      {prod.boutiques && (
                        <div className="product-card-boutique">
                          <Store size={11} />
                          {prod.boutiques.nom}
                          {prod.boutiques.est_verifiee && <span className="text-green-500 text-xs">âœ“</span>}
                        </div>
                      )}
                      <div className="product-card-title">{prod.titre}</div>
                      <div className="product-card-price">
                        <span className="price-main">{formatPrix(prod.prix_promo ?? prod.prix)}</span>
                        {prod.prix_promo && <span className="price-promo">{formatPrix(prod.prix)}</span>}
                      </div>
                      {prod.stock < 5 && prod.stock > 0 && (
                        <p className="text-xs text-orange-500 mt-1">Plus que {prod.stock} en stock !</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}

        {/* â”€â”€ RÃ©sultats BOUTIQUES â”€â”€â”€ */}
        {!loading && view === "boutiques" && (
          <>
            {boutiques.length === 0 ? (
              <div className="text-center py-20">
                <div className="text-5xl mb-4">ðŸª</div>
                <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730] mb-2">
                  Aucune boutique dans cette catÃ©gorie
                </h3>
                <p className="text-gray-400 mb-4">Soyez le premier Ã  ouvrir une boutique !</p>
                <Link href="/register?type=commercant" className="btn btn-primary no-underline">
                  Ouvrir ma boutique
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                {boutiques.map((bout) => (
                  <Link
                    key={bout.id}
                    href={`/boutique/${bout.slug}`}
                    className="shop-card no-underline block"
                  >
                    {/* BanniÃ¨re */}
                    <div
                      className="shop-card-banner relative"
                      style={{
                        background: bout.banniere_url
                          ? `url(${bout.banniere_url}) center/cover`
                          : `linear-gradient(135deg, hsl(${bout.nom.charCodeAt(0) * 3 % 360}, 60%, 45%) 0%, hsl(${bout.nom.charCodeAt(0) * 5 % 360}, 50%, 35%) 100%)`
                      }}
                    >
                      {bout.logo_url ? (
                        <img loading="lazy" decoding="async" src={bout.logo_url} alt={bout.nom} className="shop-card-logo" />
                      ) : (
                        <div className="shop-card-logo flex items-center justify-center text-2xl">
                          {getCategorieEmoji(bout.categorie)}
                        </div>
                      )}
                    </div>

                    <div className="shop-card-body">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="shop-card-name">{bout.nom}</div>
                          <div className="shop-card-category">{getCategorieLabel(bout.categorie)}</div>
                        </div>
                        {bout.est_verifiee && (
                          <span className="badge badge-green text-xs flex-shrink-0">âœ“ VÃ©rifiÃ©</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        {bout.note_moyenne > 0 ? (
                          <div className="flex items-center gap-1 text-sm">
                            <Star size={13} className="text-yellow-400 fill-yellow-400" />
                            <span className="font-semibold text-gray-700">{bout.note_moyenne.toFixed(1)}</span>
                            <span className="text-gray-400">({bout.nombre_avis})</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">Nouvelle boutique</span>
                        )}
                        {bout.adresse && (
                          <div className="flex items-center gap-1 text-xs text-gray-400">
                            <MapPin size={11} />
                            {bout.adresse.split(",")[0]}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function CataloguePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 36, height: 36, borderWidth: 3 }} />
      </div>
    }>
      <CatalogueContent />
    </Suspense>
  );
}
