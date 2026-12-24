// ============================================================
// VENDAM — Paramètres et règles de calcul du back-office
// Les anciennes données de démonstration (localStorage, faux journaux
// d'audit, fausses transactions) ont été supprimées : elles pouvaient
// faire croire à des opérations réelles. Le service d'administration
// lit exclusivement la base de données via lib/services/admin-service.ts.
// ============================================================

import type { AdminSettings } from "./types/admin";

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  seuil_retrait_min: 2000,
  seuil_alerte_retrait: 250000,
  seuil_frais_retrait: 100000,
  taux_frais_retrait: 5.0,
  regles_confiance_auto: true,
};

/** Frais de retrait : taux appliqué uniquement à la tranche au-delà du seuil configuré. */
export function calculerFraisRetrait(
  montant: number,
  settings: AdminSettings = DEFAULT_ADMIN_SETTINGS
): { frais: number; net: number; taux: number; alerte: boolean } {
  const tranche = Math.max(0, montant - settings.seuil_frais_retrait);
  const taux = tranche > 0 ? settings.taux_frais_retrait : 0;
  const frais = Math.round(tranche * (taux / 100));
  return {
    frais,
    net: Math.max(0, montant - frais),
    taux,
    alerte: montant >= settings.seuil_alerte_retrait,
  };
}
