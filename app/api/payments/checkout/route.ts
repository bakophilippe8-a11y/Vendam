import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { paymentGateway, type PaymentOperator } from "@/lib/payment/aggregator";
import { rateLimit } from "@/lib/rate-limit";
import { ABONNEMENT_PRIX } from "@/lib/constants";

const OPERATORS: PaymentOperator[] = ["orange", "moov", "coris", "card", "ligdicash", "fedapay"];

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    if (!rateLimit(`checkout:${user.id}`, 5, 60_000)) {
      return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
    }

    const body = await req.json();
    const operator = body.operator as PaymentOperator;
    const phone = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
    if (!OPERATORS.includes(operator)) {
      return NextResponse.json({ error: "Opérateur invalide." }, { status: 400 });
    }
    if (operator !== "card" && !phone) {
      return NextResponse.json({ error: "Numéro Mobile Money requis." }, { status: 400 });
    }

    // Référence liée à l'utilisateur : le webhook pourra activer le Premium
    // uniquement après confirmation réelle de l'agrégateur.
    const reference = `VENDAM-VIP-${user.id}-${randomUUID()}`;
    const result = await paymentGateway.processPayment({
      amount: ABONNEMENT_PRIX,
      currency: "XOF",
      phoneNumber: phone,
      operator,
      transactionReference: reference,
      description: `Souscription Vendam Premium ${ABONNEMENT_PRIX.toLocaleString("fr-BF")} FCFA / mois`,
      customerEmail: user.email,
    });

    return NextResponse.json({
      ...result,
      pendingActivation: result.success,
      message: result.success
        ? "Invitation de paiement envoyée. Votre statut Premium sera activé après confirmation du paiement."
        : result.message,
    });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur lors du paiement." },
      { status: 500 }
    );
  }
}
