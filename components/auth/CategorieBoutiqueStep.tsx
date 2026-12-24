"use client";

import { Loader2 } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { FormHeader, RegisterErrorBanner, StepBack, SubmitButton } from "./ui";

export function CategorieBoutiqueStep({
  selectedCategorie,
  onSelect,
  onSubmit,
  loading,
  error,
  onSwitchToLogin,
  onBack,
}: {
  selectedCategorie: string;
  onSelect: (categorie: string) => void;
  onSubmit: () => void;
  loading: boolean;
  error: string;
  onSwitchToLogin: () => void;
  onBack: () => void;
}) {
  return (
    <div className="w-full">
      <StepBack onBack={onBack} />
      <FormHeader
        title="Secteur d'activité"
        subtitle="Choisissez la catégorie principale de votre boutique"
      />
      <RegisterErrorBanner error={error} onSwitchToLogin={onSwitchToLogin} />
      <div className="grid grid-cols-2 gap-2">
        {CATEGORIES.filter(c => c.id !== "autre").map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            className={`p-3 rounded-xl border-2 transition-all text-left cursor-pointer text-sm font-semibold flex items-center gap-2 ${selectedCategorie === cat.id ? "border-[#E8541A] bg-orange-50 text-[#E8541A]" : "border-gray-100 bg-white text-gray-700 hover:border-orange-200"}`}
          >
            <span className="text-lg">{cat.emoji}</span>
            <span className="leading-tight text-xs">{cat.nom}</span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: "24px" }}>
        <SubmitButton
          onClick={onSubmit}
          disabled={!selectedCategorie || loading}
        >
          {loading ? <Loader2 size={20} className="animate-spin" /> : "Créer ma boutique & démarrer"}
        </SubmitButton>
      </div>
    </div>
  );
}
