import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Vérifie que l'utilisateur courant est authentifié et administrateur.
 * La table admins et la table admin_roles sont toutes deux reconnues (RLS is_admin()).
 * À utiliser uniquement dans des routes serveur ou Server Components.
 */
export async function getAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient();
  const [{ data: primary }, { data: legacy }] = await Promise.all([
    admin.from("admins").select("utilisateur_id").eq("utilisateur_id", user.id).maybeSingle(),
    admin.from("admin_roles").select("utilisateur_id").eq("utilisateur_id", user.id).maybeSingle(),
  ]);
  if (!primary && !legacy) return null;
  return user;
}
