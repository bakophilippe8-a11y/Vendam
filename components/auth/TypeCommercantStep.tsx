"use client";

import { FormHeader, StepBack } from "./ui";
import type { TypeCommercant } from "./types";

const options: { value: TypeCommercant; label: string; desc: string; emoji: string }[] = [
  { value: "solo", label: "Entrepreneur individuel", desc: "Artisan, vendeur solo, indépendant", emoji: "👤" },
  { value: "entreprise", label: "Entreprise / Société", desc: "Société enregistrée, PME, SARL...", emoji: "🏢" },
];

export function TypeCommercantStep({
  onSelect,
  onBack,
}: {
  onSelect: (type: TypeCommercant) => void;
  onBack: () => void;
}) {
  return (
    <div className="w-full">
      <StepBack onBack={onBack} />
      <FormHeader
        title="Votre profil commerçant"
        subtitle="Sélectionnez votre type d'activité"
      />
      <div className="space-y-8 md:space-y-10 mt-8 md:mt-10">
        {options.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onSelect(opt.value)}
            className="w-full flex items-center gap-5 p-5 rounded-2xl border-2 border-gray-100 hover:border-orange-300 transition-all text-left cursor-pointer bg-white shadow-sm hover:shadow-md group"
          >
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-orange-50/80 border border-orange-100 shrink-0 group-hover:scale-105 transition-transform">{opt.emoji}</div>
            <div>
              <div className="font-extrabold text-[#1A1730] text-base md:text-lg">{opt.label}</div>
              <div className="text-gray-500 text-xs md:text-sm mt-0.5">{opt.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
