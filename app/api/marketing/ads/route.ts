import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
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
    const { plateforme, produit_id, budget, contenu_texte } = body;

    if (!plateforme || !budget) {
      return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
    }

    if (Number(budget) < 15000) {
      return NextResponse.json({ error: "Le budget minimum est de 15 000 FCFA" }, { status: 400 });
    }

    // ==========================================
    // PHASE 7 : MODE SIMULATION
    // Aucun appel CinetPay n'est effectué ici tant que 
    // la Phase 8 (Intégration Meta & CinetPay Prod) n'est pas active.
    // La campagne est sauvegardée en mode "brouillon" ou "test".
    // ==========================================

    const { data, error } = await supabase
      .from("campagnes")
      .insert({
        boutique_id: boutique.id,
        produit_id: produit_id || null,
        type: 'post_texte', // Peut inclure lien image plus tard
        plateforme: plateforme,
        contenu_texte: contenu_texte || `Campagne sponsorisée (Budget: ${budget} FCFA)`,
        statut: 'brouillon' // Reste en brouillon tant que non payé
      })
      .select()
      .single();

    if (error) {
      console.error("Erreur insertion campagne sponsorisée:", error);
      return NextResponse.json({ error: "Erreur serveur lors de la sauvegarde" }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: "Simulation réussie. La campagne a été enregistrée en brouillon.",
      campagne: data 
    });

  } catch (error) {
    console.error("Marketing Ads API Error:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
