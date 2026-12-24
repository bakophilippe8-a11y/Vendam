"use client";

import { CameraModal } from "./CameraModal";
import { DocumentUploadPanel } from "./DocumentUploadPanel";
import { useDocumentUpload } from "./useDocumentUpload";
import { Field, FormHeader, PasswordField, RegisterErrorBanner, StepBack, SubmitButton } from "./ui";
import type { RegistrationForm, TypeCommercant } from "./types";

export function InfosCommercantStep({
  typeCommercant,
  form,
  update,
  showPass,
  onTogglePass,
  error,
  onSwitchToLogin,
  onNext,
  onBack,
  onDocumentChange,
}: {
  typeCommercant: TypeCommercant;
  form: RegistrationForm;
  update: (key: string, value: string) => void;
  showPass: boolean;
  onTogglePass: () => void;
  error: string;
  onSwitchToLogin: () => void;
  onNext: () => void;
  onBack: () => void;
  onDocumentChange: (file: File | null, fileName: string) => void;
}) {
  const { videoRef, canvasRef, fallbackInputRef, state: docState, actions: docActions } =
    useDocumentUpload(typeCommercant, onDocumentChange);

  return (
    <div className="w-full">
      <StepBack onBack={onBack} />
      <FormHeader
        title="Informations de l'activité"
        subtitle="Renseignez vos coordonnées marchandes, votre compte et votre pièce d'identité"
      />
      <RegisterErrorBanner error={error} onSwitchToLogin={onSwitchToLogin} />
      <div className="space-y-4">
        {typeCommercant === "solo" ? (
          <Field
            label="Nom & Prénom *"
            placeholder="Ex: Amadou Traoré"
            value={form.nomPrenom}
            onChange={(v) => update("nomPrenom", v)}
          />
        ) : (
          <>
            <Field
              label="Nom de l'entreprise *"
              placeholder="Ex: TraoréTech SARL"
              value={form.nomEntreprise}
              onChange={(v) => update("nomEntreprise", v)}
            />
            <Field
              label="N° RCCM (optionnel)"
              placeholder="BF-OUA-01-2024-B12-00123"
              value={form.rccm}
              onChange={(v) => update("rccm", v)}
            />
          </>
        )}

        <Field
          label={typeCommercant === "solo" ? "Email de connexion *" : "Email de l'entreprise *"}
          type="email"
          placeholder={typeCommercant === "solo" ? "votre.email@exemple.com" : "contact@entreprise.com"}
          value={form.email}
          onChange={(v) => update("email", v)}
        />
        <Field
          label={typeCommercant === "solo" ? "Téléphone WhatsApp / Appel *" : "Téléphone entreprise / Gérant *"}
          type="tel"
          placeholder="+226 70 00 00 00"
          value={form.telephone}
          onChange={(v) => update("telephone", v)}
        />
        <PasswordField
          label="Mot de passe *"
          placeholder="Minimum 6 caractères"
          value={form.password}
          onChange={(v) => update("password", v)}
          showPass={showPass}
          onToggle={onTogglePass}
        />

        {/* Section Pièce d'Identité (CNIB / Passeport) */}
        <DocumentUploadPanel state={docState} actions={docActions} fallbackInputRef={fallbackInputRef} />

        <div style={{ marginTop: "24px" }}>
          <SubmitButton
            onClick={onNext}
            disabled={
              typeCommercant === "solo"
                ? (!form.nomPrenom || !form.email || !form.telephone || !form.password)
                : (!form.nomEntreprise || !form.email || !form.telephone || !form.password)
            }
          >
            Continuer vers mon secteur
          </SubmitButton>
        </div>
      </div>

      {/* Modal d'appareil photo en direct */}
      <CameraModal
        state={docState}
        actions={docActions}
        videoRef={videoRef}
        canvasRef={canvasRef}
      />
    </div>
  );
}
