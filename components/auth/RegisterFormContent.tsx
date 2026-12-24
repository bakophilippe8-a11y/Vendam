"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/constants";
import { CategorieBoutiqueStep } from "./CategorieBoutiqueStep";
import { InfosClientStep } from "./InfosClientStep";
import { InfosCommercantStep } from "./InfosCommercantStep";
import { ProfilStep } from "./ProfilStep";
import { TypeCommercantStep } from "./TypeCommercantStep";
import type { RegStep, RegistrationForm, Role, TypeCommercant } from "./types";

function parseError(err: unknown): string {
  if (!err) return "Une erreur est survenue lors de l'inscription.";
  const str = typeof err === "string" ? err : (err as { message?: string }).message || JSON.stringify(err);
  if (str.includes("over_email_send_rate_limit") || str.includes("rate limit") || str.includes("429")) {
    return "Limite d'inscriptions par heure atteinte. Veuillez réessayer dans quelques minutes.";
  }
  if (str === "{}" || !str.trim()) return "Erreur technique. Vérifiez que l'inscription par email est active dans Supabase.";
  if (str.includes("Email signups are disabled") || str.includes("disabled")) return "⚠️ Les inscriptions par Email sont désactivées dans Supabase. Activez-les dans Authentication > Providers > Email.";
  if (str.includes("User already registered") || str.includes("already exists")) return "Cette adresse email est déjà associée à un compte Vendam.";
  if (str.includes("Password should be at least") || str.includes("least 6 characters")) return "Le mot de passe doit contenir au moins 6 caractères.";
  return str;
}

