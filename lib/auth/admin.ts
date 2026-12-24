import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Vérifie que l'utilisateur courant est authentifié et administrateur
 * (table public.admins, seule source de vérité alignée sur is_admin() et assertAdmin()).
 * À utiliser uniquement dans des routes serveur ou Server Components.
 */
export async function getAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("admins")
    .select("utilisateur_id")
    .eq("utilisateur_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("getAdminUser: lecture admins impossible", error);
    throw new Error("Service d'administration indisponible");
  }
  return data ? user : null;
}
