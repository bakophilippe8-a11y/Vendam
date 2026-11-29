
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { titre, description, prix } = await req.json();

    if (!titre) {
      return NextResponse.json({ error: "Nom du produit requis" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Prompt for West African Slogan / Hook
    const sloganPrompt = `Tu es un publicitaire de génie basé au Burkina Faso.
Rédige un slogan ultra percutant de maximum 8 mots pour une affiche publicitaire.
Le slogan doit mettre en valeur ce produit : "${titre}".
Exemples de style : "Le chic à portée de main", "Votre quotidien en plus stylé".
Donne UNIQUEMENT le slogan, pas d'introduction ni de guillemets.`;

    // Prompt for WhatsApp message
    const whatsappPrompt = `Tu es un vendeur chaleureux au Burkina Faso.
Rédige un message de prospection commerciale pour WhatsApp pour vendre ce produit : "${titre}" au prix de ${prix} FCFA.
Description : "${description ?? ''}".
Le message doit être accrocheur, rempli d'emojis pertinents, structuré (avec des puces) et se terminer par un appel à l'action invitant à passer commande.
Garde un ton amical, respectueux ("Chers clients") et authentique.
Donne UNIQUEMENT le message. Maximum 120 mots.`;

    // Prompt for Facebook/TikTok Caption with West African jargon
    const socialPrompt = `Tu es un influenceur et créateur de contenu branché à Ouagadougou.
Rédige une légende (caption) pour une publication TikTok/Facebook pour faire le buzz et vendre ce produit : "${titre}".
Prix : ${prix} FCFA.
Utilise des expressions locales d'Afrique de l'Ouest de façon naturelle et sympa (ex: "C'est chic !", "Doux de ça", "Prenez pour vous", "C'est le moment !", "Propre propre").
Ajoute des hashtags pertinents (#BurkinaFaso #Ouagadougou #ShopLocal #Vendam).
Donne UNIQUEMENT le texte de la légende. Maximum 100 mots.`;

    const [sloganResult, whatsappResult, socialResult] = await Promise.all([
      model.generateContent(sloganPrompt),
      model.generateContent(whatsappPrompt),
      model.generateContent(socialPrompt),
    ]);

    return NextResponse.json({
      slogan: sloganResult.response.text().trim().replace(/^"|"$/g, ""),
      whatsapp: whatsappResult.response.text().trim(),
      social: socialResult.response.text().trim(),
    });
  } catch (error) {
    console.error("Gemini Marketing API error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la génération marketing IA." },
      { status: 500 }
    );
  }
}
