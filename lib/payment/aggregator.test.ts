import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";

vi.mock("server-only", () => ({}));

const SECRET = "test-webhook-secret";
beforeEach(() => {
  process.env.AGGREGATOR_WEBHOOK_SECRET = SECRET;
});

const { verifyWebhookSignature, paymentGateway } = await import("./aggregator");

describe("verifyWebhookSignature", () => {
  const body = JSON.stringify({ reference: "VENDAM-ORDER-abc", status: "SUCCESS" });
  const sign = (b: string, s = SECRET) => createHmac("sha256", s).update(b).digest("hex");

  it("accepte une signature HMAC valide", () => {
    expect(verifyWebhookSignature(body, sign(body))).toBe(true);
  });

  it("rejette un corps modifié", () => {
    expect(verifyWebhookSignature(body + " ", sign(body))).toBe(false);
  });

  it("rejette une signature absente, vide ou d'un autre secret", () => {
    expect(verifyWebhookSignature(body, null)).toBe(false);
    expect(verifyWebhookSignature(body, "")).toBe(false);
    expect(verifyWebhookSignature(body, sign(body, "autre-secret"))).toBe(false);
  });

  it("rejette si aucun secret n'est configuré", () => {
    delete process.env.AGGREGATOR_WEBHOOK_SECRET;
    expect(verifyWebhookSignature(body, sign(body))).toBe(false);
  });
});

describe("processPayment en sandbox", () => {
  const base = {
    amount: 15000,
    phoneNumber: "70123456",
    operator: "orange" as const,
    transactionReference: "VENDAM-ORDER-test",
    description: "Test",
  };

  it("valide le montant et le téléphone", async () => {
    process.env.PAYMENT_MODE = "sandbox";
    await expect(paymentGateway.processPayment({ ...base, amount: 0 })).rejects.toThrow();
    await expect(paymentGateway.processPayment({ ...base, amount: -5 })).rejects.toThrow();
    await expect(paymentGateway.processPayment({ ...base, amount: 12.5 })).rejects.toThrow();
    await expect(paymentGateway.processPayment({ ...base, phoneNumber: "123" })).rejects.toThrow();
  });

  it("retourne pending en mode simulation sans prétendre un paiement réel", async () => {
    process.env.PAYMENT_MODE = "sandbox";
    const r = await paymentGateway.processPayment(base);
    expect(r.success).toBe(true);
    expect(r.status).toBe("pending");
    expect((r.rawResponse as any).test_mode).toBe(true);
  });
});
