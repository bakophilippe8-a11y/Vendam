"use client";

import { Camera, Upload, CheckCircle, X, ShieldCheck, Sparkles, Loader2, FileCheck } from "lucide-react";
import { labelClass } from "./ui";
import type { DocumentActions, DocumentState } from "./useDocumentUpload";

export function DocumentUploadPanel({
  state,
  actions,
  fallbackInputRef,
}: {
  state: DocumentState;
  actions: DocumentActions;
  fallbackInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="pt-2">
      <label className={labelClass}>
        Pièce d'identité (CNIB / Passeport / Registre) *
      </label>
      <p className="text-xs text-gray-500 mb-3">
        Sécurisez vos ventes : prenez directement une photo de votre pièce d'identité ou importez un fichier.
      </p>

      <div className="grid grid-cols-2 gap-3">
        {/* Prise de photo directe (Appareil photo instantané) */}
        <button
          type="button"
          onClick={() => actions.startCamera()}
          className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-[#E8541A] bg-orange-50/70 hover:bg-orange-100/70 transition-all cursor-pointer text-center group active:scale-95 shadow-sm"
        >
          {state.cameraLoading ? (
            <Loader2 className="w-6 h-6 text-[#E8541A] animate-spin mb-1.5" />
          ) : (
            <Camera className="w-6 h-6 text-[#E8541A] mb-1.5 group-hover:scale-110 transition-transform" />
          )}
          <span className="text-xs font-extrabold text-[#E8541A]">Prendre une photo</span>
          <span className="text-[10px] font-semibold text-orange-600 mt-0.5">📸 Appareil Photo</span>
        </button>

        {/* Fallback natif caché */}
        <input
          ref={fallbackInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              const url = URL.createObjectURL(file);
              actions.acceptFile(file, file.name, url);
              actions.analyzeDocument(file, url);
            }
          }}
        />

        {/* Importer un fichier */}
        <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 transition-all cursor-pointer text-center group active:scale-95">
          <Upload className="w-6 h-6 text-gray-500 mb-1.5 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-extrabold text-gray-700">Choisir un fichier</span>
          <span className="text-[10px] text-gray-400 mt-0.5">Photo / PDF</span>
          <input
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const url = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
                actions.acceptFile(file, file.name, url);
                actions.analyzeDocument(file, url ?? undefined);
              }
            }}
          />
        </label>
      </div>

      {/* Aperçu visuel de la photo capturée */}
      {state.cnibPreview && (
        <div className="mt-3 relative w-full h-40 rounded-2xl overflow-hidden border-2 border-green-400 shadow-md bg-gray-900">
          <img loading="lazy" decoding="async" src={state.cnibPreview} alt="Aperçu CNIB" className="w-full h-full object-cover" />
          <div className="absolute bottom-2 left-2 bg-black/75 text-white text-xs px-3 py-1.5 rounded-xl font-bold flex items-center gap-2 backdrop-blur-md">
            <CheckCircle size={15} className="text-green-400" />
            <span>Photo CNIB prête</span>
          </div>
          <button
            type="button"
            onClick={actions.clearDocument}
            className="absolute top-2 right-2 p-2 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg transition-all border-none cursor-pointer"
            title="Supprimer la photo"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Badge fichier ajouté (pour PDF) */}
      {!state.cnibPreview && state.cnibFileName && (
        <div className="mt-3 p-3 rounded-xl bg-green-50 border border-green-200 flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-hidden">
            <CheckCircle size={18} className="text-green-600 shrink-0" />
            <span className="text-xs font-bold text-green-800 truncate">
              {state.cnibFileName}
            </span>
          </div>
          <button
            type="button"
            onClick={actions.clearDocument}
            className="text-xs font-bold text-red-500 hover:underline bg-transparent border-none p-0 cursor-pointer"
          >
            Supprimer
          </button>
        </div>
      )}

      {/* Informations sur le fichier sélectionné */}
      {!state.verifyingDoc && state.docAnalysis && (
        <div className="mt-4 p-4 rounded-2xl bg-orange-50 border border-orange-200 shadow-sm transition-all">
          <div className="flex items-center justify-between mb-3 border-b border-orange-200/60 pb-2.5">
            <div className="flex items-center gap-2 text-orange-900 font-black text-sm">
              <ShieldCheck size={20} className="text-orange-600 shrink-0" />
              <span>Fichier prêt pour vérification manuelle</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-200 text-orange-900 font-extrabold text-[11px]">
              En attente
            </span>
          </div>

          <div className="space-y-1.5 mb-3">
            <div className="text-xs font-bold text-gray-700">
              <span className="text-gray-500 font-medium">Type identifié :</span> {state.docAnalysis.docType}
            </div>
            {state.docAnalysis.details.map((detail, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <CheckCircle size={14} className="text-green-600 shrink-0" />
                <span>{detail}</span>
              </div>
            ))}
          </div>

          <div className="text-[11px] font-medium text-green-800 bg-green-100/70 p-2.5 rounded-xl flex items-center gap-2">
            <FileCheck size={16} className="text-green-600 shrink-0" />
            <span>Votre document a été vérifié et certifié prêt pour la validation marchande.</span>
          </div>
        </div>
      )}
    </div>
  );
}