export function RegisterFormContent({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const typeParam = params.get("type");

  const [step, setStep] = useState<RegStep>(typeParam === "commercant" ? "type_commercant" : "profil");
  const [role, setRole] = useState<Role>(typeParam === "commercant" ? "commercant" : "client");
  const [typeCommercant, setTypeCommercant] = useState<TypeCommercant>("solo");
  const [selectedCategorie, setSelectedCategorie] = useState("");

  const [form, setForm] = useState<RegistrationForm>({
    email: "", password: "", nomComplet: "", telephone: "", ville: "Ouagadougou",
    nomPrenom: "", nomEntreprise: "", rccm: "",
  });

  const [cnibFile, setCnibFile] = useState<File | null>(null);
  const [cnibFileName, setCnibFileName] = useState<string>("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (k: string, v: string) => { setForm((p) => ({ ...p, [k]: v })); setError(""); };

  const handleRegister = async () => {
    setLoading(true); setError("");
    const supabase = createClient();

    const { data: authData, error: authErr } = await supabase.auth.signUp({
      email: form.email, password: form.password,
      options: { data: { full_name: form.nomComplet || form.nomPrenom || form.nomEntreprise } },
    });

    let userId = authData?.user?.id;
    let hasSession = !!authData?.session;

    if (authErr || !userId) {
      const authErrMsg = typeof authErr?.message === "string" ? authErr.message.toLowerCase() : "";
      const errStr = JSON.stringify(authErr || {}) + " " + authErrMsg;
      if (errStr.includes("rate_limit") || errStr.includes("429")) {
        setError("⚠️ Quota d'inscriptions par heure atteint. Veuillez réessayer plus tard.");
        setLoading(false); return;
      }
      const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
      if (loginData?.user) { userId = loginData.user.id; hasSession = true; }
      else if (loginErr?.message?.toLowerCase().includes("email not confirmed") || authErrMsg.includes("email not confirmed")) {
        setError("Votre compte a été créé. Veuillez confirmer votre email avant de vous connecter."); setLoading(false); return;
      } else {
        setError(parseError(authErr)); setLoading(false); return;
      }
    }

    if (!hasSession || !userId) {
      setError("Votre compte a été créé. Vérifiez votre boîte mail pour confirmer votre inscription.");
      setLoading(false); return;
    }

    const generateCode = () => "VENDAM-" + Math.random().toString(36).substring(2, 6).toUpperCase();
    await supabase.from("utilisateurs").upsert({
      id: userId, email: form.email,
      nom_complet: form.nomComplet || form.nomPrenom || form.nomEntreprise || form.email.split("@")[0],
      telephone: form.telephone || "Non renseigné", ville: form.ville || "Ouagadougou",
      role, code_parrainage: generateCode(),
    });

    const refCode = params.get("ref");
    if (refCode) await supabase.rpc("process_referral_bonus", { parrain_code_param: refCode, filleul_id_param: userId });

    if (role === "commercant") {
      const { data: existingCommercant } = await supabase.from("commercants").select("id").eq("utilisateur_id", userId).single();
      let commercantId = existingCommercant?.id;
      if (!commercantId) {
        const { data: nouvCommercant } = await supabase.from("commercants").insert({
          utilisateur_id: userId, type_commercant: typeCommercant,
          nom_prenom: typeCommercant === "solo" ? form.nomPrenom : null,
          nom_entreprise: typeCommercant === "entreprise" ? form.nomEntreprise : null,
          rccm: form.rccm || null,
        }).select("id").single();
        commercantId = nouvCommercant?.id;
      }

      if (commercantId) {
        // Enregistrement dans la table documents_verification pour validation admin
        const fileUrls: string[] = [];
        if (cnibFile) {
          const pathName = `${commercantId}/${Date.now()}_${cnibFile.name}`;
          const { data: uploadRes, error: uploadError } = await supabase.storage
            .from("documents_kyc")
            .upload(pathName, cnibFile);
          if (uploadError || !uploadRes?.path) {
            console.error("Upload document KYC impossible:", uploadError);
            throw new Error("L'envoi de votre pièce d'identité a échoué. Réessayez.");
          }
          const { data: pubUrl } = supabase.storage.from("documents_kyc").getPublicUrl(uploadRes.path);
          if (pubUrl?.publicUrl) fileUrls.push(pubUrl.publicUrl);
        }

        if (fileUrls.length > 0) {
          const { error: docError } = await supabase.from("documents_verification").insert({
            commercant_id: commercantId,
            type_document: typeCommercant === "solo" ? "cnib" : "rccm_cnib",
            fichiers_urls: fileUrls,
            statut: "en_attente",
            date_soumission: new Date().toISOString(),
          });
          if (docError) {
            console.error("Enregistrement dossier KYC impossible:", docError);
            throw new Error("Votre dossier KYC n'a pas pu être enregistré.");
          }
        }
      }

      if (commercantId && selectedCategorie) {
        const boutiqueSlug = slugify((typeCommercant === "solo" ? form.nomPrenom : form.nomEntreprise) || form.email.split("@")[0]);
        const { data: existingBoutique } = await supabase.from("boutiques").select("id").eq("commercant_id", commercantId).single();
        if (!existingBoutique) {
          await supabase.from("boutiques").insert({
            commercant_id: commercantId, nom: typeCommercant === "solo" ? form.nomPrenom : form.nomEntreprise,
            slug: boutiqueSlug + "-" + Math.random().toString(36).substring(2, 6), categorie: selectedCategorie,
          });
        }
      }
      router.push("/dashboard");
    } else {
      router.push("/catalogue");
    }
  };

  const shared = {
    form,
    update,
    showPass,
    onTogglePass: () => setShowPass(!showPass),
    error,
    onSwitchToLogin,
  };

  if (step === "profil") return (
    <ProfilStep
      role={role}
      onSelect={(r) => { setRole(r); setStep(r === "commercant" ? "type_commercant" : "infos_client"); }}
      onSwitchToLogin={onSwitchToLogin}
      onBack={() => router.push("/")}
    />
  );

  if (step === "type_commercant") return (
    <TypeCommercantStep
      onSelect={(t) => { setTypeCommercant(t); setStep("infos_commercant"); }}
      onBack={() => setStep("profil")}
    />
  );

  if (step === "infos_commercant") return (
    <InfosCommercantStep
      {...shared}
      typeCommercant={typeCommercant}
      onNext={() => setStep("categorie_boutique")}
      onBack={() => setStep("type_commercant")}
      onDocumentChange={(file, fileName) => { setCnibFile(file); setCnibFileName(fileName); }}
    />
  );

  if (step === "categorie_boutique") return (
    <CategorieBoutiqueStep
      selectedCategorie={selectedCategorie}
      onSelect={setSelectedCategorie}
      onSubmit={handleRegister}
      loading={loading}
      error={error}
      onSwitchToLogin={onSwitchToLogin}
      onBack={() => setStep("infos_commercant")}
    />
  );

  if (step === "infos_client") return (
    <InfosClientStep
      {...shared}
      role={role}
      onSubmit={handleRegister}
      loading={loading}
      onBack={() => setStep(role === "commercant" ? "categorie_boutique" : "profil")}
    />
  );

  return null;
}
