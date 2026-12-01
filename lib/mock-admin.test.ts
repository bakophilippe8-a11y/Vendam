import { describe, expect, it } from "vitest";
import { calculerFraisRetrait, DEFAULT_ADMIN_SETTINGS } from "./mock-admin";

describe("calculerFraisRetrait", () => {
  it("ne prélève aucun frais sous le seuil", () => {
    const result = calculerFraisRetrait(100000);
    expect(result.frais).toBe(0);
    expect(result.net).toBe(100000);
  });

  it("applique 5 % au-delà du seuil et arrondit", () => {
    const result = calculerFraisRetrait(250000);
    expect(result.frais).toBe(12500);
    expect(result.net).toBe(237500);
    expect(result.taux).toBe(DEFAULT_ADMIN_SETTINGS.taux_frais_retrait);
  });

  it("déclenche l'alerte à partir du seuil d'alerte", () => {
    expect(calculerFraisRetrait(250000).alerte).toBe(true);
    expect(calculerFraisRetrait(249999).alerte).toBe(false);
  });
});
