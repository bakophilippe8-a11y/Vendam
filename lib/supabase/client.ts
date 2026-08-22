/* ====================================================================
 * ⚠️ FICHIER DUPLIQUÉ (Vendam & Admin Vendam) ⚠️
 * Ce fichier est partagé entre le projet public et le projet admin.
 * Toute modification ici DOIT être reportée manuellement dans l'autre projet.
 * ==================================================================== */
import { createBrowserClient } from '@supabase/ssr'

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return Boolean(url && !url.includes("your-project.supabase.co") && url.startsWith("https://"));
}

export function createClient() {
  const url = isSupabaseConfigured()
    ? process.env.NEXT_PUBLIC_SUPABASE_URL!
    : 'https://placeholder-project.supabase.co';

  const anonKey = isSupabaseConfigured()
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    : 'placeholder-anon-key';

  return createBrowserClient(url, anonKey);
}
