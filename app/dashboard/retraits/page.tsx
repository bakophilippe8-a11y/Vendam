"use client";

import { useState, useEffect } from "react";
import { 
  Wallet, ArrowDownRight, Clock, AlertCircle, 
  CheckCircle2, Zap, ArrowRight, Loader2, Globe, ShieldCheck, Gift
} from "lucide-react";
import { formatPrix, SEUILS_RETRAIT } from "@/lib/constants";
import { paymentGateway, PaymentOperator } from "@/lib/payment/aggregator";
import { createClient } from "@/lib/supabase/client";

export default function RetraitsPage() {
  const [soldeVentes, setSoldeVentes] = useState(0); 
  const [soldeParrainage, setSoldeParrainage] = useState(0); 
  
  const [typeSolde, setTypeSolde] = useState<"ventes" | "parrainage">("ventes");
  const [montant, setMontant] = useState("");
  const [operator, setOperator] = useState<PaymentOperator>("orange");
  const [phone, setPhone] = useState("");
  const [express, setExpress] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [lastTx, setLastTx] = useState("");
  
  const seuilActuel = typeSolde === "ventes" ? SEUILS_RETRAIT.VENTES_MIN : SEUILS_RETRAIT.PARRAINAGE_MIN;
  const soldeActuel = typeSolde === "ventes" ? soldeVentes : soldeParrainage;

  useEffect(() => {
    async function loadBalances() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Solde Parrainage
      const { data: userData } = await supabase.from("utilisateurs").select("solde_parrainage").eq("id", user.id).single();
      if (userData) {
        setSoldeParrainage(userData.solde_parrainage || 0);
      }

      // 2. Solde Ventes
      const { data: commercantData } = await supabase.from("commercants").select("id").eq("utilisateur_id", user.id).single();
      if (!commercantData) return;

      const { data: boutiqueData } = await supabase.from("boutiques").select("id").eq("commercant_id", commercantData.id).single();
      if (!boutiqueData) return;

      const { data: items } = await supabase
        .from("commande_items")
        .select("montant_commercant, commandes!inner(statut)")
        .eq("boutique_id", boutiqueData.id);

      let totalGagne = 0;
      if (items) {
        items.forEach((it: any) => {
          const cmd = Array.isArray(it.commandes) ? it.commandes[0] : it.commandes;
          if (cmd && (cmd.statut === "livree" || cmd.statut === "confirmee")) {
            totalGagne += Number(it.montant_commercant || 0);
          }
        });
      }

      const { data: retraits } = await supabase
        .from("retraits")
        .select("montant")
        .eq("commercant_id", commercantData.id)
        .eq("type_solde", "ventes"); // Ne déduire que les retraits de type ventes pour ce calcul (ou tous si non différencié)

      let totalRetire = 0;
      if (retraits) {
        retraits.forEach((r: any) => {
          totalRetire += Number(r.montant || 0);
        });
      }

      setSoldeVentes(Math.max(0, totalGagne - totalRetire));
    }
    loadBalances();
  }, []);
  
  const handleRetrait = async (e: React.FormEvent) => {
    e.preventDefault();
    const montantDemande = Number(montant);
    if (montantDemande < seuilActuel || montantDemande > soldeActuel) return;
    
    setLoading(true);

    // TODO: Insérer dans la base de données la demande de retrait (table retraits ou transactions_parrainage)
    // avec le type_solde, le statut (en_attente si > 100k, valide sinon)
    
    if (montantDemande < 100000) {
      // Retrait automatique
      const res = await paymentGateway.processPayout({
        amount: net,
        recipientPhone: phone || "07 00 00 00",
        operator: operator,
        reference: `PAYOUT-${Date.now()}`,
        description: `Retrait ${typeSolde} Vendam`,
      });

      if (res.success) {
        setSuccess(true);
        setLastTx(res.payoutId);
        
        if (typeSolde === "ventes") setSoldeVentes(s => s - montantDemande);
        else setSoldeParrainage(s => s - montantDemande);
        
        setMontant("");
        setTimeout(() => setSuccess(false), 5000);
      }
    } else {
      // Retrait manuel (Alerte Rouge)
      setSuccess(true);
      if (typeSolde === "ventes") setSoldeVentes(s => s - montantDemande);
      else setSoldeParrainage(s => s - montantDemande);
      setMontant("");
      setTimeout(() => setSuccess(false), 5000);
    }
    setLoading(false);
  };
  
  const montantNum = Number(montant);
  // Frais d'administration de 5% uniquement sur la tranche > 100 000 FCFA
  const fraisAdmin = montantNum > SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE 
    ? (montantNum - SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE) * 0.05 
    : 0;
  
  // Frais express optionnels
  const fraisExpress = express ? montantNum * 0.03 : 0;
  
  const totalFrais = fraisAdmin + fraisExpress;
  const net = montantNum - totalFrais;

  return (
    <div className="space-y-12 max-w-7xl w-full mx-auto pb-16">
      <div className="border-b border-gray-200/60 pb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge bg-blue-500/10 text-blue-700 border border-blue-500/20 px-3 py-1 text-xs font-extrabold mb-2 inline-flex items-center gap-1">
            <Globe size={13} /> Décaissement Automatique
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1A1730] tracking-tight" style={{ fontFamily: "var(--font-syne)" }}>
            Mes Retraits
          </h1>
          <p className="text-gray-500 text-base md:text-lg mt-2">
            Récupérez l'argent de vos ventes ou vos gains de parrainage
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Solde Card */}
        <div className="md:col-span-1 space-y-4">
          <div 
            onClick={() => setTypeSolde("ventes")}
            className={`rounded-3xl p-6 relative overflow-hidden shadow-sm flex flex-col cursor-pointer transition-all border-2 ${
              typeSolde === "ventes" 
                ? "bg-[#1A1730] text-white border-[#1A1730]" 
                : "bg-white text-gray-900 border-transparent hover:border-gray-200"
            }`}
          >
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Wallet size={80} />
            </div>
            <div className="relative z-10">
              <p className={`font-semibold text-xs uppercase tracking-wider mb-1 ${typeSolde === 'ventes' ? 'text-white/60' : 'text-gray-500'}`}>Solde Ventes</p>
              <h2 className="text-3xl font-black mb-4" style={{ fontFamily: "var(--font-syne)" }}>
                {formatPrix(soldeVentes)}
              </h2>
              <div className={`rounded-xl p-3 text-xs font-bold flex items-center gap-2 ${typeSolde === 'ventes' ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-600'}`}>
                <CheckCircle2 size={16} className={soldeVentes >= SEUILS_RETRAIT.VENTES_MIN ? "text-green-400" : "text-gray-400"} />
                Min: {formatPrix(SEUILS_RETRAIT.VENTES_MIN)}
              </div>
            </div>
          </div>

          <div 
            onClick={() => setTypeSolde("parrainage")}
            className={`rounded-3xl p-6 relative overflow-hidden shadow-sm flex flex-col cursor-pointer transition-all border-2 ${
              typeSolde === "parrainage" 
                ? "bg-gradient-to-br from-[#1A1730] to-[#2D2852] text-white border-transparent" 
                : "bg-white text-gray-900 border-transparent hover:border-gray-200"
            }`}
          >
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Gift size={80} />
            </div>
            <div className="relative z-10">
              <p className={`font-semibold text-xs uppercase tracking-wider mb-1 ${typeSolde === 'parrainage' ? 'text-white/60' : 'text-gray-500'}`}>Solde Parrainage</p>
              <h2 className="text-3xl font-black mb-4" style={{ fontFamily: "var(--font-syne)" }}>
                {formatPrix(soldeParrainage)}
              </h2>
              <div className={`rounded-xl p-3 text-xs font-bold flex items-center gap-2 ${typeSolde === 'parrainage' ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-600'}`}>
                <CheckCircle2 size={16} className={soldeParrainage >= SEUILS_RETRAIT.PARRAINAGE_MIN ? "text-green-400" : "text-gray-400"} />
                Min: {formatPrix(SEUILS_RETRAIT.PARRAINAGE_MIN)}
              </div>
            </div>
          </div>
        </div>

        {/* Formulaire de demande */}
        <div className="md:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-fit">
          <h3 className="text-lg font-bold text-gray-900 mb-4" style={{ fontFamily: "var(--font-syne)" }}>
            Demander un retrait ({typeSolde === "ventes" ? "Ventes" : "Affiliation"})
          </h3>
          
          <form onSubmit={handleRetrait} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Montant à retirer (FCFA)
              </label>
              <input
                type="number"
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
                min={seuilActuel}
                max={soldeActuel}
                placeholder={`Ex: ${seuilActuel}`}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                required
              />
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                <AlertCircle size={12} /> Minimum : {formatPrix(seuilActuel)}
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex items-start gap-3 p-4 border rounded-xl cursor-pointer hover:bg-gray-50 transition-colors border-gray-200">
                <input
                  type="radio"
                  name="type_retrait"
                  checked={!express}
                  onChange={() => setExpress(false)}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-gray-900 flex items-center gap-2">
                    Retrait Standard
                  </div>
                  <p className="text-sm text-gray-500">Délai : 24h à 48h (Gratuit sous 100k)</p>
                </div>
              </label>

              <label className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${express ? 'border-orange-500 bg-orange-50/50' : 'border-gray-200 hover:bg-gray-50'}`}>
                <input
                  type="radio"
                  name="type_retrait"
                  checked={express}
                  onChange={() => setExpress(true)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900 flex items-center gap-2">
                    Retrait Express <Zap size={14} className="text-orange-500 fill-orange-500" />
                  </div>
                  <p className="text-sm text-gray-500">Délai : Moins de 2h (Frais urgence de 3%)</p>
                </div>
              </label>
            </div>

            {montantNum >= seuilActuel && (
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Montant brut demandé</span>
                  <span className="font-medium">{formatPrix(montantNum)}</span>
                </div>
                {express && (
                  <div className="flex justify-between text-sm mb-2 text-orange-600">
                    <span>Frais d'urgence (3%)</span>
                    <span>- {formatPrix(fraisExpress)}</span>
                  </div>
                )}
                {fraisAdmin > 0 && (
                  <div className="flex justify-between text-sm mb-2 text-red-600 font-medium">
                    <span>Frais d'admin (5% sur la tranche &gt; 100k)</span>
                    <span>- {formatPrix(fraisAdmin)}</span>
                  </div>
                )}
                
                {montantNum >= SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE && (
                  <div className="mt-3 mb-2 p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-700 flex items-start gap-2">
                    <ShieldCheck size={16} className="flex-shrink-0 mt-0.5" />
                    <span>Les retraits de 100 000 FCFA et plus nécessitent une validation manuelle de la Direction par mesure de sécurité. Le paiement n'est pas automatique.</span>
                  </div>
                )}

                <div className="border-t border-gray-200 pt-3 mt-3 flex justify-between font-black text-lg">
                  <span>Net à recevoir</span>
                  <span className="text-green-600">{formatPrix(net)}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || montantNum < seuilActuel || montantNum > soldeActuel}
              className={`w-full btn flex items-center justify-center gap-2 ${
                montantNum >= SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE 
                  ? "bg-blue-600 hover:bg-blue-700 text-white" 
                  : "btn-primary"
              }`}
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : 
                montantNum >= SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE ? "Soumettre à validation" : "Déclencher le virement auto"
              }
            </button>
            
            {success && (
              <p className="text-sm text-green-600 text-center font-medium bg-green-50 p-3 rounded-lg flex items-center justify-center gap-2">
                <CheckCircle2 size={16} /> 
                {montantNum >= SEUILS_RETRAIT.RETRAIT_MANUEL_ALERTE 
                  ? "Demande envoyée pour validation manuelle !" 
                  : "Virement déclenché avec succès !"}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
