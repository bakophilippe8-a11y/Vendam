// Constantes partagées dans toute l'application Vendam

export const CATEGORIES = [
  {
    id: "cosmetique & beaute",
    nom: "Cosmétique & Beauté",
    emoji: "💄",
    description: "Soins, maquillage, parfums",
  },
  {
    id: "technologie & electronique",
    nom: "Technologie",
    emoji: "📱",
    description: "Téléphones, accessoires, électronique",
  },
  {
    id: "instruments_gadgets",
    nom: "Gadgets & Instruments",
    emoji: "🎸",
    description: "Instruments numériques, gadgets",
  },
  {
    id: "restauration_food",
    nom: "Restauration & Food",
    emoji: "🍽️",
    description: "Restaurants, traiteurs, livraison",
  },
  {
    id: "mode & vetements",
    nom: "Mode & Vêtements",
    emoji: "👗",
    description: "Wax, tenues, chaussures, sacs",
  },
  {
    id: "maison & decoration",
    nom: "Maison & Décoration",
    emoji: "🏠",
    description: "Mobilier, art, décoration intérieure",
  },
  {
    id: "location de voiture",
    nom: "Location de Voiture",
    emoji: "🚗",
    description: "Véhicules et transports",
  },
  {
    id: "autre",
    nom: "Autre",
    emoji: "🛍️",
    description: "Tous les autres secteurs",
  },
] as const;

export type CategorieId = (typeof CATEGORIES)[number]["id"];

// Source unique de vérité pour la tarification (alignée avec les CGU et /tarifs)
export const COMMISSION_TAUX_STANDARD = 0.15; // 15 % par vente, plan gratuit
export const COMMISSION_TAUX_VIP = 0.10; // 10 % par vente, plan Premium
export const ABONNEMENT_PRIX = 15000; // FCFA / mois
export const BUDGET_PUBLICITE_MIN = 15000; // FCFA, minimum campagne publicitaire
export const TAUX_FRAIS_RETRAIT = 0.05; // 5 % sur la tranche au-delà du seuil d'alerte

// Parrainage & Affiliation
export const PARRAINAGE_BONUS = {
  INSCRIPTION_PARRAIN: 200,    // Le parrain gagne 200 FCFA quand qqn s'inscrit avec son lien
  BIENVENUE_FILLEUL: 100,      // Le filleul gagne 100 FCFA de bienvenue
  PREMIERE_COMMANDE: 200,      // Le parrain gagne 200 FCFA sur la 1ère commande payée du filleul
  COMMANDE_SUIVANTE: 100,      // Le parrain gagne 100 FCFA sur les commandes suivantes
};

// Retraits
export const SEUILS_RETRAIT = {
  VENTES_MIN: 2000,
  PARRAINAGE_MIN: 1500,
  RETRAIT_MANUEL_ALERTE: 100000, // À partir de 100k, validation manuelle requise
};

export const STATUTS_COMMANDE = [
  { id: "en_attente", label: "En attente", color: "badge-gold" },
  { id: "confirmee", label: "Confirmée", color: "badge-green" },
  { id: "en_preparation", label: "En préparation", color: "badge-orange" },
  { id: "expediee", label: "Expédiée", color: "badge-orange" },
  { id: "livree", label: "Livrée", color: "badge-green" },
  { id: "annulee", label: "Annulée", color: "badge-gray" },
] as const;

export function formatPrix(montant: number): string {
  return new Intl.NumberFormat("fr-BF", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(montant) + " FCFA";
}

export function getCategorieLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.nom ?? id;
}

export function getCategorieEmoji(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.emoji ?? "🛍️";
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
