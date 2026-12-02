import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/payment/aggregator";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Webhook de l'agrégateur. La signature HMAC est vérifiée avant tout traitement.
 * C'est le seul endroit qui peut activer un abonnement Premium.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-webhook-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide" }, { status: 400 });
  }

  const reference = typeof payload.reference === "string" ? payload.reference : "";
  const status = String(payload.status ?? "").toUpperCase();
  const transactionId = typeof payload.transaction_id === "string" ? payload.transaction_id : "";
  const succeeded = status === "SUCCESS" || status === "APPROVED" || status === "COMPLETED";

  if (!reference) {
    return NextResponse.json({ error: "Référence manquante" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Abonnement Premium : VENDAM-VIP-<userId>-<uuid>
  const vipMatch = /^VENDAM-VIP-([0-9a-f-]{36})-/.exec(reference);

  if (vipMatch && succeeded) {
    const userId = vipMatch[1];
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const { error } = await admin
      .from("commercants")
      .update({ type_abonnement: "premium", date_expiration_premium: expires })
      .eq("utilisateur_id", userId);
    if (error) {
      console.error("Activation Premium impossible:", error);
      return NextResponse.json({ error: "Erreur base de données" }, { status: 500 });
    }
  }

  // Commande : VENDAM-ORDER-<orderId>-<uuid>
  const orderMatch = /^VENDAM-ORDER-([0-9a-f-]{36})-/.exec(reference);
  if (orderMatch) {
    const orderId = orderMatch[1];
    const { error } = await admin
      .from("commandes")
      .update({ statut_paiement: succeeded ? "bloque_escrow" : "en_attente" })
      .eq("id", orderId);
    if (error) {
      console.error("Mise à jour séquestre impossible:", error);
      return NextResponse.json({ error: "Erreur base de données" }, { status: 500 });
    }
  }

  // Traçabilité de la transaction (si elle existe).
  await admin
    .from("transactions")
    .update({
      statut: succeeded ? "complete" : "echoue",
      reference_externe: transactionId || reference,
      metadata: payload,
    })
    .eq("reference_externe", reference);

  return NextResponse.json({
    received: true,
    activated: Boolean(vipMatch && succeeded),
    escrowUpdated: Boolean(orderMatch),
  });
}
