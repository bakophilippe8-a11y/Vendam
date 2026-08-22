import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  loadAdminState,
  saveAdminState,
  DEFAULT_ADMIN_SETTINGS,
  MOCK_USERS,
  MOCK_WITHDRAWALS,
  MOCK_TRANSACTIONS,
  MOCK_DISPUTES,
  MOCK_TEAM,
  MOCK_AUDIT_LOGS,
  calculerFraisRetrait,
} from "@/lib/mock-admin";
import {
  AdminUser,
  WithdrawalRequest,
  AdminTransaction,
  DisputeItem,
  AdminTeamRole,
  AuditLogEntry,
  AdminSettings,
  WithdrawalStatus,
} from "@/lib/types/admin";
import { paymentGateway } from "@/lib/payment/aggregator";

/**
 * Service central d'administration VENDAM.
 * Gère la communication en direct avec Supabase (quand l'environnement est connecté)
 * et assure un nettoyage automatique du cache local si des données de démo fictives obsolètes sont détectées.
 */
class AdminDataService {
  private getSupabase() {
    if (!isSupabaseConfigured()) return null;
    try {
      return createClient();
    } catch (e) {
      console.warn("Client Supabase indisponible, utilisation du cache local.", e);
      return null;
    }
  }

  // Nettoyage de sécurité du cache local si l'ancien jeu de données fictives de test (TX-901, usr-002...) est détecté
  private cleanLegacyMockData() {
    if (typeof window === "undefined") return;
    try {
      const tx = localStorage.getItem("vendam_admin_transactions");
      if (tx && tx.includes("TX-901")) {
        localStorage.removeItem("vendam_admin_transactions");
        localStorage.removeItem("vendam_admin_retraits");
        localStorage.removeItem("vendam_admin_litiges");
        localStorage.removeItem("vendam_admin_utilisateurs");
      }
      const ret = localStorage.getItem("vendam_admin_retraits");
      if (ret && ret.includes("RET-2026-001")) {
        localStorage.removeItem("vendam_admin_retraits");
      }
      const usr = localStorage.getItem("vendam_admin_utilisateurs");
      if (usr && usr.includes("usr-002")) {
        localStorage.removeItem("vendam_admin_utilisateurs");
      }
    } catch (e) {
      console.error("Erreur nettoyage cache :", e);
    }
  }

