import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { SEUILS_RETRAIT, TAUX_FRAIS_RETRAIT } from "@/lib/constants";
import type { PaymentOperator } from "@/lib/payment/aggregator";

const OPERATOR_TO_METHOD: Partial<Record<PaymentOperator, string>> = {
  orange: "Orange Money",
  moov: "Moov Money",
  ligdicash: "Ligdi Cash",
  fedapay: "FedaPay",
};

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
    const moyenPaiement = OPERATOR_TO_METHOD[operator];
    const phone = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
    const typeSolde = body.typeSolde === "parrainage" ? "parrainage" : "ventes";

    if (!Number.isInteger(montant) || montant <= 0 || montant > 100_000_000) {
      return NextResponse.json({ error: "Montant invalide." }, { status: 400 });
    }
    if (!moyenPaiement || phone.replace(/[^0-9]/g, "").length < 8) {
      return NextResponse.json({ error: "Opérateur ou numéro invalide." }, { status: 400 });
    }
    const seuil = typeSolde === "ventes" ? SEUILS_RETRAIT.VENTES_MIN : SEUILS_RETRAIT.PARRAINAGE_MIN;
    if (montant < seuil) {
      return NextResponse.json({ error: `Le retrait minimum est de ${seuil} FCFA.` }, { status: 400 });
    }

    const { data: commercant, error: commErr } = await supabase
      .from("commercants")
      .select("id")
      .eq("utilisateur_id", user.id)
      .maybeSingle();
    if (commErr) {
      console.error("withdraw: commerçant", commErr);
      return NextResponse.json({ error: "Erreur serveur" }, { status: 503 });
    }
    if (!commercant) {
      return NextResponse.json({ error: "Compte commerçant introuvable." }, { status: 403 });
    }

    let disponible = 0;
    if (typeSolde === "ventes") {
      const { data: boutique, error: boutErr } = await supabase
        .from("boutiques")
        .select("id")
        .eq("commercant_id", commercant.id)
        .maybeSingle();
      if (boutErr) {
        console.error("withdraw: boutique", boutErr);
        return NextResponse.json({ error: "Erreur serveur" }, { status: 503 });
      }
      if (boutique) {
        const { data: ventes, error: ventesErr } = await supabase
          .from("commande_items")
          .select("montant_commercant, commandes!inner(statut)")
          .eq("boutique_id", boutique.id)
          .in("commandes.statut", ["livree", "confirmee"]);
        if (ventesErr) {
          console.error("withdraw: ventes", ventesErr);
          return NextResponse.json({ error: "Erreur serveur" }, { status: 503 });
        }
        for (const v of ventes ?? []) disponible += Number(v.montant_commercant ?? 0);
      }
      const { data: dejaRetires, error: retErr } = await supabase
        .from("retraits")
        .select("montant")
        .eq("commercant_id", commercant.id)
        .eq("type_solde", "ventes")
        .neq("statut", "rejete");
      if (retErr) {
        console.error("withdraw: retraits", retErr);
        return NextResponse.json({ error: "Erreur serveur" }, { status: 503 });
      }
      for (const r of dejaRetires ?? []) disponible -= Number(r.montant ?? 0);
    } else {
      const { data: profil, error: profErr } = await supabase
        .from("utilisateurs")
        .select("solde_parrainage")
        .eq("id", user.id)
        .maybeSingle();
      if (profErr) {
        console.error("withdraw: solde parrainage", profErr);
        return NextResponse.json({ error: "Erreur serveur" }, { status: 503 });
      }
      disponible = Number(profil?.solde_parrainage ?? 0);
      const { data: parrainRetires, error: prErr } = await supabase
        .from("retraits")
        .select("montant")
        .eq("commercant_id", commercant.id)
        .eq("type_solde", "parrainage")
        .neq("statut", "rejete");
      if (prErr) {
        console.error("withdraw: retraits parrainage", prErr);
        return NextResponse.json({ error: "Erreur serveur" }, { status: 503 });
      }
      for (const r of parrainRetires ?? []) disponible -= Number(r.montant ?? 0);
    }

    if (montant > Math.max(0, disponible)) {
      return NextResponse.json({ error: "Montant supérieur à votre solde disponible." }, { status: 400 });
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
        moyen_paiement: moyenPaiement,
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
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
