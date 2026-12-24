export type CommissionConfig = {
  commission_gratuite?: number | string | null;
  commission_premium?: number | string | null;
};

/** Taux de commission en % selon le plan du vendeur. */
export function tauxCommission(premium: boolean, config?: CommissionConfig | null): number {
  const value = premium ? config?.commission_premium : config?.commission_gratuite;
  if (value === null || value === undefined || value === "") {
    return premium ? 10 : 15;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return premium ? 10 : 15;
  }
  return parsed;
}

/** Montant net reversé au vendeur pour un montant donné. */
export function netVendeur(montant: number, taux: number): number {
  return Math.round(montant * (1 - taux / 100));
}
