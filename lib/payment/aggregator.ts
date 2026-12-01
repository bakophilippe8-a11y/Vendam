import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

// ============================================================================
// PASSERELLE DE PAIEMENT — SERVEUR UNIQUEMENT
// Ce module ne doit jamais être importé depuis un composant client : les clés
// AGGREGATOR_API_KEY / AGGREGATOR_API_SECRET restent côté serveur.
// ============================================================================

export type PaymentOperator =
  | "orange"
  | "moov"
  | "coris"
  | "card"
  | "ligdicash"
  | "fedapay";

export interface PaymentRequest {
  amount: number; // Montant en FCFA
  currency?: string; // Par défaut "XOF"
  phoneNumber: string;
  operator: PaymentOperator;
  transactionReference: string; // Référence unique de commande / facture
  description: string;
  customerEmail?: string;
  customerName?: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId: string;
  reference: string;
  status: "completed" | "pending" | "failed";
  message: string;
  paymentUrl?: string;
  rawResponse?: unknown;
}

export interface PayoutRequest {
  amount: number;
  recipientPhone: string;
  operator: PaymentOperator;
  reference: string;
  description?: string;
}

export interface PayoutResponse {
  success: boolean;
  payoutId: string;
  status: "completed" | "processing" | "failed";
  message: string;
}

type Mode = "sandbox" | "production";

const API_BASE = process.env.AGGREGATOR_API_BASE ?? "https://api.agregateur-partenaire.com/v1";

function getMode(): Mode {
  return process.env.PAYMENT_MODE === "production" ? "production" : "sandbox";
}

function assertProductionConfig(): { apiKey: string; apiSecret: string } {
  const apiKey = process.env.AGGREGATOR_API_KEY;
  const apiSecret = process.env.AGGREGATOR_API_SECRET;
  if (!apiKey || !apiSecret || apiKey.startsWith("your-") || apiSecret.startsWith("your-")) {
    // Fail closed : jamais de paiement « réussi » fictif en production.
    throw new Error("Configuration de paiement incomplète (AGGREGATOR_API_KEY / AGGREGATOR_API_SECRET).");
  }
  return { apiKey, apiSecret };
}

function validateAmount(amount: number): void {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Le montant doit être un entier positif en FCFA.");
  }
}

function validatePhone(phone: string, operator: PaymentOperator): void {
  if (operator === "card") return;
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.length < 8 || digits.length > 15) {
    throw new Error("Numéro Mobile Money invalide.");
  }
}

async function postJson(
  path: string,
  body: unknown,
  headers: Record<string, string>
): Promise<Record<string, any>> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Erreur passerelle HTTP ${response.status}`);
  }
  return (await response.json()) as Record<string, any>;
}

class PaymentGatewayService {
  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    validateAmount(request.amount);
    validatePhone(request.phoneNumber, request.operator);

    const transactionId = `V-TX-${randomUUID()}`;
    const mode = getMode();

    if (mode === "sandbox") {
      return {
        success: true,
        transactionId,
        reference: request.transactionReference,
        status: "pending",
        message: `Simulation (sandbox) : invitation de paiement ${request.operator.toUpperCase()} générée pour ${request.amount} FCFA. Aucun montant réel débité.`,
        rawResponse: { test_mode: true, timestamp: new Date().toISOString() },
      };
    }

    const { apiKey, apiSecret } = assertProductionConfig();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";

    try {
      const data = await postJson(
        "/payments",
        {
          amount: request.amount,
          currency: request.currency ?? "XOF",
          phone_number: request.phoneNumber,
          payment_method: request.operator,
          description: request.description,
          reference: request.transactionReference,
          notify_url: `${siteUrl}/api/payments/webhook`,
          customer_email: request.customerEmail,
          customer_name: request.customerName,
        },
        {
          Authorization: `Bearer ${apiKey}`,
          "X-Secret-Key": apiSecret,
          "Idempotency-Key": request.transactionReference,
        }
      );

      const completed = data.status === "SUCCESS" || data.status === "APPROVED";
      return {
        success: completed || data.status === "PENDING",
        transactionId: String(data.transaction_id ?? transactionId),
        reference: request.transactionReference,
        status: completed ? "completed" : "pending",
        message: String(data.message ?? "Paiement en cours de traitement."),
        paymentUrl: data.redirect_url ? String(data.redirect_url) : undefined,
        rawResponse: data,
      };
    } catch (error) {
      return {
        success: false,
        transactionId,
        reference: request.transactionReference,
        status: "failed",
        message: error instanceof Error ? error.message : "Échec de la passerelle de paiement.",
      };
    }
  }

  async processPayout(request: PayoutRequest): Promise<PayoutResponse> {
    validateAmount(request.amount);
    validatePhone(request.recipientPhone, request.operator);

    const payoutId = `V-PAYOUT-${randomUUID()}`;
    const mode = getMode();

    if (mode === "sandbox") {
      return {
        success: true,
        payoutId,
        status: "processing",
        message: `Simulation (sandbox) : virement de ${request.amount} FCFA enregistré. Aucun montant réel transféré.`,
      };
    }

    const { apiKey } = assertProductionConfig();
    try {
      const data = await postJson(
        "/payouts",
        {
          amount: request.amount,
          currency: "XOF",
          phone_number: request.recipientPhone,
          operator: request.operator,
          reference: request.reference,
          description: request.description ?? "Reversement gains Vendam",
        },
        {
          Authorization: `Bearer ${apiKey}`,
          "Idempotency-Key": request.reference,
        }
      );
      const ok = data.status === "SUCCESS";
      return {
        success: ok,
        payoutId: String(data.payout_id ?? payoutId),
        status: ok ? "completed" : "failed",
        message: String(data.message ?? "Ordre de virement transmis."),
      };
    } catch (error) {
      return {
        success: false,
        payoutId,
        status: "failed",
        message: error instanceof Error ? error.message : "Échec du décaissement.",
      };
    }
  }

  async checkTransactionStatus(transactionId: string): Promise<string> {
    if (getMode() === "sandbox") return "simulated";
    const { apiKey } = assertProductionConfig();
    try {
      const response = await fetch(`${API_BASE}/status/${encodeURIComponent(transactionId)}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return "unknown";
      const data = (await response.json()) as Record<string, any>;
      return String(data.status ?? "unknown");
    } catch {
      return "unknown";
    }
  }

  getMode(): Mode {
    return getMode();
  }
}

/** Vérifie la signature HMAC du webhook avant tout traitement. */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.AGGREGATOR_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const paymentGateway = new PaymentGatewayService();
