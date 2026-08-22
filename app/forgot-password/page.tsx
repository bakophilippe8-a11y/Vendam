"use client";

import { useState } from "react";
import Link from "next/link";
import { Store, Loader2, CheckCircle, ArrowLeft, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetErr) {
        const msg = resetErr.message.toLowerCase();
        if (msg.includes("rate limit") || msg.includes("429")) {
          setError("⚠️ Quota d'envois atteint. Veuillez patienter quelques minutes avant de réessayer.");
        } else {
          setError(resetErr.message || "Impossible d'envoyer l'email de réinitialisation.");
        }
        setLoading(false);
        return;
      }

      setSubmitted(true);
      setLoading(false);
    } catch (err: any) {
      setError(err?.message || "Une erreur est survenue.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F5F5F7]">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 md:p-10 shadow-xl border border-gray-100">
        <div className="mb-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-50 text-[#E8541A] font-extrabold text-sm hover:bg-orange-100 transition-all border border-orange-200/80 no-underline"
          >
            <ArrowLeft size={16} /> Retour à la connexion
          </Link>
        </div>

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
            Mot de passe oublié ?
          </h1>
          <p className="text-gray-500 text-sm font-medium">
            Entrez votre adresse email ci-dessous pour recevoir un lien sécurisé de réinitialisation.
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
            <h3 className="text-lg font-bold text-green-900 mb-1">Email envoyé avec succès !</h3>
            <p className="text-xs text-green-800 font-medium mb-4">
              Un lien de réinitialisation a été envoyé à <strong>{email}</strong>. Vérifiez votre boîte de réception ainsi que vos spams.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center w-full py-3 rounded-xl bg-[#E8541A] text-white font-bold text-sm shadow-md hover:bg-[#C44310] transition-colors no-underline"
            >
              Retourner à la connexion
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResetRequest} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                Adresse email de votre compte *
              </label>
              <div className="relative flex items-center">
                <input
                  type="email"
                  style={{ height: "52px", paddingLeft: "44px", paddingRight: "16px" }}
                  className="w-full rounded-xl border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#E8541A] focus:ring-2 focus:ring-[#E8541A]/20 transition-all text-base font-medium shadow-sm"
                  placeholder="nom@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Mail className="absolute left-3.5 text-gray-400" size={18} />
              </div>
            </div>

            <div style={{ marginTop: "24px" }}>
              <button
                type="submit"
                disabled={loading || !email}
                style={{ height: "52px" }}
                className="w-full flex items-center justify-center rounded-xl bg-[#E8541A] hover:bg-[#C44310] text-white text-base font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.99] disabled:opacity-70 cursor-pointer border-none"
              >
                {loading ? <Loader2 size={20} className="animate-spin" /> : "Envoyer le lien de réinitialisation"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
