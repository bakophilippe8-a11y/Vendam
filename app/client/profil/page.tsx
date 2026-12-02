"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { 
  User, Package, ShieldCheck, Clock, CheckCircle2, AlertCircle, LogOut, Search, Loader2, Truck, RefreshCw, XCircle
} from "lucide-react";
import { formatPrix } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type CommandeItem = {
  quantite: number;
  prix_unitaire: number;
  produits: {
    titre: string;
    photos: string[];
  };
  boutiques?: {
    nom: string;
  };
};

type Commande = {
  id: string;
  statut: "en_attente" | "confirmee" | "en_preparation" | "expediee" | "livree" | "annulee" | "litige";
  montant_total: number;
  adresse_livraison: string;
  created_at: string;
  commande_items: CommandeItem[];
};

export default function ProfilClientPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("commandes");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const [clientInfo, setClientInfo] = useState({
    nom: "Client",
    email: "",
    telephone: "",
    adresse: "",
    code_parrainage: "",
    solde_parrainage: 0
  });

  const [bonusEnAttente, setBonusEnAttente] = useState(0);

  const [commandes, setCommandes] = useState<Commande[]>([]);

  const loadClientData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      router.push("/login");
      return;
    }

    // Récupérer le profil réel
    const { data: userProfile } = await supabase
      .from("utilisateurs")
      .select("nom_complet, telephone, adresse, code_parrainage, solde_parrainage")
      .eq("id", user.id)
      .single();

    setClientInfo({
      nom: userProfile?.nom_complet || user.user_metadata?.full_name || "Client",
      email: user.email || "",
      telephone: userProfile?.telephone || user.user_metadata?.telephone || "",
      adresse: userProfile?.adresse || "",
      code_parrainage: userProfile?.code_parrainage || "",
      solde_parrainage: userProfile?.solde_parrainage || 0
    });

    // Récupérer les bonus en attente
    const { data: pendingBonus } = await supabase
      .from("transactions_parrainage")
      .select("montant")
      .eq("utilisateur_id", user.id)
      .eq("statut", "en_attente");
      
    if (pendingBonus) {
      setBonusEnAttente(pendingBonus.reduce((acc, curr) => acc + curr.montant, 0));
    }

    // Récupérer les commandes réelles de l'utilisateur
    const { data: cmds, error: cmdErr } = await supabase
      .from("commandes")
      .select(`
        id, statut, montant_total, adresse_livraison, created_at,
        commande_items (
          quantite, prix_unitaire,
          produits (titre, photos),
          boutiques (nom)
        )
      `)
      .eq("client_id", user.id)
      .order("created_at", { ascending: false });

    if (!cmdErr && cmds) {
      setCommandes(cmds as unknown as Commande[]);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadClientData();
  }, [loadClientData]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
  };

  const updateStatutCommande = async (commandeId: string, nouveauStatut: "livree" | "litige") => {
    setUpdatingId(commandeId);
    const endpoint = nouveauStatut === "livree" ? "confirm" : "dispute";
    const response = await fetch(`/api/orders/${commandeId}/${endpoint}`, { method: "POST" });
    const data = await response.json();
    const ok = response.ok && data.success;

    if (ok) {
      setCommandes((prev) =>
        prev.map((c) => (c.id === commandeId ? { ...c, statut: nouveauStatut } : c))
      );
      if (nouveauStatut === "livree") {
        setNotification("✓ Bonne réception confirmée ! Les fonds du compte séquestre sont à présent libérés pour le vendeur.");
      } else {
        setNotification("⚠️ Votre contestation a été enregistrée et transmise au module Litiges & Modération de Vendam. Les fonds restent gelés en sécurité.");
      }
      setTimeout(() => setNotification(null), 8000);
    } else {
      setNotification(`⚠️ ${data.error ?? "Action impossible"}`);
      setTimeout(() => setNotification(null), 8000);
    }
    setUpdatingId(null);
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("utilisateurs").upsert({
      id: user.id,
      email: clientInfo.email,
      nom_complet: clientInfo.nom,
      telephone: clientInfo.telephone,
      adresse: clientInfo.adresse,
    });

    setNotification("✓ Vos informations personnelles ont été mises à jour.");
    setTimeout(() => setNotification(null), 4000);
  };

  const getStepProgress = (statut: string) => {
    switch (statut) {
      case "en_attente": return 1;
      case "confirmee": return 2;
      case "en_preparation": return 3;
      case "expediee": return 4;
      case "livree": return 5;
      default: return 0;
    }
  };

  const getPaiementBadge = (statut: string) => {
    switch (statut) {
      case "en_attente":
      case "confirmee":
      case "en_preparation":
      case "expediee":
        return (
          <span className="badge badge-orange bg-orange-50 text-orange-700 border border-orange-200 flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold shadow-sm">
            <ShieldCheck size={14} className="text-orange-600" /> Séquestre Vendam : Fonds protégés et gelés
          </span>
        );
      case "livree":
        return (
          <span className="badge badge-green bg-green-50 text-green-700 border border-green-200 flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold shadow-sm">
            <CheckCircle2 size={14} className="text-green-600" /> Paiement libéré au vendeur (Achat vérifié)
          </span>
        );
      case "litige":
        return (
          <span className="badge badge-red bg-red-50 text-red-700 border border-red-200 flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold animate-pulse">
            <AlertCircle size={14} /> En litige : Fonds bloqués en attente de modération
          </span>
        );
      case "annulee":
        return (
          <span className="badge bg-gray-100 text-gray-500 flex items-center gap-1 text-xs font-bold">
            <XCircle size={14} /> Commande annulée
          </span>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-24 pb-16">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={36} className="animate-spin text-orange-600" />
          <p className="text-gray-500 text-sm font-semibold" style={{ fontFamily: "var(--font-syne)" }}>
            Chargement de votre espace sécurisé Vendam...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-20">
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        
        {notification && (
          <div className="mb-6 p-4 bg-[#1A1730] text-white rounded-2xl shadow-lg border border-orange-500/30 flex items-center justify-between animate-fadeIn">
            <span className="font-semibold text-sm">{notification}</span>
            <button onClick={() => setNotification(null)} className="text-white/60 hover:text-white text-sm font-bold ml-4">✕</button>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-10">
          
          {/* Sidebar Profil */}
          <div className="w-full md:w-1/3 space-y-6">
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4 border border-orange-200 shadow-inner" style={{ fontFamily: "var(--font-syne)" }}>
                {clientInfo.nom.charAt(0).toUpperCase()}
              </div>
              <h2 className="text-xl font-bold text-center text-gray-900 mb-1" style={{ fontFamily: "var(--font-syne)" }}>{clientInfo.nom}</h2>
              <p className="text-center text-xs text-gray-400 font-semibold mb-6">{clientInfo.email}</p>
              
              <div className="space-y-3 border-t border-gray-100 pt-6">
                <button 
                  onClick={() => setActiveTab("commandes")}
                  className={`flex items-center justify-between w-full px-4 py-3.5 rounded-2xl font-bold transition-all cursor-pointer ${
                    activeTab === "commandes"
                      ? "bg-[#1A1730] text-white shadow-md"
                      : "text-gray-600 hover:bg-gray-50 border border-gray-100"
                  }`}
                >
                  <span className="flex items-center gap-3"><Package size={18} /> Mes commandes</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-500 font-black">{commandes.length}</span>
                </button>
                <button 
                  onClick={() => setActiveTab("parrainage")}
                  className={`flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl font-bold transition-all cursor-pointer ${
                    activeTab === "parrainage"
                      ? "bg-[#1A1730] text-white shadow-md"
                      : "text-gray-600 hover:bg-gray-50 border border-gray-100"
                  }`}
                >
                  <span className="text-lg">🎁</span> Parrainage & Gains
                </button>
                <button 
                  onClick={() => setActiveTab("infos")}
                  className={`flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl font-bold transition-all cursor-pointer ${
                    activeTab === "infos"
                      ? "bg-[#1A1730] text-white shadow-md"
                      : "text-gray-600 hover:bg-gray-50 border border-gray-100"
                  }`}
                >
                  <User size={18} /> Mon profil & Adresses
                </button>

                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl font-bold text-red-500 hover:bg-red-50 transition-all mt-6 border border-red-100 cursor-pointer"
                >
                  <LogOut size={18} /> Déconnexion
                </button>
              </div>
            </div>
            
            <Link href="/catalogue" className="bg-[#1A1730] rounded-3xl p-8 text-white flex flex-col items-center justify-center text-center no-underline hover:bg-[#252243] transition-all shadow-xl border border-white/10 group">
              <Search size={36} className="mb-4 text-orange-500 group-hover:scale-110 transition-transform" />
              <h3 className="font-extrabold text-lg mb-2" style={{ fontFamily: "var(--font-syne)" }}>Explorer le Catalogue</h3>
              <p className="text-xs text-white/60 leading-relaxed">Découvrez des milliers de produits vérifiés au Burkina Faso avec livraison et paiement en sécurité.</p>
            </Link>
          </div>

          {/* Main Content */}
          <div className="w-full md:w-2/3">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden min-h-[550px]">
              
              {activeTab === "commandes" && (
                <div>
                  <div className="p-8 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-extrabold text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>Historique de mes commandes</h3>
                      <p className="text-xs text-gray-500 mt-1">Gérez vos colis, confirmez les réceptions pour libérer les fonds ou contestez en cas de non-conformité.</p>
                    </div>
                  </div>
                  
                  {commandes.length === 0 ? (
                    <div className="p-16 text-center space-y-5">
                      <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner border border-orange-100">
                        <Package size={36} />
                      </div>
                      <h4 className="text-xl font-bold text-gray-900" style={{ fontFamily: "var(--font-syne)" }}>Aucune commande pour le moment</h4>
                      <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                        Vous n&apos;avez pas encore effectué d&apos;achat sur la marketplace Vendam. Votre historique s&apos;affichera ici en temps réel dès votre première commande.
                      </p>
                      <Link href="/catalogue" className="btn btn-primary px-8 py-3.5 rounded-2xl text-sm font-bold shadow-md inline-flex items-center gap-2 mt-2">
                        🛍️ Naviguer sur les boutiques
                      </Link>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {commandes.map(cmd => {
                        const step = getStepProgress(cmd.statut);
                        return (
                          <div key={cmd.id} className="p-8 hover:bg-gray-50/40 transition-colors">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                              <div>
                                <div className="flex items-center gap-2 mb-1.5">
                                  <span className="font-mono font-bold text-sm bg-gray-100 text-gray-800 px-3 py-1 rounded-lg border border-gray-200">
                                    #{cmd.id.slice(0, 8)}
                                  </span>
                                  <span className="text-xs text-gray-400 font-semibold">
                                    • {new Date(cmd.created_at).toLocaleDateString("fr-BF", { day: "2-digit", month: "long", year: "numeric" })}
                                  </span>
                                </div>
                                <p className="text-xs font-bold text-gray-500">
                                  Boutique : <span className="text-orange-600 font-extrabold">{cmd.commande_items[0]?.boutiques?.nom || "Vendeur Vendam"}</span>
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-xs font-semibold uppercase text-gray-400 block mb-0.5">Montant réglé</span>
                                <p className="font-extrabold text-xl text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>{formatPrix(cmd.montant_total)}</p>
                              </div>
                            </div>
                            
                            {/* Timeline de progression 5 étapes */}
                            {step > 0 && (
                              <div className="my-6 bg-gray-50 p-5 rounded-2xl border border-gray-100">
                                <div className="flex items-center justify-between text-xs font-bold mb-3 text-gray-500">
                                  <span className={step >= 1 ? "text-orange-600 font-extrabold" : ""}>1. Reçue</span>
                                  <span className={step >= 2 ? "text-orange-600 font-extrabold" : ""}>2. Confirmée</span>
                                  <span className={step >= 3 ? "text-orange-600 font-extrabold" : ""}>3. Préparation</span>
                                  <span className={step >= 4 ? "text-orange-600 font-extrabold" : ""}>4. Expédiée</span>
                                  <span className={step >= 5 ? "text-green-600 font-black" : ""}>5. Livrée</span>
                                </div>
                                <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden flex">
                                  <div 
                                    className={`h-full transition-all duration-500 ${step === 5 ? "bg-green-500" : "bg-gradient-to-r from-orange-500 to-amber-500"}`} 
                                    style={{ width: `${(step / 5) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            )}

                            {/* Produits */}
                            <div className="bg-gray-50/80 rounded-2xl p-4 mb-6 border border-gray-100/80 space-y-2">
                              {cmd.commande_items.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center text-xs font-bold text-gray-700">
                                  <span className="truncate flex items-center gap-2">
                                    📦 {item.produits.titre}
                                  </span>
                                  <span className="text-gray-500 flex-shrink-0 ml-4">
                                    {formatPrix(item.prix_unitaire)} × {item.quantite}
                                  </span>
                                </div>
                              ))}
                            </div>
                            
                            {/* Section Séquestre & Boutons d'Action Acheteur (Exclusivité) */}
                            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pt-4 border-t border-gray-100">
                              <div>
                                {getPaiementBadge(cmd.statut)}
                              </div>
                              
                              {cmd.statut === "expediee" && (
                                <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
                                  <button 
                                    disabled={updatingId === cmd.id}
                                    onClick={() => updateStatutCommande(cmd.id, "livree")}
                                    className="btn btn-primary btn-sm bg-green-600 hover:bg-green-700 border-green-600 flex-1 lg:flex-none py-2.5 px-4 rounded-xl text-xs font-extrabold shadow-md cursor-pointer"
                                  >
                                    {updatingId === cmd.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={16} />}
                                    J&apos;ai bien reçu ma commande
                                  </button>
                                  
                                  <button 
                                    disabled={updatingId === cmd.id}
                                    onClick={() => updateStatutCommande(cmd.id, "litige")}
                                    className="btn btn-ghost text-red-600 hover:bg-red-50 border border-red-200 text-xs font-bold px-3.5 py-2 rounded-xl flex-1 lg:flex-none cursor-pointer"
                                  >
                                    <AlertCircle size={15} /> Signaler un problème
                                  </button>
                                </div>
                              )}
                            </div>
                            
                            {cmd.statut === "expediee" && (
                              <p className="text-[11px] font-semibold text-gray-500 mt-4 flex items-center gap-1.5 bg-orange-500/5 p-3 rounded-xl border border-orange-500/10">
                                <Clock size={14} className="flex-shrink-0 text-orange-600" />
                                <span>
                                  <strong>Garantie Séquestre :</strong> Sans confirmation ou contestation de votre part, les fonds seront libérés automatiquement au vendeur à l&apos;issue du délai contractuel de <strong>7 jours</strong>.
                                </span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              
              {activeTab === "parrainage" && (
                <div className="p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="text-3xl">🎁</span>
                    <div>
                      <h3 className="text-2xl font-extrabold text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>Parrainage & Gains</h3>
                      <p className="text-xs text-gray-400 mt-1">Invitez vos proches et gagnez de l'argent sur leurs achats !</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    <div className="bg-gradient-to-br from-[#1A1730] to-[#2D2852] p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
                      <div className="absolute -right-4 -top-4 text-white/5 text-8xl">💰</div>
                      <span className="text-xs font-bold uppercase text-white/60 tracking-wider mb-2 block">Solde Parrainage</span>
                      <p className="text-3xl font-black mb-1" style={{ fontFamily: "var(--font-syne)" }}>{formatPrix(clientInfo.solde_parrainage)}</p>
                      {bonusEnAttente > 0 && (
                        <p className="text-xs text-orange-300 font-semibold bg-orange-500/20 inline-block px-2 py-1 rounded-md mt-2">
                          + {formatPrix(bonusEnAttente)} en attente (déblocage sous 3j)
                        </p>
                      )}
                      
                      <button 
                        className={`mt-6 w-full py-3 rounded-xl font-bold text-sm shadow-md transition-all ${
                          clientInfo.solde_parrainage >= 1500 
                            ? "bg-white text-[#1A1730] hover:bg-gray-100 cursor-pointer" 
                            : "bg-white/10 text-white/40 cursor-not-allowed"
                        }`}
                        disabled={clientInfo.solde_parrainage < 1500}
                      >
                        {clientInfo.solde_parrainage >= 1500 ? "Retirer mes fonds" : "Seuil minimum : 1 500 FCFA"}
                      </button>
                    </div>
                    
                    <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm flex flex-col justify-center">
                      <span className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-3 block">Votre lien d'invitation</span>
                      <div className="bg-gray-50 border border-gray-200 p-3 rounded-xl flex items-center justify-between mb-3">
                        <code className="text-xs font-bold text-gray-600 truncate mr-2">
                          https://vendam.bf/register?ref={clientInfo.code_parrainage}
                        </code>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(`https://vendam.bf/register?ref=${clientInfo.code_parrainage}`);
                            setNotification("Lien copié dans le presse-papiers !");
                          }}
                          className="bg-white border border-gray-200 p-2 rounded-lg text-gray-500 hover:text-orange-500 hover:border-orange-200 transition-colors cursor-pointer"
                          title="Copier le lien"
                        >
                          📋
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-500 font-medium">
                        Partagez ce lien à un ami. Vous gagnerez <strong className="text-orange-600">200 FCFA</strong> dès son inscription, puis <strong className="text-orange-600">100 FCFA</strong> à chaque commande qu'il passe !
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {activeTab === "infos" && (
                <div className="p-8">
                  <h3 className="text-2xl font-extrabold text-[#1A1730] mb-2" style={{ fontFamily: "var(--font-syne)" }}>Mes informations personnelles</h3>
                  <p className="text-xs text-gray-400 mb-8">Modifiez votre profil et votre adresse de livraison par défaut.</p>

                  <form onSubmit={handleSaveInfo} className="space-y-6 max-w-lg">
                    <div>
                      <label className="form-label font-bold text-xs uppercase text-gray-500 mb-2 block">Nom complet</label>
                      <input 
                        type="text" 
                        className="form-input rounded-xl border-gray-200 py-3 w-full font-semibold" 
                        value={clientInfo.nom} 
                        onChange={e => setClientInfo(p => ({ ...p, nom: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className="form-label font-bold text-xs uppercase text-gray-500 mb-2 block">Adresse Email</label>
                      <input 
                        type="email" 
                        className="form-input rounded-xl border-gray-200 py-3 w-full bg-gray-100 font-semibold text-gray-500 cursor-not-allowed" 
                        value={clientInfo.email} 
                        readOnly 
                      />
                      <span className="text-[11px] text-gray-400 mt-1 block">L&apos;email est votre identifiant de connexion sécurisé au compte.</span>
                    </div>

                    <div>
                      <label className="form-label font-bold text-xs uppercase text-gray-500 mb-2 block">Téléphone</label>
                      <input 
                        type="tel" 
                        className="form-input rounded-xl border-gray-200 py-3 w-full font-semibold" 
                        placeholder="+226 70 00 00 00"
                        value={clientInfo.telephone}
                        onChange={e => setClientInfo(p => ({ ...p, telephone: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className="form-label font-bold text-xs uppercase text-gray-500 mb-2 block">Adresse de livraison habituelle</label>
                      <textarea 
                        className="form-input rounded-xl border-gray-200 py-3 w-full font-semibold" 
                        placeholder="Ex: Ouagadougou, Secteur 15, à proximité du grand marché..."
                        rows={3}
                        value={clientInfo.adresse}
                        onChange={e => setClientInfo(p => ({ ...p, adresse: e.target.value }))}
                      ></textarea>
                    </div>

                    <button type="submit" className="btn btn-primary px-8 py-4 rounded-xl font-bold shadow-lg cursor-pointer w-full justify-center">
                      ✓ Enregistrer les modifications
                    </button>
                  </form>
                </div>
              )}
              
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
