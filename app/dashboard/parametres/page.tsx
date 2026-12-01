"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Settings, Shield, Bell, CreditCard, User, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function ParametresPage() {
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifSms, setNotifSms] = useState(true);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPreferences() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("utilisateurs")
        .select("notif_email, notif_sms")
        .eq("id", user.id)
        .single();
      if (data) {
        setNotifEmail(data.notif_email !== false);
        setNotifSms(data.notif_sms !== false);
      }
    }
    loadPreferences();
  }, []);

  const handleSave = async () => {
    setError("");
    setSaved(false);

    if (newPass || confirmPass) {
      if (newPass.length < 8) {
        setError("Le mot de passe doit contenir au moins 8 caractères.");
        return;
      }
      if (newPass !== confirmPass) {
        setError("Les mots de passe ne correspondent pas.");
        return;
      }
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Session expirée.");

      const { error: profileError } = await supabase
        .from("utilisateurs")
        .update({ notif_email: notifEmail, notif_sms: notifSms })
        .eq("id", user.id);
      if (profileError) throw profileError;

      if (newPass) {
        const { error: passwordError } = await supabase.auth.updateUser({ password: newPass });
        if (passwordError) throw passwordError;
      }

      setNewPass("");
      setConfirmPass("");
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-12 max-w-7xl w-full mx-auto">
      {/* Header */}
      <div className="border-b border-gray-200/60 pb-6">
        <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl font-extrabold text-[#1A1730] tracking-tight">
          Paramètres du compte
        </h1>
        <p className="text-gray-500 text-base mt-1.5">
          Gérez vos préférences de sécurité, vos abonnements et vos notifications commerciales
        </p>
      </div>

      {error && (
        <div className="alert p-4 rounded-2xl flex items-center gap-3 bg-red-50 text-red-800 border border-red-200 shadow-sm">
          <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
          <span className="font-semibold text-sm">{error}</span>
        </div>
      )}
      {saved && (
        <div className="alert alert-success p-4 rounded-2xl flex items-center gap-3 bg-green-50 text-green-800 border border-green-200 shadow-sm animate-fade-in">
          <CheckCircle2 size={20} className="text-green-600 flex-shrink-0" />
          <span className="font-semibold text-sm">Vos préférences ont été enregistrées avec succès !</span>
        </div>
      )}

      {/* Section Premium */}
      <div id="premium" className="card p-8 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent border border-amber-300/60 shadow-sm rounded-3xl space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <span className="badge badge-gold px-3.5 py-1.5 text-xs uppercase font-bold tracking-wider mb-2 inline-block">Plan actuel : Standard (Gratuit)</span>
            <h2 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730]">
              Passez à la vitesse supérieure avec Vendam Premium
            </h2>
            <p className="text-gray-600 text-sm max-w-xl mt-1 leading-relaxed">
              Débloquez des produits illimités, 0% de frais de gestion publicitaire, un badge de confiance doré et l'IA marketing VIP pour 15 000 FCFA / mois.
            </p>
          </div>
          <Link 
            href="/dashboard/premium" 
            className="btn btn-primary px-6 py-3.5 rounded-xl shadow-md shadow-orange-500/20 font-semibold flex-shrink-0 active:scale-95 transition-all cursor-pointer inline-flex items-center no-underline"
          >
            ⭐ Activer Premium (15 000 F)
          </Link>
        </div>
      </div>

      {/* Notifications */}
      <div className="card p-8 border border-gray-200/80 shadow-sm rounded-3xl space-y-6 bg-white">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold">
            <Bell size={20} />
          </div>
          <div>
            <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-lg font-bold text-[#1A1730]">Notifications de commandes</h3>
            <p className="text-gray-400 text-xs">Choisissez comment vous souhaitez être prévenu lors d'un nouvel achat</p>
          </div>
        </div>

        <div className="space-y-5">
          <label className="flex items-center justify-between cursor-pointer p-4 rounded-2xl hover:bg-gray-50 border border-gray-100 transition-colors active:scale-[0.99]">
            <div>
              <div className="font-bold text-[#1A1730] text-sm">Notifications par E-mail</div>
              <div className="text-gray-500 text-xs mt-0.5">Recevoir un récapitulatif PDF à chaque commande client</div>
            </div>
            <input
              type="checkbox"
              checked={notifEmail}
              onChange={(e) => setNotifEmail(e.target.checked)}
              className="w-5 h-5 accent-orange-600 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer p-4 rounded-2xl hover:bg-gray-50 border border-gray-100 transition-colors active:scale-[0.99]">
            <div>
              <div className="font-bold text-[#1A1730] text-sm">Alertes SMS & WhatsApp (Express)</div>
              <div className="text-gray-500 text-xs mt-0.5">Recevoir une notification instantanée sur votre numéro de téléphone</div>
            </div>
            <input
              type="checkbox"
              checked={notifSms}
              onChange={(e) => setNotifSms(e.target.checked)}
              className="w-5 h-5 accent-orange-600 rounded cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Sécurité */}
      <div className="card p-8 border border-gray-200/80 shadow-sm rounded-3xl space-y-6 bg-white">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Shield size={20} />
          </div>
          <div>
            <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-lg font-bold text-[#1A1730]">Sécurité de l'espace commerçant</h3>
            <p className="text-gray-400 text-xs">Modifiez votre mot de passe et vos informations d'accès</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="label">Nouveau mot de passe</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="input bg-gray-50" 
            />
          </div>
          <div>
            <label className="label">Confirmer le mot de passe</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              className="input bg-gray-50" 
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button 
            onClick={handleSave} 
            disabled={saving} 
            className="btn btn-primary px-8 py-3.5 rounded-xl font-bold shadow-md active:scale-95 transition-all cursor-pointer inline-flex items-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Enregistrement...</span>
              </>
            ) : (
              <span>Enregistrer les modifications</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
