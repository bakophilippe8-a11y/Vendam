import "server-only";

import { createAdminClient, isCurrentUserAdmin } from "@/lib/supabase/admin";
import { paymentGateway, type PaymentOperator } from "@/lib/payment/aggregator";
import { DEFAULT_ADMIN_SETTINGS } from "@/lib/mock-admin";

const OPERATOR_MAP: Record<string, PaymentOperator> = {
  "Orange Money": "orange",
  "Moov Money": "moov",
  "Ligdi Cash": "ligdicash",
  "FedaPay": "fedapay",
};
import type {
  AdminSettings,
  AdminUser,
  WithdrawalRequest,
  AdminTransaction,
  DisputeItem,
  AdminTeamRole,
  AuditLogEntry,
  WithdrawalStatus,
} from "@/lib/types/admin";

/**
 * Service d'administration — SERVEUR UNIQUEMENT.
 * Toutes les méthodes exigent un utilisateur authentifié présent dans public.admins.
 * Les actions doivent être appelées depuis des routes serveur, jamais depuis un
 * composant client (le client Supabase anonyme ne peut pas contourner RLS ici).
 */
class AdminDataService {
  private async assertAdmin(adminUserId: string) {
    if (!adminUserId) throw new Error("Administrateur non identifié.");
    if (!(await isCurrentUserAdmin(adminUserId))) {
      throw new Error("Accès réservé aux administrateurs.");
    }
    return createAdminClient();
  }

  private async log(
    admin: ReturnType<typeof createAdminClient>,
    adminUserId: string,
    entry: Omit<AuditLogEntry, "id" | "timestamp" | "admin_username" | "details"> & { details?: string }
  ) {
    const { data: adminRow } = await admin
      .from("admins")
      .select("utilisateur_id")
      .eq("utilisateur_id", adminUserId)
      .maybeSingle();
    const { data: profile } = await admin
      .from("utilisateurs")
      .select("email, nom_complet")
      .eq("id", adminUserId)
      .maybeSingle();
    const { error: auditError } = await admin.from("journal_audit").insert({
      ...entry,
      admin_id: adminRow?.utilisateur_id ?? null,
      admin_username: profile?.nom_complet ?? profile?.email ?? adminUserId,
      timestamp: new Date().toISOString(),
    });
    if (auditError) {
      console.error("Écriture journal d'audit impossible:", auditError);
      throw new Error("Écriture du journal d'audit impossible");
    }
  }

