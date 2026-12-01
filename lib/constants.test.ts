import { describe, expect, it } from "vitest";
import {
  ABONNEMENT_PRIX,
  CATEGORIES,
  COMMISSION_TAUX_STANDARD,
  COMMISSION_TAUX_VIP,
  formatPrix,
  slugify,
} from "./constants";

describe("Vendam constants", () => {
  it("utilise la tarification documentée", () => {
    expect(ABONNEMENT_PRIX).toBe(15000);
    expect(COMMISSION_TAUX_STANDARD).toBe(0.15);
    expect(COMMISSION_TAUX_VIP).toBe(0.1);
  });

  it("contient toutes les catégories, y compris 'autre'", () => {
    expect(CATEGORIES).toHaveLength(8);
    expect(CATEGORIES.some((c) => c.id === "autre")).toBe(true);
  });

  it("formate les prix en FCFA", () => {
    expect(formatPrix(15000).replace(/[\s\u202f\u00a0]/g, "")).toBe("15000FCFA");
  });

  it("slugifie en supprimant les accents", () => {
    expect(slugify("Boutique Élégance & Mode")).toBe("boutique-elegance-mode");
  });
});
