import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  if (!rateLimit(`search:${clientIp(req)}`, 60, 60_000)) {
    return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
  }

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const categorie = (url.searchParams.get("categorie") ?? "").trim().slice(0, 80);
  const minRaw = url.searchParams.get("prix_min");
  const maxRaw = url.searchParams.get("prix_max");
  const limitRaw = Number(url.searchParams.get("limit") ?? "40");

  const prixMin = minRaw !== null ? Number(minRaw) : undefined;
  const prixMax = maxRaw !== null ? Number(maxRaw) : undefined;
  if (
    (prixMin !== undefined && (!Number.isFinite(prixMin) || prixMin < 0)) ||
    (prixMax !== undefined && (!Number.isFinite(prixMax) || prixMax < 0)) ||
    (prixMin !== undefined && prixMax !== undefined && prixMin > prixMax) ||
    !Number.isFinite(limitRaw) || limitRaw < 1
  ) {
    return NextResponse.json({ error: "Paramètres de recherche invalides." }, { status: 400 });
  }
  const limit = Math.min(Math.floor(limitRaw), 100);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ error: "Supabase non configuré." }, { status: 503 });
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: () => {},
    },
  });

  // jointure interne : le filtre catégorie est appliqué en SQL, avant la limite.
  // Le typage généré par Supabase n'est pas disponible dans ce dépôt.
  const build = (countOnly = false): any => {
    let query = supabase
      .from("produits")
      .select(
        countOnly
          ? "id"
          : `id, titre, description, prix, prix_promo, photos, stock,
             boutiques!inner (id, nom, slug, logo_url, est_verifiee, categorie, adresse)`,
        countOnly ? { head: true, count: "exact" } : {}
      )
      .eq("est_actif", true);

    if (q) {
      query = query.textSearch("search_vector", q, { type: "websearch", config: "french" });
    }
    if (categorie) query = query.eq("boutiques.categorie", categorie);
    if (prixMin !== undefined) query = query.gte("prix", prixMin);
    if (prixMax !== undefined) query = query.lte("prix", prixMax);
    if (!countOnly) query = query.order("created_at", { ascending: false }).limit(limit);
    return query;
  };

  const [resultsResponse, countResponse] = await Promise.all([build(), build(true)]);

  if (resultsResponse.error) {
    return NextResponse.json({ error: resultsResponse.error.message }, { status: 500 });
  }

  return NextResponse.json({
    results: resultsResponse.data ?? [],
    total: countResponse.count ?? (resultsResponse.data ?? []).length,
    query: q,
    limit,
  });
}
