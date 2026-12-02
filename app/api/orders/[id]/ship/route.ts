import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const admin = createAdminClient();
    const { data: commercant } = await admin
      .from("commercants")
      .select("id")
      .eq("utilisateur_id", user.id)
      .maybeSingle();
    if (!commercant) return NextResponse.json({ error: "Compte vendeur introuvable" }, { status: 403 });

    const { data: items } = await admin
      .from("commande_items")
      .select("boutique_id, boutiques!inner(commercant_id)")
      .eq("commande_id", id);
    const owned = (items ?? []).some((i: any) => i.boutiques?.commercant_id === commercant.id);
    if (!owned) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

    const { error } = await admin
      .from("commandes")
      .update({ statut: "expediee" })
      .eq("id", id);
    if (error) throw error;
    return NextResponse.json({ success: true, message: "Commande expédiée." });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
