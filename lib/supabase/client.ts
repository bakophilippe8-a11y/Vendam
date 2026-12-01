/* ====================================================================
 * ⚠️ FICHIER PARTAGÉ (Vendam & Admin Vendam) — garder les deux en sync.
 * Ce client navigateur utilise uniquement la clé anonyme : la sécurité
 * des données est assurée par les politiques RLS de Supabase.
 * ==================================================================== */
import { createBrowserClient } from "@supabase/ssr";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      key &&
      url.startsWith("https://") &&
      !url.includes("your-project.supabase.co") &&
      !key.includes("your-anon-key")
  );
}

export function createClient() {
  if (!isSupabaseConfigured()) {
    // Pendant le prerender (sans variables d'environnement), on fournit un
    // client inerte pour que le build puisse aboutir. Dans le navigateur, on
    // échoue vite : une config manquante doit être visible immédiatement.
    if (typeof window === "undefined") {
      return createBrowserClient("https://placeholder.supabase.co", "placeholder-anon-key");
    }
    throw new Error(
      "Supabase n'est pas configuré. Définissez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY dans .env.local."
    );
  }
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
