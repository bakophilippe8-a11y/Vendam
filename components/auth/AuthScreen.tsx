"use client";

import { useState, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";
import { LoginFormContent } from "./LoginFormContent";
import { RegisterFormContent } from "./RegisterFormContent";
import { VisualPanel } from "./VisualPanel";
import type { Mode } from "./types";

function AuthFormContent({ mode, onSwitchMode }: { mode: Mode; onSwitchMode: (mode: Mode) => void }) {
  return mode === "login"
    ? <LoginFormContent onSwitchToRegister={() => onSwitchMode("register")} />
    : (
      <Suspense fallback={<div className="flex justify-center p-8"><Loader2 className="animate-spin text-[#E8541A]" size={28} /></div>}>
        <RegisterFormContent onSwitchToLogin={() => onSwitchMode("login")} />
      </Suspense>
    );
}

export function AuthScreen({ initialMode }: { initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const isLogin = mode === "login";

  return (
    <div className="min-h-screen w-full overflow-hidden" style={{ background: "#F5F5F7" }}>
      {/* Layout desktop : grille 2 colonnes */}
      <div className="hidden lg:grid lg:grid-cols-2 min-h-screen">
        {/* Colonne Visuelle */}
        <motion.div
          animate={{ order: isLogin ? 2 : 1 }}
          className={`relative min-h-screen ${isLogin ? "lg:col-start-2" : "lg:col-start-1"}`}
          style={{ gridColumn: isLogin ? "2" : "1", gridRow: "1" }}
        >
          <VisualPanel mode={mode} />
        </motion.div>

        {/* Colonne Formulaire */}
        <div
          className="relative flex items-center justify-center px-6 md:px-12 py-8 bg-white min-h-screen overflow-y-auto"
          style={{ gridColumn: isLogin ? "1" : "2", gridRow: "1" }}
        >
          <div className="w-full max-w-xl my-auto py-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: isLogin ? -24 : 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isLogin ? 24 : -24 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
              >
                <AuthFormContent mode={mode} onSwitchMode={setMode} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Layout mobile : une seule colonne pleine largeur */}
      <div className="lg:hidden relative flex flex-col min-h-screen bg-white">
        <div className="flex-1 flex items-center justify-center px-5 py-8 overflow-y-auto">
          <div className="w-full max-w-md my-auto py-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
              >
                <AuthFormContent mode={mode} onSwitchMode={setMode} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
