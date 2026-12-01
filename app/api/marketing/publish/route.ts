import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

const TYPES = ["affiche", "video", "post_texte"] as const;
const PLATEFORMES = ["whatsapp", "facebook", "tiktok", "instagram"] as const;

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    if (!rateLimit(`campagne:${user.id}`, 10, 60_000)) {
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
    const type = body.type;
    const plateforme = body.plateforme;
    const contenuTexte = typeof body.contenu_texte === "string" ? body.contenu_texte.trim() : "";
    const produitId = typeof body.produit_id === "string" ? body.produit_id : null;
    const contenuUrl = typeof body.contenu_url === "string" ? body.contenu_url : null;

    if (!TYPES.includes(type) || !PLATEFORMES.includes(plateforme) || !contenuTexte || contenuTexte.length > 5000) {
      return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
    }
    if (contenuUrl && !/^https:\/\//.test(contenuUrl)) {
      return NextResponse.json({ error: "URL de contenu invalide." }, { status: 400 });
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
        type,
        plateforme,
        contenu_texte: contenuTexte,
        contenu_url: contenuUrl,
        // Aucune publication réelle n'est effectuée : la campagne reste en brouillon.
        statut: "brouillon",
      })
      .select()
      .single();

    if (error) {
      console.error("Erreur insertion campagne:", error);
      return NextResponse.json({ error: "Erreur serveur lors de la sauvegarde" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Contenu enregistré en brouillon. La publication sera disponible après paiement.",
      campagne: data,
    });
  } catch (error) {
    console.error("Marketing Publish API Error:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
