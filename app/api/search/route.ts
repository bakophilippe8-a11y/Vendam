
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const categorie = url.searchParams.get("categorie") ?? "";
  const prixMin = url.searchParams.get("prix_min");
  const prixMax = url.searchParams.get("prix_max");
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "40"), 100);

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Route handler can set cookies; ignore read-only contexts.
          }
        },
      },
    }
  );

  let query = supabase
    .from("produits")
    .select(`
      id, titre, description, prix, prix_promo, photos, stock,
      boutiques (id, nom, slug, logo_url, est_verifiee, categorie, adresse)
    `)
    .eq("est_actif", true);

  // Full-text search PostgreSQL (français, sans accents)
  if (q) {
    query = query.textSearch("search_vector", q, {
      type: "websearch",
      config: "french",
    });
  }

  if (prixMin) query = query.gte("prix", parseInt(prixMin));
  if (prixMax) query = query.lte("prix", parseInt(prixMax));

  query = query.order("created_at", { ascending: false }).limit(limit);

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Filtrer par catégorie côté JS si besoin (la FK join ne filtre pas directement)
  let results: any[] = data ?? [];
  if (categorie) {
    results = results.filter((p: any) => p.boutiques?.categorie === categorie);
  }

  return NextResponse.json({
    results,
    total: results.length,
    query: q,
  });
}
