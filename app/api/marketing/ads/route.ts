import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { BUDGET_PUBLICITE_MIN } from "@/lib/constants";

const PLATEFORMES = ["whatsapp", "facebook", "tiktok", "instagram"] as const;

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    if (!rateLimit(`ads:${user.id}`, 10, 60_000)) {
      return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
    }

    const { data: commercant } = await supabase
      .from("commercants")
      .select("id")
      .eq("utilisateur_id", user.id)
      .single();
    if (!commercant) {
      return NextResponse.json({ error: "Compte commerçant introuvable" }, { status: 403 });
    }
    const { data: boutique } = await supabase
      .from("boutiques")
      .select("id")
      .eq("commercant_id", commercant.id)
      .single();
    if (!boutique) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    const body = await req.json();
    const plateforme = body.plateforme;
    const budget = Number(body.budget);
    const produitId = typeof body.produit_id === "string" ? body.produit_id : null;
    const contenuTexte =
      typeof body.contenu_texte === "string" ? body.contenu_texte.trim().slice(0, 5000) : "";

    if (!PLATEFORMES.includes(plateforme)) {
      return NextResponse.json({ error: "Plateforme invalide." }, { status: 400 });
    }
    if (!Number.isFinite(budget) || budget < BUDGET_PUBLICITE_MIN) {
      return NextResponse.json(
        { error: `Le budget minimum est de ${BUDGET_PUBLICITE_MIN.toLocaleString("fr-BF")} FCFA` },
        { status: 400 }
      );
    }

    if (produitId) {
      const { data: produit } = await supabase
        .from("produits")
        .select("id")
        .eq("id", produitId)
        .eq("boutique_id", boutique.id)
        .maybeSingle();
      if (!produit) {
        return NextResponse.json({ error: "Produit introuvable dans votre boutique." }, { status: 400 });
      }
    }

    const { data, error } = await supabase
      .from("campagnes")
      .insert({
        boutique_id: boutique.id,
        produit_id: produitId,
        type: "post_texte",
        plateforme,
        contenu_texte: contenuTexte || `Campagne sponsorisée (Budget: ${budget} FCFA)`,
        statut: "brouillon",
      })
      .select()
      .single();

    if (error) {
      console.error("Erreur insertion campagne sponsorisée:", error);
      return NextResponse.json({ error: "Erreur serveur lors de la sauvegarde" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Demande de campagne enregistrée en brouillon, en attente de paiement et de validation.",
      campagne: data,
    });
  } catch (error) {
    console.error("Marketing Ads API Error:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
