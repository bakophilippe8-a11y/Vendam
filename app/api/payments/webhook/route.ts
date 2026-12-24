import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/payment/aggregator";
import { createAdminClient } from "@/lib/supabase/admin";
import { ABONNEMENT_PRIX } from "@/lib/constants";

/**
 * Webhook de l'agrégateur. Signature HMAC vérifiée + idempotence par transaction_id.
 * C'est le seul endroit qui peut activer un abonnement Premium ou un séquestre en production.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-webhook-signature");
  const timestamp = req.headers.get("x-webhook-timestamp");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  // Rejet des rejeus si un horodatage est fourni (dérive > 5 min).
  if (timestamp) {
    const ts = Number(timestamp);
    if (!Number.isFinite(ts) || Math.abs(Date.now() - (ts < 1e12 ? ts * 1000 : ts)) > 5 * 60 * 1000) {
      return NextResponse.json({ error: "Horodatage expiré" }, { status: 401 });
    }
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide" }, { status: 400 });
  }

  const reference = typeof payload.reference === "string" ? payload.reference : "";
  const status = String(payload.status ?? "").toUpperCase();
  const transactionId = typeof payload.transaction_id === "string" ? payload.transaction_id : reference;
  const montant = payload.amount !== undefined ? Number(payload.amount) : null;
  const succeeded = status === "SUCCESS" || status === "APPROVED" || status === "COMPLETED";

  if (!reference || !transactionId) {
    return NextResponse.json({ error: "Référence manquante" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Idempotence : un transaction_id déjà traité n'est jamais réappliqué.
  const { data: inserted, error: idemError } = await admin
    .from("webhooks_traites")
    .insert({ transaction_id: transactionId, reference })
    .select("transaction_id")
    .maybeSingle();
  if (idemError) {
    // Conflit de clé primaire = rejeu : on répond 200 sans réappliquer.
    if (idemError.code === "23505") {
      return NextResponse.json({ received: true, duplicate: true });
    }
    console.error("webhook: idempotence", idemError);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
  if (!inserted) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  // Vérification du montant quand il est transmis.
  const vipMatch = /^VENDAM-VIP-([0-9a-f-]{36})-/.exec(reference);
  const orderMatch = /^VENDAM-ORDER-([0-9a-f-]{36})-/.exec(reference);
  if (succeeded && montant !== null && Number.isFinite(montant)) {
    if (vipMatch && montant !== ABONNEMENT_PRIX) {
      return NextResponse.json({ error: "Montant incohérent" }, { status: 400 });
    }
    if (orderMatch) {
      const { data: cmd } = await admin
        .from("commandes")
        .select("montant_total")
        .eq("id", orderMatch[1])
        .maybeSingle();
      if (cmd && montant !== Number(cmd.montant_total)) {
        return NextResponse.json({ error: "Montant incohérent" }, { status: 400 });
      }
    }
  }

  let activated = false;
  let escrowUpdated = false;

  try {
    if (vipMatch && succeeded) {
      const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await admin
        .from("commercants")
        .update({ type_abonnement: "premium", date_expiration_premium: expires })
        .eq("utilisateur_id", vipMatch[1]);
      if (error) throw error;
      activated = true;
    }

    if (orderMatch) {
      if (succeeded) {
        const { data: ok, error } = await admin.rpc("confirmer_escrow", { p_order_id: orderMatch[1] });
        if (error) throw error;
        escrowUpdated = Boolean(ok);
      } else {
        // Échec : jamais de régression d'un état déjà libéré ou remboursé.
        const { error } = await admin
          .from("commandes")
          .update({ statut_paiement: "en_attente" })
          .eq("id", orderMatch[1])
          .eq("statut_paiement", "en_attente");
        if (error) throw error;
      }
    }

    // Traçabilité : on ne stocke que des champs whitelistés, jamais le payload brut.
    const { error: txError } = await admin
      .from("transactions")
      .update({
        statut: succeeded ? "complete" : "echoue",
        reference_externe: transactionId,
        metadata: { webhook_status: status, amount: montant, currency: payload.currency ?? null },
      })
      .eq("reference_externe", reference);
    if (txError) throw txError;

    return NextResponse.json({ received: true, activated, escrowUpdated });
  } catch (error) {
    console.error("webhook: traitement", error);
    // Supprimer la marque d'idempotence pour permettre un retry de l'agrégateur.
    await admin.from("webhooks_traites").delete().eq("transaction_id", transactionId);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
