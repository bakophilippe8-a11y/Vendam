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
      .select("id, client_id, statut, statut_paiement")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("confirm: lecture commande", error);
      return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
    if (!commande) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    if (commande.client_id !== user.id) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    // Sécurité séquestre : on ne libère les fonds que si le paiement est confirmé bloqué.
    if (commande.statut_paiement !== "bloque_escrow") {
      return NextResponse.json({ error: "Paiement non confirmé" }, { status: 400 });
    }
    if (!["confirmee", "expediee"].includes(commande.statut)) {
      return NextResponse.json({ error: "Cette commande ne peut pas être confirmée." }, { status: 400 });
    }

    // Mise à jour conditionnelle (idempotente, protège contre une course avec un litige).
    const { data: updated, error: updateError } = await admin
      .from("commandes")
      .update({ statut: "livree", statut_paiement: "libere" })
      .eq("id", id)
      .eq("statut_paiement", "bloque_escrow")
      .in("statut", ["confirmee", "expediee"])
      .select("id")
      .maybeSingle();
    if (updateError) {
      console.error("confirm: mise à jour", updateError);
      return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
    if (!updated) {
      return NextResponse.json({ error: "La commande a changé d'état" }, { status: 409 });
    }

    return NextResponse.json({ success: true, message: "Livraison confirmée. Les fonds sont libérés au vendeur." });
  } catch (error) {
    console.error("confirm:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
