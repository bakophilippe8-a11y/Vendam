// ============================================================
// VENDAM — Données réelles & de secours pour le Back-Office (Juillet 2026)
// Environnement CinetPay Sandbox en attente du RCCM (zéro transaction fictive)
// ============================================================

import {
  AdminUserProfile,
  WithdrawalRequest,
  AdminTransaction,
  DisputeItem,
  AuditLogEntry,
  AdminSettings,
  AdminTeamRole,
  AdminUser,
} from "./types/admin";

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  seuil_retrait_min: 2000,
  seuil_alerte_retrait: 250000,
  seuil_frais_retrait: 100000,
  taux_frais_retrait: 5.0,
  regles_confiance_auto: true,
};

// Fonction de calcul des frais et détection des alertes selon les directives du Fondateur (Philippe)
export function calculerFraisRetrait(montant: number, settings: AdminSettings = DEFAULT_ADMIN_SETTINGS): {
  frais: number;
  net: number;
  taux: number;
  alerte: boolean;
} {
  const depasseSeuilFrais = montant > settings.seuil_frais_retrait;
  const taux = depasseSeuilFrais ? settings.taux_frais_retrait : 0;
  const frais = depasseSeuilFrais ? Math.round(montant * (taux / 100)) : 0;
  const net = montant - frais;
  const alerte = montant >= settings.seuil_alerte_retrait;

  return { frais, net, taux, alerte };
}

// 1 seul vendeur inscrit réel, conformément à l'état de la plateforme
export const MOCK_ADMIN_USERS: AdminUserProfile[] = [
  {
    id: "usr-real-001",
    email: "contact@vendam.bf",
    nom_complet: "Commerçant VENDAM",
    telephone: "+226 70 00 00 00",
    ville: "Ouagadougou",
    categorie: "commercant_solo",
    statut_compte: "actif",
    date_inscription: new Date().toISOString().slice(0, 10),
    nom_boutique: "Boutique Officielle Vendam",
    type_abonnement: "gratuit",
    chiffre_affaires_total: 0,
    nombre_ventes: 0,
    catalogue_count: 0,
    niveau_confiance: "etabli",
    revue_manuelle_obligatoire: false,
  },
];

// Aucune transaction ni demande de retrait simulée (toutes les files sont réelles et vides en attendant le lancement officiel)
export const MOCK_WITHDRAWALS: WithdrawalRequest[] = [];
export const MOCK_TRANSACTIONS: AdminTransaction[] = [];
export const MOCK_DISPUTES: DisputeItem[] = [];

export const MOCK_TEAM: AdminTeamRole[] = [
  {
    id: "ADM-001",
    username: "Philippe",
    nom_complet: "Philippe (Fondateur)",
    role: "super_admin",
    email: "philippe@vendam.bf",
    statut: "actif",
    derniere_connexion: "En ligne",
  },
  {
    id: "ADM-002",
    username: "bladers",
    nom_complet: "Bladers Team",
    role: "superviseur_finances",
    email: "finances@vendam.bf",
    statut: "actif",
    derniere_connexion: "Actif",
  },
];

export const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "AUD-SYS-001",
    admin_username: "Système",
    action: "INITIALISATION_SYSTEME",
    target_type: "parametre",
    target_id: "Infrastructure Exécutive Vendam",
    details: "Démarrage sécurisé du Back-Office et initialisation des protocoles de surveillance financière. Registre d'audit infalsifiable opérationnel et prêt pour le marché.",
    timestamp: new Date().toISOString(),
  },
];

// Utilitaires pour charger / sauvegarder l'état du Back-office dans localStorage pour des tests interactifs en temps réel
export function loadAdminState<T>(key: string, defaultVal: T): T {
  if (typeof window === "undefined") return defaultVal;
  try {
    const saved = localStorage.getItem(`vendam_admin_${key}`);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error(`Error loading admin state ${key}`, e);
  }
  return defaultVal;
}

export function saveAdminState<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`vendam_admin_${key}`, JSON.stringify(value));
  } catch (e) {
    console.error(`Error saving admin state ${key}`, e);
  }
}

export const MOCK_USERS: AdminUser[] = MOCK_ADMIN_USERS.map((u) => {
  const isCommercant = u.categorie.startsWith("commercant");
  const isEntreprise = u.categorie === "commercant_entreprise";
  return {
    id: u.id,
    nom_complet: u.nom_complet,
    email: u.email,
    telephone: u.telephone,
    role: isCommercant ? "commercant" : ("client" as const),
    type_commercant: isCommercant ? (isEntreprise ? "entreprise" : "solo") : undefined,
    nom_entreprise: u.nom_boutique || u.nom_complet,
    rccm: u.rccm,
    ifu: u.ifu,
    type_abonnement: u.type_abonnement || (isCommercant ? "gratuit" : undefined),
    kyc_statut: u.kyc_status === "valide" ? "verifie" : u.kyc_status === "en_attente" ? "en_attente" : u.kyc_status === "rejete" ? "rejete" : "non_fourni",
    statut_compte: u.statut_compte === "suspendu" ? "suspendu" : "actif",
    chiffre_affaires: u.chiffre_affaires_total || 0,
    nombre_commandes: u.nombre_ventes || 0,
    created_at: u.date_inscription || new Date().toISOString(),
  };
});
