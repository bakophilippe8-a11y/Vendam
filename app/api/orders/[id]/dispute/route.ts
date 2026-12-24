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
      .select("client_id, statut, statut_paiement")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("dispute: lecture commande", error);
      return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
    if (!commande) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    if (commande.client_id !== user.id) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    if (commande.statut === "livree" || commande.statut === "litige" || commande.statut_paiement !== "bloque_escrow") {
      return NextResponse.json({ error: "Aucun litige possible sur cette commande" }, { status: 400 });
    }

    // Créer le litige d'abord : si l'insert échoue, les fonds restent bloqués sans recours.
    const { error: disputeError } = await admin.from("litiges").insert({
      commande_id: id,
      client_id: user.id,
      motif: "Contestation acheteur",
      statut: "en_cours",
    });
    if (disputeError) {
      console.error("dispute: insertion litige", disputeError);
      return NextResponse.json({ error: "Impossible d'ouvrir le litige" }, { status: 500 });
    }

    const { error: updateError } = await admin
      .from("commandes")
      .update({ statut_paiement: "litige" })
      .eq("id", id)
      .eq("statut_paiement", "bloque_escrow");
    if (updateError) {
      console.error("dispute: mise à jour commande", updateError);
      return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Litige ouvert. Les fonds restent bloqués." });
  } catch (error) {
    console.error("dispute:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
