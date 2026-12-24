"use client";

import { Loader2 } from "lucide-react";
import { Field, FormHeader, PasswordField, RegisterErrorBanner, StepBack, SubmitButton } from "./ui";
import type { RegistrationForm, Role } from "./types";

export function InfosClientStep({
  role,
  form,
  update,
  showPass,
  onTogglePass,
  error,
  onSwitchToLogin,
  onSubmit,
  loading,
  onBack,
}: {
  role: Role;
  form: RegistrationForm;
  update: (key: string, value: string) => void;
  showPass: boolean;
  onTogglePass: () => void;
  error: string;
  onSwitchToLogin: () => void;
  onSubmit: () => void;
  loading: boolean;
  onBack: () => void;
}) {
  return (
    <div className="w-full">
      <StepBack onBack={onBack} />
      <FormHeader
        title={role === "commercant" ? "Vos identifiants de connexion" : "Créer mon compte"}
        subtitle={role === "commercant" ? "Définissez votre adresse email et votre mot de passe de connexion" : "Vos informations personnelles"}
      />
      <RegisterErrorBanner error={error} onSwitchToLogin={onSwitchToLogin} />
      <div className="space-y-4">
        {role === "client" && (
          <>
            <Field
              label="Nom complet *"
              placeholder="Ex: Ibrahim Traoré"
              value={form.nomComplet}
              onChange={(v) => update("nomComplet", v)}
            />
            <Field
              label="Téléphone *"
              type="tel"
              placeholder="+226 70 00 00 00"
              value={form.telephone}
              onChange={(v) => update("telephone", v)}
            />
          </>
        )}

        <Field
          label="Email de connexion *"
          type="email"
          placeholder="votre@email.com"
          value={form.email}
          onChange={(v) => update("email", v)}
        />

        <PasswordField
          label="Mot de passe *"
          placeholder="Minimum 6 caractères"
          value={form.password}
          onChange={(v) => update("password", v)}
          showPass={showPass}
          onToggle={onTogglePass}
        />

        <div style={{ marginTop: "28px" }}>
          <SubmitButton
            onClick={onSubmit}
            disabled={!form.email || !form.password || (role === "client" && !form.nomComplet) || loading}
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : "Créer mon compte"}
          </SubmitButton>
        </div>
      </div>
    </div>
  );
}
