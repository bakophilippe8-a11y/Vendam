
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

    const { titre, descriptionActuelle, ameliorer } = await req.json();

    if (!titre) {
      return NextResponse.json({ error: "Titre du produit requis" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    let prompt: string;

    if (ameliorer && descriptionActuelle) {
      prompt = `Tu es un expert en commerce et marketing pour l'Afrique de l'Ouest, spécialisé dans la rédaction de fiches produits.

Améliore cette description de produit pour la rendre plus convaincante, persuasive et adaptée au marché burkinabè et africain. 
Garde un style naturel, direct et chaleureux. Pas de jargon marketing excessif.
Utilise le français simple et accessible.
La description doit donner envie d'acheter.

Produit : ${titre}
Description actuelle : ${descriptionActuelle}

Donne uniquement la description améliorée, sans introduction ni commentaire. Maximum 150 mots.`;
    } else {
      prompt = `Tu es un expert en commerce et marketing pour l'Afrique de l'Ouest.

Rédige une description de produit attrayante pour une boutique sur Vendam (marketplace burkinabè).
Style : naturel, chaleureux, persuasif. Pas de jargon. Français simple.
La description doit mentionner les avantages du produit et donner envie d'acheter.

Produit : ${titre}

Donne uniquement la description du produit, sans introduction ni commentaire. Maximum 120 mots.`;
    }

    const result = await model.generateContent(prompt);
    const description = result.response.text().trim();

    return NextResponse.json({ description });
  } catch (error) {
    console.error("Gemini API error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la génération. Vérifiez votre clé API Gemini." },
      { status: 500 }
    );
  }
}
