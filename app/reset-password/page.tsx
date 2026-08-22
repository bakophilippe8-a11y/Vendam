"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Store, Loader2, CheckCircle, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    if (password !== confirmPass) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateErr) {
        setError(updateErr.message || "Impossible de mettre à jour le mot de passe.");
        setLoading(false);
        return;
      }

      setSubmitted(true);
      setLoading(false);
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err: any) {
      setError(err?.message || "Une erreur est survenue.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F5F5F7]">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 md:p-10 shadow-xl border border-gray-100">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-3 no-underline mb-3 group">
            <div className="w-11 h-11 rounded-2xl gradient-bg flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
              <Store size={24} color="white" />
            </div>
            <span style={{ fontFamily: "var(--font-syne)" }} className="text-3xl font-black text-[#1A1730] tracking-tight">
              Vendam
            </span>
          </Link>
          <h1 className="text-2xl md:text-3xl font-black text-[#1A1730] tracking-tight mt-2 mb-2" style={{ fontFamily: "var(--font-syne)" }}>
            Nouveau mot de passe
          </h1>
          <p className="text-gray-500 text-sm font-medium">
            Définissez votre nouveau mot de passe sécurisé.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-600 text-sm font-medium border border-red-200">
            {error}
          </div>
        )}

        {submitted ? (
          <div className="p-6 rounded-2xl bg-green-50 border border-green-200 text-center">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-green-900 mb-1">Mot de passe réinitialisé !</h3>
            <p className="text-xs text-green-800 font-medium mb-4">
              Votre mot de passe a été mis à jour avec succès. Redirection vers la page de connexion...
            </p>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                Nouveau mot de passe *
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPass ? "text" : "password"}
                  style={{ height: "52px", paddingLeft: "16px", paddingRight: "48px" }}
                  className="w-full rounded-xl border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#E8541A] focus:ring-2 focus:ring-[#E8541A]/20 transition-all text-base font-medium shadow-sm"
                  placeholder="Minimum 6 caractères"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 p-1 text-gray-400 hover:text-gray-600 rounded transition-colors border-none bg-transparent"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                Confirmer le mot de passe *
              </label>
              <input
                type={showPass ? "text" : "password"}
                style={{ height: "52px", paddingLeft: "16px", paddingRight: "16px" }}
                className="w-full rounded-xl border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#E8541A] focus:ring-2 focus:ring-[#E8541A]/20 transition-all text-base font-medium shadow-sm"
                placeholder="Répétez le mot de passe"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                required
              />
            </div>

            <div style={{ marginTop: "24px" }}>
              <button
                type="submit"
                disabled={loading || !password}
                style={{ height: "52px" }}
                className="w-full flex items-center justify-center rounded-xl bg-[#E8541A] hover:bg-[#C44310] text-white text-base font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.99] disabled:opacity-70 cursor-pointer border-none"
              >
                {loading ? <Loader2 size={20} className="animate-spin" /> : "Mettre à jour le mot de passe"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
