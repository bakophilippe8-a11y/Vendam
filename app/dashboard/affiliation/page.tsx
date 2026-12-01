"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { formatPrix } from "@/lib/constants";
import { 
  Gift, Copy, CheckCircle2, Clock, Users, ArrowRight, Loader2, AlertTriangle
} from "lucide-react";

export default function AffiliationDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [siteUrl, setSiteUrl] = useState("");

  const [parrainageInfo, setParrainageInfo] = useState({
    nom_complet: "",
    code_parrainage: "",
    solde_parrainage: 0,
    bonus_attente: 0,
    nombre_filleuls: 0,
    transactions: [] as any[]
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    // Récupérer le nom, solde et code
    const { data: userData } = await supabase
      .from("utilisateurs")
      .select("nom_complet, code_parrainage, solde_parrainage")
      .eq("id", user.id)
      .single();

    // Récupérer les transactions
    const { data: transactionsData } = await supabase
      .from("transactions_parrainage")
      .select("*")
      .eq("utilisateur_id", user.id)
      .order("created_at", { ascending: false });

    const txs = transactionsData || [];
    
    // Calculer les bonus en attente
    const bonusAttente = txs
      .filter((tx: any) => tx.statut === "en_attente")
      .reduce((acc: number, curr: any) => acc + curr.montant, 0);

    // Compter les filleuls (ceux qui ont généré une transaction de type 'inscription_parrain')
    const filleuls = txs.filter((tx: any) => tx.type === "inscription_parrain").length;

    setParrainageInfo({
      nom_complet: userData?.nom_complet || "",
      code_parrainage: userData?.code_parrainage || "",
      solde_parrainage: userData?.solde_parrainage || 0,
      bonus_attente: bonusAttente,
      nombre_filleuls: filleuls,
      transactions: txs
    });

    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadData();
    setSiteUrl(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin);
  }, [loadData]);

  const handleCopyLink = () => {
    const origin = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const link = `${origin}/register?ref=${parrainageInfo.code_parrainage}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "inscription_parrain": return "Inscription filleul";
      case "bienvenue_filleul": return "Bonus de bienvenue";
      case "premiere_commande": return "1ère commande filleul";
      case "commande_suivante": return "Commande filleul";
      case "retrait": return "Retrait";
      default: return type;
    }
  };

  const requestWithdrawal = async () => {
    // La logique de retrait sera connectée à la table retraits
    // avec type_solde = 'parrainage'
    setNotification("⚠️ La fonctionnalité de retrait direct sera bientôt connectée au module financier.");
    setTimeout(() => setNotification(null), 3000);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 size={32} className="animate-spin text-orange-600" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-black text-gray-900" style={{ fontFamily: "var(--font-syne)" }}>
          Parrainage & Affiliation
        </h1>
        <p className="text-gray-500 mt-2 font-medium">Invitez d'autres vendeurs ou clients et gagnez des commissions sur leurs achats et ventes.</p>
      </div>

      {notification && (
        <div className="mb-6 p-4 bg-orange-50 text-orange-800 border border-orange-200 rounded-xl flex items-center gap-3">
          <AlertTriangle size={18} className="text-orange-600" />
          <span className="font-semibold text-sm">{notification}</span>
        </div>
      )}

      {/* Cartes de résumé */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Solde Disponible */}
        <div className="bg-gradient-to-br from-[#1A1730] to-[#2D2852] p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
          <div className="absolute -right-4 -top-4 text-white/5 text-8xl">💰</div>
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase text-white/60 tracking-wider mb-2 block">Solde Parrainage</span>
            <p className="text-4xl font-black mb-1" style={{ fontFamily: "var(--font-syne)" }}>{formatPrix(parrainageInfo.solde_parrainage)}</p>
            <p className="text-xs text-white/50 mb-6">Seuil de retrait : 1 500 FCFA</p>
            
            <button 
              onClick={requestWithdrawal}
              disabled={parrainageInfo.solde_parrainage < 1500}
              className={`w-full py-3.5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 ${
                parrainageInfo.solde_parrainage >= 1500 
                  ? "bg-white text-[#1A1730] hover:bg-gray-100 cursor-pointer" 
                  : "bg-white/10 text-white/40 cursor-not-allowed"
              }`}
            >
              {parrainageInfo.solde_parrainage >= 1500 ? "Demander un retrait" : "Solde insuffisant"}
              {parrainageInfo.solde_parrainage >= 1500 && <ArrowRight size={16} />}
            </button>
          </div>
        </div>

        {/* Bonus en attente */}
        <div className="bg-white border border-gray-200 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center mb-4">
              <Clock size={20} className="text-orange-600" />
            </div>
            <span className="text-xs font-bold uppercase text-gray-500 tracking-wider mb-2 block">Bonus en attente</span>
            <p className="text-3xl font-black text-gray-900" style={{ fontFamily: "var(--font-syne)" }}>{formatPrix(parrainageInfo.bonus_attente)}</p>
            <p className="text-[11px] text-gray-500 mt-2 font-medium">Ces fonds proviennent des commandes récentes de vos filleuls. Ils seront débloqués 3 jours après le paiement pour éviter les fraudes.</p>
          </div>
        </div>

        {/* Statistiques */}
        <div className="bg-white border border-gray-200 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center mb-4">
              <Users size={20} className="text-blue-600" />
            </div>
            <span className="text-xs font-bold uppercase text-gray-500 tracking-wider mb-2 block">Filleuls Inscrits</span>
            <p className="text-3xl font-black text-gray-900" style={{ fontFamily: "var(--font-syne)" }}>{parrainageInfo.nombre_filleuls}</p>
            <p className="text-[11px] text-gray-500 mt-2 font-medium">Nombre de personnes s'étant inscrites avec votre lien d'invitation.</p>
          </div>
        </div>
      </div>

      {/* Section Lien de partage */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-200 mb-8">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Gift size={20} className="text-orange-600" /> Votre lien de parrainage unique
        </h3>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-sm text-gray-700 font-semibold">Parrain :</span>
          <span className="text-sm font-bold text-[#1A1730] bg-orange-50 text-orange-800 border border-orange-200 px-3 py-0.5 rounded-full">
            👤 {parrainageInfo.nom_complet || "Commerçant"}
          </span>
          <span className="text-xs text-gray-400">|</span>
          <span className="text-sm text-gray-500">
            Code parrainage : <strong className="text-[#1A1730] font-mono bg-gray-100 px-2 py-0.5 rounded">{parrainageInfo.code_parrainage}</strong>
          </span>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Partagez ce lien personnalisé. Vous gagnerez <strong className="text-orange-600">200 FCFA</strong> dès l'inscription de votre filleul, puis <strong className="text-orange-600">200 FCFA</strong> sur sa première commande, et <strong className="text-orange-600">100 FCFA</strong> sur toutes les suivantes !
        </p>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 flex items-center overflow-hidden">
            <code className="text-sm font-bold text-gray-700 truncate w-full">
              {siteUrl}/register?ref={parrainageInfo.code_parrainage}
            </code>
          </div>
          <button 
            onClick={handleCopyLink}
            className={`px-6 py-3 rounded-xl font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
              copied ? "bg-green-100 text-green-700 border border-green-200" : "bg-orange-600 text-white hover:bg-orange-700"
            }`}
          >
            {copied ? <CheckCircle2 size={18} /> : <Copy size={18} />}
            {copied ? "Copié !" : "Copier le lien"}
          </button>
        </div>
      </div>

      {/* Historique des transactions */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/50">
          <h3 className="font-bold text-gray-900">Historique des gains</h3>
        </div>
        
        <div className="p-6">
          {parrainageInfo.transactions.length === 0 ? (
            <div className="text-center py-10">
              <Gift size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">Vous n'avez pas encore généré de gains.</p>
              <p className="text-sm text-gray-400">Partagez votre lien pour commencer !</p>
            </div>
          ) : (
            <div className="space-y-4">
              {parrainageInfo.transactions.map((tx, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      tx.statut === 'en_attente' ? 'bg-orange-50 text-orange-600' :
                      tx.statut === 'annulee' ? 'bg-red-50 text-red-600' :
                      tx.type === 'retrait' ? 'bg-gray-100 text-gray-600' :
                      'bg-green-50 text-green-600'
                    }`}>
                      {tx.type === 'retrait' ? '💸' : '💰'}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-gray-900">{getTypeLabel(tx.type)}</p>
                      <p className="text-xs text-gray-400 font-medium">
                        {new Date(tx.created_at).toLocaleDateString("fr-BF", { day: 'numeric', month: 'short', year: 'numeric' })}
                        {tx.statut === 'en_attente' && tx.date_deblocage && ` • Déblocage le ${new Date(tx.date_deblocage).toLocaleDateString("fr-BF")}`}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className={`font-black ${
                      tx.type === 'retrait' || tx.statut === 'annulee' ? 'text-gray-900' : 'text-green-600'
                    }`}>
                      {tx.type === 'retrait' ? '-' : '+'}{formatPrix(tx.montant)}
                    </p>
                    {tx.statut === 'en_attente' && (
                      <span className="text-[10px] font-bold uppercase text-orange-500 bg-orange-100 px-2 py-0.5 rounded-full mt-1 inline-block">
                        En attente
                      </span>
                    )}
                    {tx.statut === 'annulee' && (
                      <span className="text-[10px] font-bold uppercase text-red-500 bg-red-100 px-2 py-0.5 rounded-full mt-1 inline-block">
                        Annulée
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
