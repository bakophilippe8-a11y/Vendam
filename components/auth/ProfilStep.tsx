"use client";

import { FormHeader, GoogleButton, OrSeparator, StepBack } from "./ui";
import type { Role } from "./types";

const options: { value: Role; label: string; desc: string; emoji: string }[] = [
  { value: "client", label: "Acheteur", desc: "Parcourez et achetez des produits", emoji: "🛒" },
  { value: "commercant", label: "Commerçant", desc: "Ouvrez votre boutique et vendez en ligne", emoji: "🏪" },
];

export function ProfilStep({
  role,
  onSelect,
  onSwitchToLogin,
  onBack,
}: {
  role: Role;
  onSelect: (role: Role) => void;
  onSwitchToLogin: () => void;
  onBack: () => void;
}) {
  return (
    <div className="w-full">
      <StepBack onBack={onBack} label="Accueil" />

      {/* En-tête : Logo Vendam + Titre + Subtitle (Remonté tout en haut vers le titre) */}
      <FormHeader
        title="Créer un compte"
        subtitle="Choisissez comment vous souhaitez utiliser Vendam"
      />

      {/* Cartes de choix (Boutons Acheteur et Commerçant décollés avec style direct) + Google + Se connecter */}
      <div style={{ marginTop: "32px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onSelect(opt.value)}
              className={`w-full flex items-center gap-5 p-5 rounded-2xl border-2 transition-all text-left cursor-pointer bg-white group ${role === opt.value ? "border-[#E8541A] bg-orange-50/50" : "border-gray-200 hover:border-orange-300 shadow-sm"}`}
            >
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-orange-50/80 border border-orange-100 shrink-0 group-hover:scale-105 transition-transform">{opt.emoji}</div>
              <div>
                <div className="font-extrabold text-[#1A1730] text-base md:text-lg">{opt.label}</div>
                <div className="text-gray-500 text-xs md:text-sm mt-0.5">{opt.desc}</div>
              </div>
            </button>
          ))}
        </div>

        {/* Séparateur + Google */}
        <div className="mt-8 md:mt-10">
          <OrSeparator className="mb-6" />
          <GoogleButton label="S'inscrire avec Google" />
        </div>

        <p className="text-center text-sm text-gray-500 mt-8 pb-4 font-medium">
          Déjà un compte ?{" "}
          <button onClick={onSwitchToLogin} className="text-[#E8541A] font-bold hover:underline cursor-pointer bg-transparent border-none p-0 text-sm">
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
}
