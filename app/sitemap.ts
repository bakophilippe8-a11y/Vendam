import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://vendam.africa";
  const routes: MetadataRoute.Sitemap = [
    "", "/catalogue", "/categories", "/comment-ca-marche", "/fiabilite",
    "/tarifs", "/videos", "/cgu", "/mentions-legales", "/confidentialite",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("placeholder")) return routes;

  try {
    const db = createClient(url, key);
    const [{ data: boutiques }, { data: produits }] = await Promise.all([
      db.from("boutiques").select("id, slug, updated_at").eq("est_active", true),
      db.from("produits").select("id, boutique_id, updated_at").eq("est_actif", true),
    ]);
    const slugs = new Map((boutiques ?? []).map((b: any) => [b.id, b.slug]));
    const boutiqueRoutes = (boutiques ?? [])
      .filter((b: any) => b.slug)
      .map((b: any) => ({
        url: `${base}/boutique/${b.slug}`,
        lastModified: new Date(b.updated_at ?? Date.now()),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }));
    const produitRoutes = (produits ?? [])
      .filter((p: any) => slugs.has(p.boutique_id))
      .map((p: any) => ({
        url: `${base}/boutique/${slugs.get(p.boutique_id)}/produit/${p.id}`,
        lastModified: new Date(p.updated_at ?? Date.now()),
        changeFrequency: "weekly" as const,
        priority: 0.9,
      }));
    return [...routes, ...boutiqueRoutes, ...produitRoutes];
  } catch {
    return routes;
  }
}
