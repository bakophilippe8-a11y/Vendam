import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { paymentGateway, type PaymentOperator } from "@/lib/payment/aggregator";
import { rateLimit } from "@/lib/rate-limit";
import { netVendeur, tauxCommission } from "@/lib/commission";

const OPERATORS: PaymentOperator[] = ["orange", "moov", "coris", "card", "ligdicash", "fedapay"];

type Item = { produit_id: string; quantite: number };

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    if (!rateLimit(`checkout:${user.id}`, 8, 60_000)) {
      return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
    }

    const body = await req.json();
    const rawItems: Item[] = Array.isArray(body.items) ? body.items : [];
    const adresse = typeof body.adresse_livraison === "string" ? body.adresse_livraison.trim().slice(0, 500) : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 1000) : "";
    const operator = body.operator as PaymentOperator;
    const phone = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";

    if (!rawItems.length || rawItems.length > 50 || !adresse) {
      return NextResponse.json({ error: "Panier invalide." }, { status: 400 });
    }
    if (!OPERATORS.includes(operator) || (operator !== "card" && phone.replace(/[^0-9]/g, "").length < 8)) {
      return NextResponse.json({ error: "Opérateur ou numéro invalide." }, { status: 400 });
    }
    for (const it of rawItems) {
      if (typeof it?.produit_id !== "string" || !Number.isInteger(it.quantite) || it.quantite < 1 || it.quantite > 99) {
        return NextResponse.json({ error: "Article invalide." }, { status: 400 });
      }
    }

    // Agréger les doublons pour éviter de facturer deux fois un même produit
    // sans décrémenter le stock deux fois.
    const qtyByProduct = new Map<string, number>();
    for (const it of rawItems) {
      qtyByProduct.set(it.produit_id, (qtyByProduct.get(it.produit_id) ?? 0) + it.quantite);
    }
    const items = [...qtyByProduct].map(([produit_id, quantite]) => ({ produit_id, quantite }));
    const ids = items.map((i) => i.produit_id);

    const admin = createAdminClient();

    // Les prix viennent de la base, jamais du navigateur.
    const { data: produits, error: prodErr } = await admin
      .from("produits")
      .select("id, titre, prix, est_actif, stock, boutique_id, boutiques(commercant_id, commercants(type_abonnement))")
      .in("id", ids);
    if (prodErr) throw prodErr;
    if (!produits || produits.length !== ids.length) {
      return NextResponse.json({ error: "Un produit n'est plus disponible." }, { status: 400 });
    }

    const { data: config, error: configErr } = await admin
      .from("parametres_plateforme")
      .select("commission_gratuite, commission_premium")
      .limit(1)
      .maybeSingle();
    if (configErr) throw configErr;

    let total = 0;
    const lines: { produit_id: string; boutique_id: string; quantite: number; prix_unitaire: number; montant_commercant: number }[] = [];

    for (const it of items) {
      const p = produits.find((x) => x.id === it.produit_id);
      if (!p?.est_actif) return NextResponse.json({ error: "Produit indisponible." }, { status: 400 });
      if (p.stock !== null && Number(p.stock) < it.quantite) {
        return NextResponse.json({ error: `Stock insuffisant pour ${p.titre}.` }, { status: 400 });
      }
      const boutique = Array.isArray(p.boutiques) ? p.boutiques[0] : p.boutiques;
      const commercant = boutique?.commercants
        ? Array.isArray(boutique.commercants) ? boutique.commercants[0] : boutique.commercants
        : null;
      const premium = commercant?.type_abonnement === "premium";
      const taux = tauxCommission(premium, config);
      const brut = Number(p.prix) * it.quantite;
      total += brut;
      lines.push({
        produit_id: p.id,
        boutique_id: p.boutique_id,
        quantite: it.quantite,
        prix_unitaire: Number(p.prix),
        montant_commercant: netVendeur(brut, taux),
      });
    }

    const commission = total - lines.reduce((s, l) => s + l.montant_commercant, 0);

    const { data: order, error: orderErr } = await supabase
      .from("commandes")
      .insert({
        client_id: user.id,
        statut: "en_attente",
        statut_paiement: "en_attente",
        montant_total: total,
        commission_vendam: commission,
        adresse_livraison: adresse,
        notes,
      })
      .select("id")
      .single();
    if (orderErr || !order) throw orderErr ?? new Error("Création commande impossible");

    const { error: itemsErr } = await supabase
      .from("commande_items")
      .insert(lines.map((l) => ({ ...l, commande_id: order.id })));
    if (itemsErr) throw itemsErr;

    const reference = `VENDAM-ORDER-${order.id}-${randomUUID()}`;
    const payment = await paymentGateway.processPayment({
      amount: total,
      currency: "XOF",
      phoneNumber: phone,
      operator,
      transactionReference: reference,
      description: `Commande Vendam ${order.id}`,
      customerEmail: user.email,
    });

    const { error: txError } = await admin.from("transactions").insert({
      commande_id: order.id,
      provider: paymentGateway.getMode() === "sandbox" ? "test" : "cinetpay",
      reference_externe: reference,
      statut: payment.success ? "en_attente" : "echoue",
      montant: total,
      metadata: { mode: paymentGateway.getMode(), transactionId: payment.transactionId, operator },
    });
    if (txError) throw txError;

    // En production, seul le webhook signé confirme le séquestre et le stock.
    // En sandbox, on applique la même transaction atomique pour que la démo fonctionne.
    let escrow = false;
    if (payment.success && paymentGateway.getMode() === "sandbox") {
      const { data: ok, error: rpcError } = await admin.rpc("confirmer_escrow", { p_order_id: order.id });
      if (rpcError) throw rpcError;
      escrow = Boolean(ok);
    }

    return NextResponse.json({
      success: payment.success,
      orderId: order.id,
      reference,
      demo: paymentGateway.getMode() === "sandbox",
      message: payment.success
        ? escrow
          ? "Paiement simulé : les fonds sont bloqués jusqu'à confirmation de la livraison."
          : "Invitation de paiement envoyée. Les fonds seront bloqués après confirmation réelle."
        : payment.message,
    });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json({ error: "Erreur lors du paiement." }, { status: 500 });
  }
}
