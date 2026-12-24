import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

async function count(admin: ReturnType<typeof createAdminClient>, table: string, filter?: [string, unknown]) {
  let q = admin.from(table).select("id", { count: "exact", head: true });
  if (filter) q = q.eq(filter[0], filter[1] as string);
  const { count: n, error } = await q;
  if (error) throw error;
  return n ?? 0;
}

export async function GET() {
  try {
    if (!(await getAdminUser())) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const admin = createAdminClient();
    const [utilisateurs, boutiques, commandes, produits, kycEnAttente, retraitsEnAttente, litigesOuverts] = await Promise.all([
      count(admin, "utilisateurs"),
      count(admin, "boutiques"),
      count(admin, "commandes"),
      count(admin, "produits"),
      count(admin, "documents_verification", ["statut", "en_attente"]),
      count(admin, "retraits", ["statut", "en_attente"]),
      count(admin, "litiges", ["statut", "en_cours"]),
    ]);
    return NextResponse.json({
      utilisateurs, boutiques, commandes, produits,
      kycEnAttente, retraitsEnAttente, litigesOuverts,
    });
  } catch (error) {
    console.error("admin/overview:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
