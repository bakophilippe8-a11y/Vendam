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

let warned = false;

export function createClient() {
  if (!isSupabaseConfigured()) {
    // Mode « démo » : l'interface reste visible sans credentials (utile pour
    // prévisualiser le site). Les appels réseau échouent simplement et un
    // avertissement explicite est affiché une seule fois dans la console.
    if (!warned && typeof window !== "undefined") {
      warned = true;
      console.warn(
        "Vendam : Supabase n'est pas configuré. Copiez .env.example vers .env.local et renseignez NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY pour charger les données."
      );
    }
    return createBrowserClient("https://placeholder.supabase.co", "placeholder-anon-key");
  }
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
