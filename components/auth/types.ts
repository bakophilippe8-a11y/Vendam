export type Mode = "login" | "register";
export type RegStep = "profil" | "type_commercant" | "infos_commercant" | "categorie_boutique" | "infos_client";
export type Role = "client" | "commercant";
export type TypeCommercant = "solo" | "entreprise";

export type RegistrationForm = {
  email: string;
  password: string;
  nomComplet: string;
  telephone: string;
  ville: string;
  nomPrenom: string;
  nomEntreprise: string;
  rccm: string;
};

export type DocAnalysis = {
  status: "ready";
  docType: string;
  details: string[];
};
