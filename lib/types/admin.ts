/* ====================================================================
 * ⚠️ FICHIER DUPLIQUÉ (Vendam & Admin Vendam) ⚠️
 * Ce fichier est partagé entre le projet public et le projet admin.
 * Toute modification ici DOIT être reportée manuellement dans l'autre projet.
 * ==================================================================== */
// VENDAM — Types stricts pour l'interface d'administration
// ============================================================

export type AdminUserCategory = "client" | "commercant_solo" | "commercant_entreprise";

export type AccountStatus = "actif" | "suspendu";
export type TrustLevel = "nouveau" | "etabli" | "suspect";
export type KYCStatus = "non_soumis" | "en_attente" | "valide" | "rejete";

export interface AdminUserProfile {
  id: string;
  email: string;
  nom_complet: string;
  telephone: string;
  ville: string;
  categorie: AdminUserCategory;
  statut_compte: AccountStatus;
  date_inscription: string;
  // Pour Clients
  montant_total_depense?: number;
  nombre_achats?: number;
  // Pour Commerçants
  nom_boutique?: string;
  type_abonnement?: "gratuit" | "premium";
  chiffre_affaires_total?: number;
  nombre_ventes?: number;
  catalogue_count?: number;
  niveau_confiance?: TrustLevel;
  revue_manuelle_obligatoire?: boolean;
  // Spécifique aux Commerçants Entreprise & KYC
  rccm?: string;
  ifu?: string;
  kyc_status?: KYCStatus;
  document_kyc_url?: string;
  document_rccm_url?: string;
}

export interface DocumentVerification {
  id: string;
  commercant_id: string;
  type_document: "cnib" | "rccm_cnib" | "passeport" | "autre";
  fichiers_urls: string[];
  statut: "en_attente" | "valide" | "rejete";
  motif_rejet?: string;
  date_soumission: string;
  date_traitement?: string;
  traite_par?: string;
}

export type WithdrawalStatus = "en_attente" | "valide" | "rejete" | "en_litige";
export type PaymentMethod = "Orange Money" | "Moov Money" | "Ligdi Cash" | "FedaPay";

export interface WithdrawalRequest {
  id: string;
  commercant_id: string;
  nom_complet_commercant: string;
  nom_boutique: string;
  montant_demande: number;
  moyen_paiement: PaymentMethod;
  numero_compte_mobile: string;
  date_demande: string;
  solde_disponible_au_moment: number;
  statut: WithdrawalStatus;
  niveau_confiance: TrustLevel;
  frais_deduits: number;        // 5% si montant > 100 000 FCFA
  taux_frais_pourcent: number;  // 0% ou 5%
  est_alerte_elevee: boolean;   // True si >= 250 000 FCFA
  valide_par?: string;
  date_traitement?: string;
  motif_rejet?: string;
}

export interface AdminTransaction {
  id: string;
  commande_id: string;
  nom_client: string;
  nom_boutique: string;
  montant_brut: number;
  moyen_paiement: string;
  commission_vendam: number; // 10% ou 15%
  taux_commission: number;
  net_commercant: number;
  statut: "confirme" | "en_attente_reglement" | "regle_au_vendeur" | "litige" | "rembourse";
  cinetpay_reference: string;
  rapprochement_ok: boolean;
  created_at: string;
}

export interface DisputeItem {
  id: string;
  commande_id: string;
  client_nom: string;
  boutique_nom: string;
  montant: number;
  motif: string;
  description: string;
  statut: "en_cours" | "resolu_remboursement" | "resolu_rejet" | "en_attente_commercant";
  date_creation: string;
  historique: {
    date: string;
    acteur: string;
    action: string;
  }[];
}

export interface AuditLogEntry {
  id: string;
  admin_username: string;
  action: string;
  target_type: "utilisateur" | "retrait" | "parametre" | "litige" | "auth" | "commercant" | "document_verification";
  target_id: string;
  details: string;
  timestamp: string;
}

export interface AdminSettings {
  seuil_retrait_min: number;         // défaut: 2 000
  seuil_alerte_retrait: number;      // défaut: 250 000 (modifié par Philippe)
  seuil_frais_retrait: number;       // défaut: 100 000 (modifié par Philippe)
  taux_frais_retrait: number;        // défaut: 5.0 % (modifié par Philippe)
  regles_confiance_auto: boolean;    // défaut: true
}

export interface AdminTeamRole {
  id: string;
  username: string;
  nom_complet: string;
  role: "super_admin" | "moderateur_kyc" | "superviseur_finances" | "support_litiges";
  email: string;
  statut: "actif" | "inactif";
  derniere_connexion: string;
}

export interface AdminUser {
  id: string;
  nom_complet: string;
  email: string;
  telephone: string;
  role: "commercant" | "admin" | "client";
  type_commercant?: "solo" | "entreprise";
  nom_entreprise?: string;
  rccm?: string;
  ifu?: string;
  type_abonnement?: "gratuit" | "premium";
  kyc_statut?: "verifie" | "en_attente" | "rejete" | "non_fourni";
  kyc_document_url?: string;
  statut_compte: "actif" | "suspendu";
  chiffre_affaires?: number;
  nombre_commandes?: number;
  created_at?: string;
}
