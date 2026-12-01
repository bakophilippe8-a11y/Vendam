import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { SEUILS_RETRAIT, TAUX_FRAIS_RETRAIT } from "@/lib/constants";
import type { PaymentOperator } from "@/lib/payment/aggregator";

const OPERATORS: PaymentOperator[] = ["orange", "moov", "coris", "ligdicash", "fedapay"];

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    if (!rateLimit(`retrait:${user.id}`, 5, 60_000)) {
      return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
    }

    const body = await req.json();
    const montant = Number(body.montant);
    const operator = body.operator as PaymentOperator;
    const phone = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
    const typeSolde = body.typeSolde === "parrainage" ? "parrainage" : "ventes";

    if (!Number.isInteger(montant) || montant <= 0) {
      return NextResponse.json({ error: "Montant invalide." }, { status: 400 });
    }
    if (!OPERATORS.includes(operator) || !phone) {
      return NextResponse.json({ error: "Opérateur ou numéro invalide." }, { status: 400 });
    }
    const seuil = typeSolde === "ventes" ? SEUILS_RETRAIT.VENTES_MIN : SEUILS_RETRAIT.PARRAINAGE_MIN;
    if (montant < seuil) {
      return NextResponse.json({ error: `Le retrait minimum est de ${seuil} FCFA.` }, { status: 400 });
    }

    const { data: commercant } = await supabase
      .from("commercants")
      .select("id")
      .eq("utilisateur_id", user.id)
      .single();
    if (!commercant) {
      return NextResponse.json({ error: "Compte commerçant introuvable." }, { status: 403 });
    }

    // Vérification du solde côté serveur : on ne fait pas confiance au navigateur.
    const { data: boutique } = await supabase
      .from("boutiques")
      .select("id")
      .eq("commercant_id", commercant.id)
      .single();
    let disponible = 0;
    if (boutique) {
      const { data: ventes } = await supabase
        .from("commande_items")
        .select("montant_commercant, commandes!inner(statut)")
        .eq("boutique_id", boutique.id)
        .in("commandes.statut", ["livree", "confirmee"]);
      for (const v of ventes ?? []) disponible += Number(v.montant_commercant ?? 0);
    }
    if (typeSolde === "ventes") {
      const { data: dejaRetires } = await supabase
        .from("retraits")
        .select("montant")
        .eq("commercant_id", commercant.id)
        .eq("type_solde", "ventes")
        .neq("statut", "rejete");
      for (const r of dejaRetires ?? []) disponible -= Number(r.montant ?? 0);
      if (montant > Math.max(0, disponible)) {
        return NextResponse.json({ error: "Montant supérieur à votre solde disponible." }, { status: 400 });
      }
    }

    const frais = montant > SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE
      ? Math.round((montant - SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE) * TAUX_FRAIS_RETRAIT)
      : 0;

    const { data, error } = await supabase
      .from("retraits")
      .insert({
        commercant_id: commercant.id,
        montant,
        frais,
        frais_pourcentage: frais > 0 ? TAUX_FRAIS_RETRAIT * 100 : 0,
        moyen_paiement: operator,
        numero_compte_mobile: phone,
        type_solde: typeSolde,
        type_retrait: "standard",
        statut: "en_attente",
        est_alerte_elevee: montant >= SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE,
        solde_au_moment_retrait: Math.max(0, disponible),
      })
      .select("id, statut, montant, frais")
      .single();

    if (error) {
      console.error("Erreur création retrait:", error);
      return NextResponse.json({ error: "Erreur lors de l'enregistrement." }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      retrait: data,
      message: "Demande de retrait enregistrée. Le versement sera effectué après validation.",
    });
  } catch (error) {
    console.error("Withdrawal error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur interne" },
      { status: 500 }
    );
  }
}
