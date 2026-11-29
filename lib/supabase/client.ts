
/* ====================================================================
 * ⚠️ FICHIER DUPLIQUÉ (Vendam & Admin Vendam) ⚠️
 * Ce fichier est partagé entre le projet public et le projet admin.
 * Toute modification ici DOIT être reportée manuellement dans l'autre projet.
 * ==================================================================== */
import { createBrowserClient } from '@supabase/ssr'

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && anonKey && !url.includes("your-project.supabase.co") && url.startsWith("https://"));
}

export function createClient() {
  const url = isSupabaseConfigured()
    ? process.env.NEXT_PUBLIC_SUPABASE_URL!
    : 'https://placeholder-project.supabase.co';

  const anonKey = isSupabaseConfigured()
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    : 'placeholder-anon-key';

  if (!isSupabaseConfigured()) {
    console.warn("Supabase n'est pas configuré : NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY sont requis.");
  }

  return createBrowserClient(url, anonKey);
}
