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
    const { data: commande, error } = await admin
      .from("commandes")
      .select("client_id, statut")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!commande) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    if (commande.client_id !== user.id) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const { error: updateError } = await admin
      .from("commandes")
      .update({ statut: "litige", statut_paiement: "litige" })
      .eq("id", id);
    if (updateError) throw updateError;

    await admin.from("litiges").insert({
      commande_id: id,
      client_id: user.id,
      motif: "Contestation acheteur",
      statut: "en_cours",
    });

    return NextResponse.json({ success: true, message: "Litige ouvert. Les fonds restent bloqués." });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
