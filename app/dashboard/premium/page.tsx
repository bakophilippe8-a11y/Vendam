"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  CheckCircle2, Sparkles, ShieldCheck, Zap, 
  TrendingUp, ArrowLeft, Loader2, Award, Smartphone, Lock, Globe
} from "lucide-react";
import { paymentGateway } from "@/lib/payment/aggregator";

export default function PremiumPage() {
  const router = useRouter();
  const [operator, setOperator] = useState<"orange" | "moov" | "coris" | "card">("orange");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [activated, setActivated] = useState(false);
  const [error, setError] = useState("");
  const [txInfo, setTxInfo] = useState<{ id?: string; message?: string }>({});

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (operator !== "card" && !phone.trim()) {
      setError("Veuillez saisir votre numéro Mobile Money pour recevoir l'invitation de paiement.");
      return;
    }
    setError("");
    setLoading(true);
    
    try {
      // Exécution via l'architecture professionnelle de passerelle d'agrégation
      const result = await paymentGateway.processPayment({
        amount: 15000,
        currency: "XOF",
        phoneNumber: phone,
        operator: operator,
        transactionReference: `VENDAM-VIP-${Date.now()}`,
        description: "Souscription Vendam Premium 15 000 FCFA / mois",
      });

      setLoading(false);
      if (result.success) {
        setTxInfo({ id: result.transactionId, message: result.message });
        setActivated(true);
        if (typeof window !== "undefined") {
          localStorage.setItem("vendam_premium", "true");
          localStorage.setItem("vendam_last_tx", result.transactionId);
          window.dispatchEvent(new Event("storage"));
        }
      } else {
        setError(result.message || "Échec du traitement du paiement par l'opérateur.");
      }
    } catch (err: any) {
      setLoading(false);
      setError("Erreur de connexion sécurisée avec la passerelle d'agrégation.");
    }
  };

  if (activated) {
    return (
      <div className="max-w-5xl mx-auto py-12 px-4 w-full">
        <div className="card p-12 text-center space-y-8 border-2 border-amber-400 bg-gradient-to-b from-amber-500/10 via-white to-white shadow-2xl rounded-3xl relative overflow-hidden">
          <div className="w-24 h-24 bg-gradient-to-tr from-amber-400 to-orange-500 rounded-3xl mx-auto flex items-center justify-center shadow-lg shadow-orange-500/30 animate-bounce">
            <Award size={48} className="text-white" />
          </div>
          <span className="badge badge-gold px-5 py-2 text-sm uppercase tracking-wider font-extrabold mx-auto inline-flex items-center gap-2 shadow-sm">
            <Sparkles size={16} /> Statut VIP Certifié & Activé
          </span>
          <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-4xl font-black text-[#1A1730] tracking-tight">
            Félicitations 🎉 ! Vous êtes maintenant Vendeur Premium !
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto leading-relaxed">
            Votre transaction de <strong>15 000 FCFA</strong> (Réf: <code className="font-mono bg-gray-100 px-2 py-1 rounded text-orange-600">{txInfo.id}</code>) a été traitée avec succès. Tous vos avantages (stock illimité, commission à 10%, badge doré et IA VIP) sont immédiatement appliqués !
          </p>
          <div className="p-5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-base font-semibold max-w-xl mx-auto flex items-center justify-center gap-3 shadow-inner">
            <ShieldCheck size={24} className="text-amber-600 flex-shrink-0" />
            Badge de confiance appliqué et synchronisé sur la marketplace
          </div>
          <div className="pt-6 flex justify-center gap-4">
            <Link 
              href="/dashboard" 
              className="btn btn-primary px-10 py-5 rounded-2xl font-bold shadow-xl shadow-orange-500/20 active:scale-95 transition-all text-lg inline-flex items-center gap-3 no-underline"
            >
              Retour à ma vue d'ensemble 🚀
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-14 max-w-7xl w-full mx-auto pb-24">
      {/* Navigation */}
      <div>
        <button 
          onClick={() => router.back()} 
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-orange-600 font-bold mb-4 bg-transparent border-0 cursor-pointer p-0 active:scale-95 transition-all"
        >
          <ArrowLeft size={16} /> Retour à la vue précédente
        </button>
        <div className="border-b border-gray-200/60 pb-8 flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="badge badge-gold px-4 py-1.5 text-xs font-black tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm">
                <Sparkles size={14} /> Plan Pro & VIP
              </span>
              <span className="badge bg-green-500/10 text-green-700 border border-green-500/20 px-3 py-1.5 text-xs font-extrabold inline-flex items-center gap-1">
                <Globe size={13} /> Architecture Agrégateur Prête
              </span>
            </div>
            <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-5xl font-black text-[#1A1730] tracking-tight">
              Passez à Vendam Premium
            </h1>
            <p className="text-gray-500 text-lg md:text-xl mt-3 max-w-3xl">
              Multipliez vos ventes en ligne avec le pack d'outils exclusifs réservés à nos marchands professionnels performants
            </p>
          </div>
        </div>
      </div>

      {/* Benefits grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-600 font-bold text-2xl mb-4">
            🚀
          </div>
          <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-lg font-bold text-[#1A1730] mb-1.5">
            Produits & Stock Illimités
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed">
            Mettez en vente un nombre illimité d'articles sans aucune restriction d'affichage ou de catalogue.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 font-bold text-2xl mb-4">
            ⭐
          </div>
          <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-lg font-bold text-[#1A1730] mb-1.5">
            Badge de Confiance Doré
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed">
            Votre boutique affiche le sceau officiel <strong>✓ Certifié Premium</strong>, doublant le taux de confiance et de conversion de vos clients.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-600 font-bold text-2xl mb-4">
            🤖
          </div>
          <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-lg font-bold text-[#1A1730] mb-1.5">
            IA Marketing VIP (Inclus)
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed">
            Générez des affiches publicitaires professionnelles et des visuels réseaux sociaux d'un seul clic sans frais additionnels.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-600 font-bold text-2xl mb-4">
            💸
          </div>
          <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-lg font-bold text-[#1A1730] mb-1.5">
            Commission Réduite à 10%
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed">
            Conservez 90% du montant de chaque vente au lieu de 85% avec le plan Standard, rentabilisant instantanément votre abonnement !
          </p>
        </div>
      </div>

      {/* Checkout Section */}
      <div className="card p-8 rounded-3xl border border-gray-200 shadow-lg bg-[#1A1730] text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full opacity-10 pointer-events-none" style={{ background: "radial-gradient(circle, #F5A623, transparent)", transform: "translate(20%, -20%)" }} />
        
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-400 block">Souscription 100% sécurisée</span>
            <h2 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl font-bold text-white leading-tight">
              Activez votre statut pour 15 000 FCFA <span className="text-sm font-normal text-white/60">/ mois</span>
            </h2>
            <p className="text-white/70 text-sm leading-relaxed">
              Le montant sera débité en toute sécurité par notre partenaire de paiement. Sans engagement, résiliable à tout moment.
            </p>
            <div className="pt-2 flex items-center gap-4 text-xs text-white/50">
              <span className="flex items-center gap-1.5"><Lock size={14} className="text-green-400" /> Chiffrement SSL 256-bit</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-amber-400" /> Garantie satisfait</span>
            </div>
          </div>

          <form onSubmit={handlePay} className="bg-white text-gray-900 p-6 rounded-2xl shadow-2xl space-y-5">
            <h3 className="font-bold text-lg text-[#1A1730] border-b border-gray-100 pb-3">
              Choisissez votre mode de paiement :
            </h3>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {[
                { id: "orange", label: "Orange Money", color: "border-orange-500 bg-orange-50/60 text-orange-900", icon: "🟠" },
                { id: "moov", label: "Moov Africa", color: "border-blue-600 bg-blue-50/60 text-blue-900", icon: "🔵" },
                { id: "coris", label: "Coris Money", color: "border-red-600 bg-red-50/60 text-red-900", icon: "🔴" },
                { id: "card", label: "Carte Bancaire", color: "border-purple-600 bg-purple-50/60 text-purple-900", icon: "💳" },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setOperator(op.id as any)}
                  className={`p-3 rounded-xl border-2 font-bold text-xs flex items-center gap-2 text-left cursor-pointer transition-all active:scale-95 ${
                    operator === op.id ? `${op.color} shadow-sm ring-2 ring-orange-500/20` : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  }`}
                >
                  <span className="text-lg">{op.icon}</span>
                  <span className="truncate">{op.label}</span>
                </button>
              ))}
            </div>

            {operator !== "card" ? (
              <div>
                <label className="label text-xs text-gray-600 flex items-center gap-1.5 mb-1">
                  <Smartphone size={14} /> Numéro de téléphone {operator === "orange" ? "Orange" : operator === "moov" ? "Moov" : "Coris"}
                </label>
                <input
                  type="tel"
                  placeholder="Ex : 70 00 00 00 ou 60 00 00 00"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input py-3 bg-gray-50 border-gray-200 text-sm font-semibold w-full"
                />
                <span className="text-[11px] text-gray-400 block mt-1">Vous recevrez un SMS pour valider le paiement sur votre téléphone.</span>
              </div>
            ) : (
              <div className="space-y-3">
                <input type="text" placeholder="Numéro de carte (16 chiffres)" className="input py-2.5 bg-gray-50 text-sm font-mono w-full" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="text" placeholder="MM/AA" className="input py-2.5 bg-gray-50 text-sm font-mono w-full" />
                  <input type="text" placeholder="CVC" className="input py-2.5 bg-gray-50 text-sm font-mono w-full" />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn btn-primary py-4 text-base font-bold rounded-xl shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 active:scale-95 transition-transform cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  <span>Connexion en cours...</span>
                </>
              ) : (
                <>
                  <Zap size={20} className="fill-white" />
                  <span>Payer 15 000 FCFA & Activer</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
