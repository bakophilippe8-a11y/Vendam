import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase avec le rôle service_role. À utiliser UNIQUEMENT dans des
 * routes serveur après vérification explicite de l'authenticité et des droits.
 * Ce client contourne RLS : ne jamais l'exposer au navigateur.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || serviceKey.startsWith("your-")) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY n'est pas configurée (serveur uniquement).");
  }
  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Vérifie que l'utilisateur courant est administrateur (table public.admins). */
export async function isCurrentUserAdmin(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("admins")
    .select("utilisateur_id")
    .eq("utilisateur_id", userId)
    .maybeSingle();
  return !error && Boolean(data);
}