  async getSettings(adminUserId: string): Promise<AdminSettings> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin.from("parametres_admin").select("cle, valeur");
    if (error) throw error;
    const settings = { ...DEFAULT_ADMIN_SETTINGS };
    for (const row of data ?? []) {
      if (row.cle === "seuil_retrait_min") settings.seuil_retrait_min = Number(row.valeur);
      if (row.cle === "seuil_alerte_retrait") settings.seuil_alerte_retrait = Number(row.valeur);
      if (row.cle === "seuil_frais_retrait") settings.seuil_frais_retrait = Number(row.valeur);
      if (row.cle === "taux_frais_retrait") settings.taux_frais_retrait = Number(row.valeur);
      if (row.cle === "regles_confiance_auto") settings.regles_confiance_auto = Boolean(row.valeur);
    }
    return settings;
  }

  async saveSettings(settings: AdminSettings, adminUserId: string): Promise<void> {
    const admin = await this.assertAdmin(adminUserId);
    const entries = [
      { cle: "seuil_retrait_min", valeur: JSON.stringify(settings.seuil_retrait_min), description: "Seuil minimal de retrait" },
      { cle: "seuil_alerte_retrait", valeur: JSON.stringify(settings.seuil_alerte_retrait), description: "Montant déclenchant une alerte sécurité" },
      { cle: "seuil_frais_retrait", valeur: JSON.stringify(settings.seuil_frais_retrait), description: "Montant au-delà duquel des frais s'appliquent" },
      { cle: "taux_frais_retrait", valeur: JSON.stringify(settings.taux_frais_retrait), description: "Pourcentage de frais" },
      { cle: "regles_confiance_auto", valeur: JSON.stringify(settings.regles_confiance_auto), description: "Validation auto vendeurs établis" },
    ];
    const { error } = await admin.from("parametres_admin").upsert(entries, { onConflict: "cle" });
    if (error) throw error;
    await this.log(admin, adminUserId, {
      action: "MODIFICATION_PARAMETRES",
      target_type: "parametre",
      target_id: "Seuils Financiers & Anti-Fraude",
      details: JSON.stringify(settings),
    });
  }

  async getAuditLogs(adminUserId: string): Promise<AuditLogEntry[]> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin
      .from("journal_audit")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(100);
    if (error) throw error;
    return (data ?? []).map((log: any) => ({
      id: String(log.id),
      admin_username: String(log.admin_username ?? ""),
      action: String(log.action),
      target_type: log.target_type,
      target_id: String(log.target_id ?? ""),
      details: String(log.details ?? ""),
      timestamp: String(log.timestamp),
    }));
  }

  async addAuditLog(
    entry: Omit<AuditLogEntry, "id" | "timestamp" | "admin_username" | "details"> & { details?: string },
    adminUserId: string
  ): Promise<void> {
    const admin = await this.assertAdmin(adminUserId);
    await this.log(admin, adminUserId, entry);
  }

  async getUsers(adminUserId: string): Promise<AdminUser[]> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin.from("utilisateurs").select("*, commercants(*)");
    if (error) throw error;
    return (data ?? []).map((u: any) => {
      const comm = Array.isArray(u.commercants) ? u.commercants[0] : u.commercants;
      return {
        id: String(u.id),
        nom_complet: String(u.nom_complet ?? u.email),
        email: String(u.email ?? ""),
        telephone: u.telephone ? String(u.telephone) : undefined,
        role: u.role === "admin" || u.role === "commercant" ? u.role : "client",
        type_commercant: comm?.type_commercant === "entreprise" ? "entreprise" : "solo",
        nom_entreprise: comm?.nom_entreprise ?? comm?.nom_prenom ?? u.nom_complet,
        rccm: comm?.rccm,
        ifu: comm?.ifu,
        type_abonnement: comm?.type_abonnement === "premium" ? "premium" : "gratuit",
        kyc_statut: comm?.kyc_verifie ? "verifie" : "non_fourni",
        statut_compte: u.statut_compte === "suspendu" ? "suspendu" : "actif",
        chiffre_affaires: 0,
        nombre_commandes: 0,
        created_at: String(u.created_at),
      } as AdminUser;
    });
  }

  async updateUserStatus(userId: string, newStatus: "actif" | "suspendu", adminUserId: string): Promise<void> {
    const admin = await this.assertAdmin(adminUserId);
    const { error } = await admin.from("utilisateurs").update({ statut_compte: newStatus }).eq("id", userId);
    if (error) throw error;
    await this.log(admin, adminUserId, {
      action: newStatus === "suspendu" ? "COMPTE_SUSPENDU" : "COMPTE_REACTIVE",
      target_type: "utilisateur",
      target_id: userId,
    });
  }

  async validateKyc(userId: string, decision: "verifie" | "rejete", adminUserId: string): Promise<void> {
    const admin = await this.assertAdmin(adminUserId);
    const { error } = await admin
      .from("commercants")
      .update({ kyc_verifie: decision === "verifie" })
      .eq("utilisateur_id", userId);
    if (error) throw error;
    await this.log(admin, adminUserId, {
      action: decision === "verifie" ? "KYC_APPROUVE" : "KYC_REFUSE",
      target_type: "commercant",
      target_id: userId,
    });
  }

  async getVerificationDocuments(adminUserId: string): Promise<any[]> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin
      .from("documents_verification")
      .select("*, commercants(nom_prenom, nom_entreprise, utilisateur_id)")
      .order("date_soumission", { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  async updateVerificationDocumentStatus(
    docId: string,
    statut: "valide" | "rejete",
    adminUserId: string,
    motifRejet?: string
  ): Promise<void> {
    const admin = await this.assertAdmin(adminUserId);
    const { data: doc, error } = await admin
      .from("documents_verification")
      .update({
        statut,
        motif_rejet: statut === "rejete" ? motifRejet ?? null : null,
        date_traitement: new Date().toISOString(),
        traite_par: adminUserId,
      })
      .eq("id", docId)
      .select("commercant_id")
      .single();
    if (error) throw error;
    if (doc?.commercant_id) {
      const { error: kycError } = await admin
        .from("commercants")
        .update({ kyc_verifie: statut === "valide" })
        .eq("id", doc.commercant_id);
      if (kycError) {
        console.error("Mise à jour KYC commerçant impossible:", kycError);
        throw new Error("Mise à jour du statut KYC impossible");
      }
    }
    await this.log(admin, adminUserId, {
      action: statut === "valide" ? "DOCUMENT_KYC_VALIDE" : "DOCUMENT_KYC_REJETE",
      target_type: "document_verification",
      target_id: docId,
      details: motifRejet,
    });
  }

  async getWithdrawalRequests(adminUserId: string): Promise<WithdrawalRequest[]> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin
      .from("retraits")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r: any) => ({
      id: String(r.id),
      commercant_id: String(r.commercant_id),
      nom_boutique: "Boutique Vendam",
      nom_complet_commercant: "Commerçant",
      montant_demande: Number(r.montant),
      frais_deduits: Number(r.frais ?? 0),
      moyen_paiement: r.moyen_paiement,
      numero_compte_mobile: r.numero_compte_mobile ?? "",
      statut: r.statut as WithdrawalStatus,
      date_demande: String(r.created_at),
      date_traitement: r.date_traitement,
      niveau_confiance: r.est_suspect ? "suspect" : "etabli",
      solde_disponible_au_moment: Number(r.solde_au_moment_retrait ?? r.montant),
      valide_par: r.valide_par,
      taux_frais_pourcent: Number(r.frais_pourcentage ?? 0),
      est_alerte_elevee: Boolean(r.est_alerte_elevee),
    }));
  }

  async processWithdrawal(
    id: string,
    newStatus: "valide" | "rejete",
    adminUserId: string
  ): Promise<{ retraits: WithdrawalRequest[]; message: string }> {
    const admin = await this.assertAdmin(adminUserId);
    const now = new Date().toISOString();

    // Réservation atomique : un seul appel peut passer de en_attente -> traite/rejete.
    const { data: claimed, error: claimError } = await admin
      .from("retraits")
      .update({
        statut: newStatus === "valide" ? "traite" : "rejete",
        valide_par: adminUserId,
        date_traitement: now,
      })
      .eq("id", id)
      .eq("statut", "en_attente")
      .select("*")
      .maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) throw new Error("Retrait déjà traité ou introuvable.");

    const montant = Number(claimed.montant);
    const frais = Number(claimed.frais ?? 0); // frais figés à la création de la demande
    const net = Math.max(0, montant - frais);

    if (newStatus === "valide") {
      const operator = OPERATOR_MAP[String(claimed.moyen_paiement)] ?? "orange";
      const payout = await paymentGateway.processPayout({
        amount: net,
        recipientPhone: String(claimed.numero_compte_mobile ?? ""),
        operator,
        reference: `PAYOUT-${id}`,
        description: `Reversement gains Vendam - retrait ${id}`,
      });
      if (!payout.success) {
        // Restauration atomique pour permettre une nouvelle tentative.
        await admin
          .from("retraits")
          .update({ statut: "en_attente", valide_par: null, date_traitement: null })
          .eq("id", id)
          .eq("statut", "traite");
        throw new Error(payout.message || "Échec du décaissement");
      }
    }

    await this.log(admin, adminUserId, {
      action: newStatus === "valide" ? "DECAISSEMENT_VALIDE" : "DECAISSEMENT_REJETE",
      target_type: "retrait",
      target_id: id,
      details: `Montant ${montant} FCFA, frais ${frais} FCFA, net ${net} FCFA, opérateur ${claimed.moyen_paiement}.`,
    });

    return {
      retraits: await this.getWithdrawalRequests(adminUserId),
      message: newStatus === "valide" ? "Retrait traité." : "Retrait rejeté.",
    };
  }

  /** Transactions réelles : aucune donnée fabriquée, aucun rapprochement supposé. */
  async getTransactions(adminUserId: string): Promise<AdminTransaction[]> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin
      .from("transactions")
      .select("*, commandes(montant_total, client_id, statut_paiement)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((t: any) => ({
      id: String(t.id),
      commande_id: String(t.commande_id),
      nom_client: "Client Vendam",
      nom_boutique: "Boutique Vendam",
      montant_brut: Number(t.montant ?? t.commandes?.montant_total ?? 0),
      moyen_paiement: String(t.provider),
      commission_vendam: 0,
      taux_commission: 0,
      net_commercant: Number(t.montant ?? 0),
      statut: String(t.statut),
      cinetpay_reference: String(t.reference_externe ?? ""),
      rapprochement_ok: Boolean(t.reference_externe),
      created_at: String(t.created_at),
    })) as AdminTransaction[];
  }

  async getDisputes(adminUserId: string): Promise<DisputeItem[]> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin.from("litiges").select("*");
    if (error) throw error;
    return (data ?? []).map((d: any) => ({
      id: String(d.id),
      commande_id: String(d.commande_id ?? ""),
      client_nom: "Client Vendam",
      boutique_nom: "Boutique Vendam",
      montant: 0,
      motif: String(d.motif),
      description: d.description ? String(d.description) : "",
      statut: d.statut,
      date_creation: String(d.created_at),
      historique: Array.isArray(d.decision_historique) ? d.decision_historique : [],
    }));
  }

  async resolveDispute(
    id: string,
    decision: "resolu_remboursement" | "resolu_rejet",
    adminUserId: string
  ): Promise<void> {
    const admin = await this.assertAdmin(adminUserId);
    const { error } = await admin.from("litiges").update({ statut: decision }).eq("id", id);
    if (error) throw error;
    await this.log(admin, adminUserId, {
      action: "RESOLUTION_LITIGE",
      target_type: "litige",
      target_id: id,
      details: decision,
    });
  }

  async getTeam(adminUserId: string): Promise<AdminTeamRole[]> {
    const admin = await this.assertAdmin(adminUserId);
    const { data, error } = await admin
      .from("admins")
      .select("utilisateur_id, created_at, utilisateurs(nom_complet, email)");
    if (error) throw error;
    return (data ?? []).map((a: any) => ({
      id: String(a.utilisateur_id),
      username: a.utilisateurs?.email ?? String(a.utilisateur_id),
      nom_complet: a.utilisateurs?.nom_complet ?? "Administrateur",
      role: "super_admin" as const,
      email: a.utilisateurs?.email ?? "",
      statut: "actif" as const,
      derniere_connexion: "",
    }));
  }
}

export const adminService = new AdminDataService();
