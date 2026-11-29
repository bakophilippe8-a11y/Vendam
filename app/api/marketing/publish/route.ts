
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Récupérer la boutique de l'utilisateur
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
    const { type, plateforme, contenu_texte, produit_id, contenu_url } = body;

    if (!type || !plateforme || !contenu_texte) {
      return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("campagnes")
      .insert({
        boutique_id: boutique.id,
        produit_id: produit_id || null,
        type,
        plateforme,
        contenu_texte,
        contenu_url: contenu_url || null,
        statut: 'brouillon'
      })
      .select()
      .single();

    if (error) {
      console.error("Erreur insertion campagne:", error);
      return NextResponse.json({ error: "Erreur serveur lors de la sauvegarde" }, { status: 500 });
    }

    return NextResponse.json({ success: true, campagne: data });

  } catch (error) {
    console.error("Marketing Publish API Error:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
