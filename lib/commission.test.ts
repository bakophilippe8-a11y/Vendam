import { describe, expect, it } from "vitest";
import { netVendeur, tauxCommission } from "./commission";

describe("tauxCommission", () => {
  it("utilise les valeurs de la configuration", () => {
    expect(tauxCommission(false, { commission_gratuite: 15, commission_premium: 10 })).toBe(15);
    expect(tauxCommission(true, { commission_gratuite: 15, commission_premium: 10 })).toBe(10);
  });

  it("accepte les valeurs JSONB sous forme de chaîne", () => {
    expect(tauxCommission(true, { commission_premium: "12.5" })).toBe(12.5);
  });

  it("retombe sur les valeurs par défaut si la config est absente, nulle ou invalide", () => {
    expect(tauxCommission(false)).toBe(15);
    expect(tauxCommission(true)).toBe(10);
    expect(tauxCommission(true, { commission_premium: null })).toBe(10);
    expect(tauxCommission(false, { commission_gratuite: null })).toBe(15);
    expect(tauxCommission(true, { commission_premium: "abc" })).toBe(10);
    expect(tauxCommission(true, { commission_premium: -5 })).toBe(10);
    expect(tauxCommission(true, { commission_premium: 120 })).toBe(10);
  });
});

describe("netVendeur", () => {
  it("calcule le montant net arrondi", () => {
    expect(netVendeur(150000, 15)).toBe(127500);
    expect(netVendeur(150000, 10)).toBe(135000);
    expect(netVendeur(1001, 15)).toBe(851);
  });
});
