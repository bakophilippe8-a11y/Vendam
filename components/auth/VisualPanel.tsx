"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Store } from "lucide-react";
import type { Mode } from "./types";

export function VisualPanel({ mode }: { mode: Mode }) {
  const isLogin = mode === "login";
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden px-10 py-16" style={{ background: "#0F0D1A" }}>
      {/* Fond orbes */}
      <div className="absolute inset-0 pointer-events-none">
        <div className={`absolute w-[500px] h-[500px] rounded-full blur-[120px] opacity-25 transition-all duration-700 ${isLogin ? "top-[-80px] right-[-80px] bg-orange-500" : "top-[-80px] left-[-80px] bg-orange-500"}`} />
        <div className={`absolute w-[400px] h-[400px] rounded-full blur-[100px] opacity-20 transition-all duration-700 ${isLogin ? "bottom-[-80px] left-[-80px] bg-pink-600" : "bottom-[-80px] right-[-80px] bg-pink-600"}`} />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "32px 32px" }} />
      </div>

      {/* Cercles concentriques décoratifs */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[600px] h-[600px] rounded-full border border-white/[0.04]" />
      </div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[400px] h-[400px] rounded-full border border-white/[0.06]" />
      </div>

      {/* Contenu */}
      <div className="relative z-10 text-center max-w-md">
        {/* Logo boutique officielle */}
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-8 shadow-2xl gradient-bg border border-white/20">
          <Store size={36} color="white" />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            {isLogin ? (
              <>
                <h2 className="text-3xl font-extrabold text-white mb-4 leading-tight whitespace-nowrap" style={{ fontFamily: "var(--font-syne, sans-serif)" }}>
                  Bon retour sur{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-pink-500">
                    Vendam !
                  </span>
                </h2>
                <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">
                  Accédez à votre espace marchand et gérez vos ventes depuis un seul tableau de bord.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-3xl font-extrabold text-white mb-4 leading-tight whitespace-nowrap" style={{ fontFamily: "var(--font-syne, sans-serif)" }}>
                  Rejoignez la{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-pink-500">
                    nouvelle ère !
                  </span>
                </h2>
                <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">
                  Créez votre boutique, utilisez l'IA pour vendre plus vite, et touchez des milliers de clients en Afrique.
                </p>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Indicateurs de points */}
        <div className="flex items-center justify-center gap-2 mt-8">
          {["Burkina Faso", "CEDEAO", "Afrique"].map((label) => (
            <span key={label} className="text-xs text-gray-500 px-3 py-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
