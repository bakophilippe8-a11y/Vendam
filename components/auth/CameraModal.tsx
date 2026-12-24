"use client";

import { Camera, X, RefreshCw } from "lucide-react";
import type { DocumentActions, DocumentState } from "./useDocumentUpload";

export function CameraModal({
  state,
  actions,
  videoRef,
  canvasRef,
}: {
  state: DocumentState;
  actions: DocumentActions;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  if (!state.showCameraModal) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-between p-4 md:p-6 backdrop-blur-md animate-in fade-in">
      <canvas ref={canvasRef} className="hidden" />

      {/* Entête Modal */}
      <div className="w-full max-w-md flex items-center justify-between pt-2">
        <div className="flex items-center gap-2 text-white">
          <Camera size={22} className="text-[#E8541A]" />
          <span className="text-base font-extrabold">Prendre la photo CNIB</span>
        </div>
        <button
          type="button"
          onClick={actions.stopCamera}
          className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer border-none"
        >
          <X size={20} />
        </button>
      </div>

      {/* Viseur vidéo en direct avec cadre CNIB */}
      <div className="relative w-full max-w-md aspect-[4/3] rounded-3xl overflow-hidden border-2 border-white/20 bg-black my-auto shadow-2xl flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
        {/* Guide de cadrage de la carte */}
        <div className="absolute inset-5 border-2 border-dashed border-[#E8541A] rounded-2xl pointer-events-none flex flex-col justify-between p-3">
          <span className="text-[11px] font-bold text-white bg-[#E8541A] px-2.5 py-1 rounded-lg self-start shadow-sm">
            📷 Placez la pièce d'identité dans ce cadre
          </span>
        </div>
      </div>

      {/* Boutons de contrôle (Changer caméra + Déclencheur photo) */}
      <div className="w-full max-w-md flex items-center justify-around pb-6">
        <button
          type="button"
          onClick={actions.flipCamera}
          className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/20"
          title="Changer de caméra"
        >
          <RefreshCw size={22} />
        </button>

        {/* Bouton Déclencheur Grand Format */}
        <button
          type="button"
          onClick={actions.capturePhoto}
          className="w-20 h-20 rounded-full bg-[#E8541A] border-4 border-white text-white flex items-center justify-center shadow-2xl shadow-orange-500/50 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-white" />
        </button>

        <button
          type="button"
          onClick={actions.stopCamera}
          className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/20"
        >
          <X size={22} />
        </button>
      </div>
    </div>
  );
}