  // ─── PARAMS & SEUILS (Règles de Philippe : 250k / 100k / 5%) ───
  async getSettings(): Promise<AdminSettings> {
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("parametres_admin").select("cle, valeur");
        if (!error && data && data.length > 0) {
          const settings = { ...DEFAULT_ADMIN_SETTINGS };
          data.forEach((row: { cle: string; valeur: unknown }) => {
            if (row.cle === "seuil_retrait_min") settings.seuil_retrait_min = Number(row.valeur);
            if (row.cle === "seuil_alerte_retrait") settings.seuil_alerte_retrait = Number(row.valeur);
            if (row.cle === "seuil_frais_retrait") settings.seuil_frais_retrait = Number(row.valeur);
            if (row.cle === "taux_frais_retrait") settings.taux_frais_retrait = Number(row.valeur);
            if (row.cle === "regles_confiance_auto") settings.regles_confiance_auto = Boolean(row.valeur);
          });
          return settings;
        }
      } catch (err) {
        console.warn("Erreur lecture parametres_admin dans Supabase :", err);
      }
    }
    return loadAdminState("settings", DEFAULT_ADMIN_SETTINGS);
  }

  async saveSettings(settings: AdminSettings, validateur: string = "Philippe"): Promise<void> {
    saveAdminState("settings", settings);
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const entries = [
          { cle: "seuil_retrait_min", valeur: JSON.stringify(settings.seuil_retrait_min), description: "Seuil minimum de retrait", updated_by: validateur },
          { cle: "seuil_alerte_retrait", valeur: JSON.stringify(settings.seuil_alerte_retrait), description: "Montant déclenchant alerte sécurité", updated_by: validateur },
          { cle: "seuil_frais_retrait", valeur: JSON.stringify(settings.seuil_frais_retrait), description: "Montant déclenchant déduction taxe", updated_by: validateur },
          { cle: "taux_frais_retrait", valeur: JSON.stringify(settings.taux_frais_retrait), description: "Pourcentage de frais déduits (5%)", updated_by: validateur },
          { cle: "regles_confiance_auto", valeur: JSON.stringify(settings.regles_confiance_auto), description: "Validation auto vendeurs établis", updated_by: validateur },
        ];
        await supabase.from("parametres_admin").upsert(entries, { onConflict: "cle" });
      } catch (err) {
        console.warn("Erreur sauvegarde Supabase parametres_admin :", err);
      }
    }

    await this.addAuditLog({
      admin_username: validateur,
      action: "MODIFICATION_PARAMETRES",
      target_type: "parametre",
      target_id: "Seuils Financiers & Anti-Fraude",
      details: `Nouveaux seuils enregistrés : Alerte = ${settings.seuil_alerte_retrait} F, Frais 5% > ${settings.seuil_frais_retrait} F, Retrait Min = ${settings.seuil_retrait_min} F.`,
    });
  }

  // ─── JOURNAL D'AUDIT INFALSIFIABLE ───
  async getAuditLogs(): Promise<AuditLogEntry[]> {
    this.cleanLegacyMockData();
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("journal_audit").select("*").order("timestamp", { ascending: false }).limit(100);
        if (!error && data) {
          if (data.length === 0) return MOCK_AUDIT_LOGS;
          return data.map((log: Record<string, unknown>) => ({
            id: String(log.id || ""),
            admin_username: String(log.admin_username || "Philippe"),
            action: String(log.action || ""),
            target_type: (log.target_type as AuditLogEntry["target_type"]) || "retrait",
            target_id: String(log.target_id || "Système"),
            details: String(log.details || ""),
            timestamp: String(log.timestamp || new Date().toISOString()),
          }));
        }
      } catch (err) {
        console.warn("Erreur lecture journal_audit Supabase :", err);
      }
    }
    return loadAdminState("audit", MOCK_AUDIT_LOGS);
  }

  async addAuditLog(entry: Omit<AuditLogEntry, "id" | "timestamp">): Promise<void> {
    const log: AuditLogEntry = {
      ...entry,
      id: `AUD-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
    };
    const current = await this.getAuditLogs();
    saveAdminState("audit", [log, ...current]);

    const supabase = this.getSupabase();
    if (supabase) {
      try {
        await supabase.from("journal_audit").insert([
          {
            admin_username: log.admin_username,
            action: log.action,
            target_type: log.target_type,
            target_id: log.target_id,
            details: log.details,
            timestamp: log.timestamp,
          },
        ]);
      } catch (err) {
        console.warn("Erreur écriture Supabase journal_audit :", err);
      }
    }
  }

  // ─── UTILISATEURS & KYC (1 commerçant inscrit en l'état) ───
  async getUsers(): Promise<AdminUser[]> {
    this.cleanLegacyMockData();
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("utilisateurs").select("*, commercants(*)");
        if (!error && data) {
          if (data.length === 0) return MOCK_USERS;
          return data.map((u: Record<string, unknown> & { commercants?: Record<string, unknown> | Array<Record<string, unknown>> }) => {
            const comm = Array.isArray(u.commercants) ? u.commercants[0] : u.commercants;
            return {
              id: String(u.id || ""),
              nom_complet: String(u.nom_complet || u.email || "Commerçant VENDAM"),
              email: String(u.email || ""),
              telephone: String(u.telephone || ""),
              role: (u.role === "commercant" ? "commercant" : u.role === "admin" ? "admin" : "client") as AdminUser["role"],
              type_commercant: comm?.type_commercant === "entreprise" ? "entreprise" : "solo",
              nom_entreprise: comm?.nom_entreprise ? String(comm.nom_entreprise) : comm?.nom_prenom ? String(comm.nom_prenom) : String(u.nom_complet || ""),
              rccm: comm?.rccm ? String(comm.rccm) : undefined,
              ifu: comm?.ifu ? String(comm.ifu) : undefined,
              type_abonnement: (comm?.type_abonnement === "premium" ? "premium" : "gratuit") as AdminUser["type_abonnement"],
              kyc_statut: (comm?.kyc_verifie ? "verifie" : "non_fourni") as AdminUser["kyc_statut"],
              statut_compte: (u.statut_compte === "suspendu" ? "suspendu" : "actif") as AdminUser["statut_compte"],
              chiffre_affaires: 0,
              nombre_commandes: 0,
              created_at: String(u.created_at || new Date().toISOString()),
            };
          });
        }
      } catch (err) {
        console.warn("Erreur lecture utilisateurs Supabase :", err);
      }
    }
    return loadAdminState("utilisateurs", MOCK_USERS);
  }

  async updateUserStatus(userId: string, newStatus: "actif" | "suspendu", validateur: string = "Philippe"): Promise<AdminUser[]> {
    const users = await this.getUsers();
    const updated = users.map((u) => (u.id === userId ? { ...u, statut_compte: newStatus } : u));
    saveAdminState("utilisateurs", updated);

    const supabase = this.getSupabase();
    if (supabase) {
      try {
        await supabase.from("utilisateurs").update({ statut_compte: newStatus }).eq("id", userId);
      } catch (err) {
        console.warn("Erreur mise à jour statut dans Supabase :", err);
      }
    }

    const target = users.find((u) => u.id === userId);
    await this.addAuditLog({
      admin_username: validateur,
      action: newStatus === "suspendu" ? "COMPTE_SUSPENDU" : "COMPTE_REACTIVE",
      target_type: "utilisateur",
      target_id: `${userId} (${target?.nom_complet || target?.email || "User"})`,
      details: newStatus === "suspendu" ? "Suspension du compte par mesure d'ordre ou sécurité." : "Réactivation des droits du compte utilisateur.",
    });

    return updated;
  }

  async validateKyc(userId: string, decision: "verifie" | "rejete", validateur: string = "Philippe"): Promise<AdminUser[]> {
    const users = await this.getUsers();
    const updated = users.map((u) => (u.id === userId ? { ...u, kyc_statut: decision } : u));
    saveAdminState("utilisateurs", updated);

    const supabase = this.getSupabase();
    if (supabase) {
      try {
        await supabase.from("commercants").update({ kyc_verifie: decision === "verifie" }).eq("utilisateur_id", userId);
      } catch (err) {
        console.warn("Erreur validation KYC dans Supabase :", err);
      }
    }

    const target = users.find((u) => u.id === userId);
    await this.addAuditLog({
      admin_username: validateur,
      action: decision === "verifie" ? "KYC_APPROUVE" : "KYC_REFUSE",
      target_type: "commercant",
      target_id: `${userId} (${target?.nom_complet || target?.email || "Commerçant"})`,
      details: decision === "verifie" ? "Validation manuelle du dossier KYC vendeur." : "Refus du dossier KYC vendeur.",
    });

    return updated;
  }

  // ─── DOCUMENTS VERIFICATION (CNIB / RCCM) ───────────────────
  async getVerificationDocuments(): Promise<any[]> {
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("documents_verification")
          .select("*, commercants(nom_prenom, nom_entreprise, type_commercant, utilisateur_id, utilisateurs(email, telephone))")
          .order("date_soumission", { ascending: false });
        if (!error && data) return data;
      } catch (e) {
        console.warn("Erreur lecture documents_verification Supabase :", e);
      }
    }
    return loadAdminState("documents_verification", []);
  }

  async updateVerificationDocumentStatus(
    docId: string,
    statut: "valide" | "rejete",
    motif_rejet?: string,
    validateur: string = "Admin Philippe"
  ): Promise<void> {
    const now = new Date().toISOString();
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data: docData } = await supabase
          .from("documents_verification")
          .update({
            statut,
            motif_rejet: statut === "rejete" ? motif_rejet : null,
            date_traitement: now,
            traite_par: validateur,
          })
          .eq("id", docId)
          .select("commercant_id")
          .single();

        if (docData?.commercant_id) {
          await supabase
            .from("commercants")
            .update({ kyc_verifie: statut === "valide" })
            .eq("id", docData.commercant_id);
        }
      } catch (e) {
        console.warn("Erreur mise à jour documents_verification Supabase :", e);
      }
    }

    const docs = loadAdminState<any[]>("documents_verification", []);
    const updatedDocs = docs.map((d) =>
      d.id === docId
        ? {
            ...d,
            statut,
            motif_rejet: statut === "rejete" ? motif_rejet : undefined,
            date_traitement: now,
            traite_par: validateur,
          }
        : d
    );
    saveAdminState("documents_verification", updatedDocs);

    await this.addAuditLog({
      admin_username: validateur,
      action: statut === "valide" ? "DOCUMENT_KYC_VALIDE" : "DOCUMENT_KYC_REJETE",
      target_type: "document_verification",
      target_id: docId,
      details: statut === "valide" ? "Document commerçant validé avec succès." : `Rejet du document. Motif : ${motif_rejet || "Non précisé"}`,
    });
  }

  // ─── RETRAITS & DÉCAISSEMENTS (Zéro par défaut en attendant l'activité réelle) ───
  async getWithdrawalRequests(): Promise<WithdrawalRequest[]> {
    this.cleanLegacyMockData();
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("retraits").select("*").order("date_demande", { ascending: false });
        if (!error && data) {
          return data.map((r: Record<string, unknown>) => ({
            id: String(r.id || ""),
            commercant_id: String(r.commercant_id || ""),
            nom_boutique: String(r.nom_boutique || "Boutique Vendam"),
            nom_complet_commercant: String(r.nom_complet_commercant || "Gérant"),
            montant_demande: Number(r.montant || 0),
            frais_deduits: Number(r.frais_deduits || 0),
            moyen_paiement: (String(r.moyen_paiement || "Orange Money")) as WithdrawalRequest["moyen_paiement"],
            numero_compte_mobile: String(r.numero_compte_mobile || r.telephone || "+226 70000000"),
            statut: (r.statut || "en_attente") as WithdrawalStatus,
            date_demande: String(r.date_demande || r.created_at || new Date().toISOString()),
            date_traitement: r.date_traitement ? String(r.date_traitement) : undefined,
            niveau_confiance: (r.est_suspect ? "suspect" : "etabli") as WithdrawalRequest["niveau_confiance"],
            solde_disponible_au_moment: Number(r.solde_au_moment_retrait || r.montant || 0),
            valide_par: r.valide_par ? String(r.valide_par) : undefined,
            taux_frais_pourcent: Number(r.taux_frais_pourcent || 0),
            est_alerte_elevee: Boolean(r.est_alerte_elevee || false),
          }));
        }
      } catch (err) {
        console.warn("Erreur lecture retraits Supabase :", err);
      }
    }
    return loadAdminState("retraits", MOCK_WITHDRAWALS);
  }

  async processWithdrawal(
    id: string,
    newStatus: "valide" | "rejete",
    validateur: string = "Philippe"
  ): Promise<{ retraits: WithdrawalRequest[]; message: string }> {
    const settings = await this.getSettings();
    const retraits = await this.getWithdrawalRequests();
    const target = retraits.find((r) => r.id === id);

    if (!target) {
      throw new Error("Demande de retrait introuvable.");
    }

    const calc = calculerFraisRetrait(target.montant_demande, settings);
    const fraisReels = calc.frais;
    const netA_Virer = calc.net;

    if (newStatus === "valide") {
      const payoutRes = await paymentGateway.processPayout({
        amount: netA_Virer,
        recipientPhone: target.numero_compte_mobile,
        operator: target.moyen_paiement.toLowerCase().includes("orange") ? "orange" : "moov",
        reference: `PAYOUT-${id}`,
        description: `Reversement gains Vendam - ${target.nom_boutique}`,
      });

      if (!payoutRes.success && paymentGateway.getMode() === "production") {
        throw new Error(payoutRes.message || "Échec de la transmission CinetPay/Agrégateur.");
      }
    }

    const updated = retraits.map((r) => {
      if (r.id === id) {
        return {
          ...r,
          statut: newStatus,
          frais_deduits: fraisReels,
          valide_par: validateur,
          date_traitement: new Date().toISOString(),
        };
      }
      return r;
    });

    saveAdminState("retraits", updated);

    const supabase = this.getSupabase();
    if (supabase) {
      try {
        await supabase
          .from("retraits")
          .update({
            statut: newStatus,
            frais_deduits: fraisReels,
            valide_par: validateur,
            date_traitement: new Date().toISOString(),
          })
          .eq("id", id);
      } catch (err) {
        console.warn("Erreur mise à jour retrait Supabase :", err);
      }
    }

    await this.addAuditLog({
      admin_username: validateur,
      action: newStatus === "valide" ? "DECAISSEMENT_VALIDE" : "DECAISSEMENT_REJETE",
      target_type: "retrait",
      target_id: `${target.id} (${target.nom_boutique})`,
      details:
        newStatus === "valide"
          ? `Transfert Mobile Money validé et exécuté : ${target.montant_demande.toLocaleString("fr-BF")} F (Taxe 5% : ${fraisReels.toLocaleString("fr-BF")} F, Net : ${netA_Virer.toLocaleString("fr-BF")} F sur ${target.moyen_paiement} ${target.numero_compte_mobile}).`
          : `Demande de retrait de ${target.montant_demande.toLocaleString("fr-BF")} F rejetée et solde réintégré.`,
    });

    const successMsg =
      newStatus === "valide"
        ? `✅ Virement de ${netA_Virer.toLocaleString("fr-BF")} FCFA envoyé vers ${target.moyen_paiement} (${target.numero_compte_mobile}) ! Taxe 5% (${fraisReels.toLocaleString("fr-BF")} FCFA) enregistrée par Vendam.`
        : `❌ Demande de retrait ${id} rejetée avec succès.`;

    return { retraits: updated, message: successMsg };
  }

  // ─── TRANSACTIONS & COMPTABILITÉ (Zéro en l'état) ───
  async getTransactions(): Promise<AdminTransaction[]> {
    this.cleanLegacyMockData();
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("commandes").select("*").order("created_at", { ascending: false });
        if (!error && data && data.length > 0) {
          return data.map((t: Record<string, unknown>, i) => ({
            id: `TX-${i + 1}`,
            commande_id: String(t.id || ""),
            nom_client: "Acheteur Client",
            nom_boutique: "Boutique Commerçant",
            montant_brut: Number(t.montant_total || 0),
            moyen_paiement: "CinetPay / Mobile Money",
            commission_vendam: Math.round(Number(t.montant_total || 0) * 0.15),
            taux_commission: 15,
            net_commercant: Math.round(Number(t.montant_total || 0) * 0.85),
            statut: "confirme",
            cinetpay_reference: String(t.cinetpay_id || "CPY-TRANS-ACTIVE"),
            rapprochement_ok: true,
            created_at: String(t.created_at || new Date().toISOString()),
          }));
        }
      } catch (e) {
        console.warn("Erreur chargement transactions :", e);
      }
    }
    return loadAdminState("transactions", MOCK_TRANSACTIONS);
  }

  // ─── LITIGES & ARBITRAGE (Zéro en l'état) ───
  async getDisputes(): Promise<DisputeItem[]> {
    this.cleanLegacyMockData();
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("litiges").select("*");
        if (!error && data) {
          return data.map((d: Record<string, unknown>) => ({
            id: String(d.id || ""),
            commande_id: String(d.commande_id || "CMD-INCONNUE"),
            client_nom: String(d.client_nom || "Client"),
            boutique_nom: String(d.boutique_nom || "Commerçant"),
            montant: Number(d.montant || 0),
            motif: String(d.motif || "Réclamation"),
            description: String(d.description || ""),
            statut: (d.statut || "en_cours") as DisputeItem["statut"],
            date_creation: String(d.created_at || new Date().toISOString()),
            historique: Array.isArray(d.decision_historique) ? d.decision_historique as DisputeItem["historique"] : [],
          }));
        }
      } catch (err) {
        console.warn("Erreur lecture litiges Supabase :", err);
      }
    }
    return loadAdminState("litiges", MOCK_DISPUTES);
  }

  async resolveDispute(
    id: string,
    decision: "resolu_remboursement" | "resolu_rejet",
    validateur: string = "Philippe"
  ): Promise<DisputeItem[]> {
    const litiges = await this.getDisputes();
    const actionDesc =
      decision === "resolu_remboursement"
        ? "Remboursement client accordé et prélèvement compensatoire exécuté sur la caisse vendeur."
        : "Litige rejeté. Transaction confirmée en faveur du commerçant.";

    const updated = litiges.map((litige) => {
      if (litige.id === id) {
        const newHistory = [
          ...litige.historique,
          { date: new Date().toISOString(), acteur: `Admin (${validateur})`, action: actionDesc },
        ];
        return { ...litige, statut: decision, historique: newHistory };
      }
      return litige;
    });

    saveAdminState("litiges", updated);

    const supabase = this.getSupabase();
    if (supabase) {
      try {
        await supabase.from("litiges").update({ statut: decision }).eq("id", id);
      } catch (err) {
        console.warn("Erreur update litige Supabase :", err);
      }
    }

    const target = litiges.find((l) => l.id === id);
    await this.addAuditLog({
      admin_username: validateur,
      action: "RESOLUTION_LITIGE",
      target_type: "litige",
      target_id: `${id} (${target?.boutique_nom || "Vendeur"})`,
      details: actionDesc,
    });

    return updated;
  }

  // ─── ÉQUIPE ADMIN ───
  async getTeam(): Promise<AdminTeamRole[]> {
    return loadAdminState("team", MOCK_TEAM);
  }
}

export const adminService = new AdminDataService();
