"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ShoppingBag, Loader2, Check, RefreshCw, Truck,
  CheckCircle2, XCircle, Phone, MapPin, Eye, Clock
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatPrix } from "@/lib/constants";

type CommandeItem = {
  id: string;
  quantite: number;
  prix_unitaire: number;
  montant_commercant: number;
  produits: {
    titre: string;
    photos: string[];
  };
};

type Commande = {
  id: string;
  statut: "en_attente" | "confirmee" | "en_preparation" | "expediee" | "livree" | "annulee" | "litige";
  montant_total: number;
  adresse_livraison: string;
  notes: string | null;
  created_at: string;
  utilisateurs: {
    nom_complet: string | null;
    telephone: string | null;
  };
  commande_items: CommandeItem[];
};

export default function DashboardCommandesPage() {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filterStatut, setFilterStatut] = useState<string>("tous");

  const loadCommandes = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Get boutique id
    const { data: com } = await supabase.from("commercants").select("id").eq("utilisateur_id", user.id).single();
    if (!com) return;

    const { data: bout } = await supabase.from("boutiques").select("id").eq("commercant_id", com.id).single();
    if (!bout) return;

    // Fetch order items belonging to this shop
    const { data: items, error } = await supabase
      .from("commande_items")
      .select(`
        commande_id,
        quantite,
        prix_unitaire,
        montant_commercant,
        produits(titre, photos),
        commandes!inner(
          id, statut, montant_total, adresse_livraison, notes, created_at,
          utilisateurs:client_id(nom_complet, telephone)
        )
      `)
      .eq("boutique_id", bout.id)
      .order("commande_id", { ascending: false });

    if (items) {
      // Regroup items by order ID
      const orderMap: Record<string, Commande> = {};
      items.forEach((item: any) => {
        let cmd = item.commandes;
        if (Array.isArray(cmd)) {
          cmd = cmd[0];
        }
        if (!cmd) return;

        const cmdId = cmd.id;
        if (!orderMap[cmdId]) {
          orderMap[cmdId] = {
            id: cmdId,
            statut: cmd.statut,
            montant_total: 0, // recalculated below for shop share
            adresse_livraison: cmd.adresse_livraison,
            notes: cmd.notes,
            created_at: cmd.created_at,
            utilisateurs: Array.isArray(cmd.utilisateurs) ? cmd.utilisateurs[0] : cmd.utilisateurs,
            commande_items: [],
          };
        }

        orderMap[cmdId].commande_items.push({
          id: item.id,
          quantite: item.quantite,
          prix_unitaire: item.prix_unitaire,
          montant_commercant: item.montant_commercant,
          produits: Array.isArray(item.produits) ? item.produits[0] : item.produits,
        });

        // Shop's portion total calculation
        orderMap[cmdId].montant_total += item.prix_unitaire * item.quantite;
      });

      setCommandes(Object.values(orderMap));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadCommandes();
  }, [loadCommandes]);

  const updateStatut = async (id: string, nextStatut: string) => {
    setUpdatingId(id);
    if (nextStatut === "expediee") {
      // Expédition vérifiée côté serveur : seul le vendeur propriétaire peut le faire.
      const response = await fetch(`/api/orders/${id}/ship`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        window.alert(data.error ?? "Expédition impossible");
        setUpdatingId(null);
        return;
      }
    } else {
      const supabase = createClient();
      const { error } = await supabase.from("commandes").update({ statut: nextStatut }).eq("id", id);
      if (error) {
        window.alert(error.message);
        setUpdatingId(null);
        return;
      }
    }
    setCommandes((prev) =>
      prev.map((c) => (c.id === id ? { ...c, statut: nextStatut as any } : c))
    );
    setUpdatingId(null);
  };

  const filteredCommandes = commandes.filter((c) => {
    if (filterStatut === "tous") return true;
    return c.statut === filterStatut;
  });

  const STATUTS = [
    { id: "tous", label: "Toutes les commandes", color: "bg-gray-100 text-gray-700" },
    { id: "en_attente", label: "En attente", color: "bg-amber-100 text-amber-700" },
    { id: "confirmee", label: "Confirmées", color: "bg-blue-100 text-blue-700" },
    { id: "en_preparation", label: "En préparation", color: "bg-orange-100 text-orange-700" },
    { id: "expediee", label: "Expédiées (Séquestre)", color: "bg-indigo-100 text-indigo-700" },
    { id: "livree", label: "Livrées & Validées", color: "bg-green-100 text-green-700" },
    { id: "litige", label: "En litige", color: "bg-red-100 text-red-700" },
    { id: "annulee", label: "Annulées", color: "bg-gray-100 text-gray-700" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 32, height: 32, borderWidth: 3 }} />
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-7xl w-full mx-auto pb-16">
      {/* Header */}
      <div className="border-b border-gray-200/60 pb-8">
        <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-4xl font-extrabold text-[#1A1730] tracking-tight">
          Commandes reçues
        </h1>
        <p className="text-gray-500 text-base md:text-lg mt-2">
          Suivez vos encaissements en temps réel, validez les paiements Mobile Money et pilotez vos expéditions
        </p>
      </div>

      {/* Cartes KPI Commandes & Chiffre d'Affaires */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="card p-8 bg-white border border-gray-200/80 shadow-sm flex items-center justify-between hover:shadow-md transition-all">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Total Commandes</span>
            <div className="text-3xl font-extrabold text-[#1A1730] mt-2" style={{ fontFamily: "var(--font-syne)" }}>{commandes.length}</div>
            <span className="text-xs text-green-600 font-semibold mt-1 inline-block">✓ Flux transactionnel</span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xl shadow-inner flex-shrink-0">
            <ShoppingBag size={28} />
          </div>
        </div>
        
        <div className="card p-8 bg-white border border-gray-200/80 shadow-sm flex items-center justify-between hover:shadow-md transition-all">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">En attente de traitement</span>
            <div className="text-3xl font-extrabold text-[#1A1730] mt-2" style={{ fontFamily: "var(--font-syne)" }}>
              {commandes.filter(c => c.statut === "en_attente" || c.statut === "confirmee" || c.statut === "en_preparation").length}
            </div>
            <span className="text-xs text-orange-500 font-semibold mt-1 inline-block">⏳ Action requise</span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xl shadow-inner flex-shrink-0">
            <Clock size={28} />
          </div>
        </div>

        <div className="card p-8 bg-white border border-gray-200/80 shadow-sm flex items-center justify-between hover:shadow-md transition-all">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Volume Encadré</span>
            <div className="text-3xl font-extrabold text-[#1A1730] mt-2" style={{ fontFamily: "var(--font-syne)" }}>
              {formatPrix(commandes.reduce((acc, c) => acc + c.montant_total, 0))}
            </div>
            <span className="text-xs text-blue-600 font-semibold mt-1 inline-block">💳 Total transactions</span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xl shadow-inner flex-shrink-0">
            💵
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 overflow-x-auto pb-4 mb-6 scrollbar-hide border-b border-gray-100">
        {STATUTS.map((st) => (
          <button
            key={st.id}
            onClick={() => setFilterStatut(st.id)}
            className={`flex-shrink-0 px-5 py-3 rounded-2xl text-sm font-bold transition-all border active:scale-95 cursor-pointer ${
              filterStatut === st.id
                ? "bg-[#1A1730] text-white border-[#1A1730] shadow-md"
                : "bg-white text-gray-500 border-gray-200/80 hover:border-gray-400 hover:bg-gray-50"
            }`}
          >
            {st.label} ({st.id === "tous" ? commandes.length : commandes.filter(c => c.statut === st.id).length})
          </button>
        ))}
      </div>

      {/* Orders List */}
      {filteredCommandes.length === 0 ? (
        <div className="card p-12 md:p-16 bg-white text-gray-900 rounded-3xl border border-gray-200/80 shadow-sm relative overflow-hidden text-center">
          <div className="max-w-3xl mx-auto space-y-6 relative z-10">
            <div className="w-20 h-20 rounded-3xl bg-orange-100 text-[#E8541A] flex items-center justify-center mx-auto shadow-md border border-orange-200">
              <ShoppingBag size={40} />
            </div>
            
            <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-2xl md:text-3xl font-extrabold text-[#1A1730]">
              {filterStatut === "tous"
                ? "Aucune commande enregistrée pour l'instant"
                : `Aucune commande sous le statut "${STATUTS.find(s => s.id === filterStatut)?.label}"`}
            </h3>
            
            <p className="text-white/70 text-base md:text-lg max-w-xl mx-auto leading-relaxed">
              {filterStatut === "tous"
                ? "Dès qu'un acheteur passe commande sur votre vitrine web ou via votre lien de paiement WhatsApp, sa transaction s'affichera instantanément ici en temps réel."
                : "Sélectionnez un autre filtre ci-dessus pour consulter vos autres flux logistiques."}
            </p>
            
            {filterStatut === "tous" && (
              <div className="pt-4">
                <Link 
                  href="/dashboard/boutique" 
                  className="btn btn-primary px-8 py-4 rounded-2xl font-bold shadow-lg inline-flex items-center gap-2 active:scale-95 transition-all"
                >
                  🌐 Visiter et partager mon lien de boutique
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : (
          <div className="space-y-6">
            {filteredCommandes.map((cmd) => (
              <div key={cmd.id} className="card p-6 bg-white shadow-sm hover:shadow-md transition-shadow relative">
                {/* Order Top info */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-gray-100 mb-4">
                  <div>
                    <span className="text-xs text-gray-400 font-semibold uppercase">Commande</span>
                    <h3 className="font-mono text-sm text-gray-800 font-semibold">#{cmd.id.slice(0, 8)}</h3>
                    <p className="text-gray-400 text-xs mt-1">
                      Reçue le {new Date(cmd.created_at).toLocaleDateString("fr-BF")} à{" "}
                      {new Date(cmd.created_at).toLocaleTimeString("fr-BF", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>

                  {/* Order Status Controller */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {updatingId === cmd.id ? (
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Loader2 size={12} className="animate-spin" /> Mise à jour...
                      </span>
                    ) : (
                      <>
                        {cmd.statut === "en_attente" && (
                          <button onClick={() => updateStatut(cmd.id, "confirmee")} className="btn btn-secondary btn-sm bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100 font-bold gap-1 text-xs">
                            <Check size={12} /> Confirmer
                          </button>
                        )}
                        {cmd.statut === "confirmee" && (
                          <button onClick={() => updateStatut(cmd.id, "en_preparation")} className="btn btn-secondary btn-sm bg-orange-50 text-orange-600 border-orange-100 hover:bg-orange-100 font-bold gap-1 text-xs">
                            <RefreshCw size={12} /> Préparer
                          </button>
                        )}
                        {cmd.statut === "en_preparation" && (
                          <button onClick={() => updateStatut(cmd.id, "expediee")} className="btn btn-secondary btn-sm bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100 font-bold gap-1 text-xs">
                            <Truck size={12} /> Expédier
                          </button>
                        )}
                        {cmd.statut === "expediee" && (
                          <span className="badge bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold px-3 py-1.5 flex items-center gap-1.5 shadow-sm">
                            <Clock size={13} className="text-indigo-600 animate-pulse" /> En attente de confirmation par l&apos;acheteur (ou déblocage auto 7j)
                          </span>
                        )}
                        {(cmd.statut === "en_attente" || cmd.statut === "confirmee" || cmd.statut === "en_preparation") && (
                          <button onClick={() => updateStatut(cmd.id, "annulee")} className="btn btn-ghost btn-sm text-red-500 hover:bg-red-50 hover:border-red-100 font-bold gap-1 text-xs">
                            <XCircle size={12} /> Annuler
                          </button>
                        )}
                        <span className={`badge text-xs font-extrabold uppercase py-1.5 px-3 ml-2 ${
                          cmd.statut === "livree" ? "badge-green" :
                          cmd.statut === "en_attente" ? "badge-gold" :
                          cmd.statut === "litige" ? "badge-red" :
                          cmd.statut === "annulee" ? "badge-gray" : "badge-orange"
                        }`}>
                          {cmd.statut.replace("_", " ")}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Grid details */}
                <div className="grid md:grid-cols-3 gap-6">
                  {/* Items */}
                  <div className="md:col-span-2 space-y-3">
                    <h4 className="text-xs font-bold uppercase text-gray-400 mb-2">Produits commandés</h4>
                    {cmd.commande_items.map((item) => (
                      <div key={item.id} className="flex gap-3 items-center">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center text-xl">
                          {item.produits.photos[0] ? (
                            <img loading="lazy" decoding="async" src={item.produits.photos[0]} alt="" className="w-full h-full object-cover" />
                          ) : "📦"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-[#1A1730] truncate">{item.produits.titre}</div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            {formatPrix(item.prix_unitaire)} × {item.quantite}
                          </div>
                        </div>
                        <div className="text-sm font-extrabold text-[#1A1730] font-display">
                          {formatPrix(item.prix_unitaire * item.quantite)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Client & Shipping */}
                  <div className="p-4 rounded-xl bg-orange-50/20 border border-orange-50 space-y-3 text-sm">
                    <h4 className="text-xs font-bold uppercase text-orange-500 mb-2">Infos client</h4>
                    <div>
                      <div className="font-bold text-[#1A1730]">{cmd.utilisateurs?.nom_complet || "Client invité"}</div>
                      {cmd.utilisateurs?.telephone && (
                        <a href={`tel:${cmd.utilisateurs.telephone}`} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-orange-500 mt-1 no-underline font-semibold">
                          <Phone size={12} /> {cmd.utilisateurs.telephone}
                        </a>
                      )}
                    </div>

                    <div className="flex gap-1.5 items-start text-xs text-gray-500 font-semibold pt-1">
                      <MapPin size={14} className="text-orange-500 flex-shrink-0 mt-0.5" />
                      <div>{cmd.adresse_livraison}</div>
                    </div>

                    {cmd.notes && (
                      <div className="text-xs p-2 rounded-lg bg-white border border-orange-100 text-orange-900 leading-relaxed">
                        📝 <strong>Notes :</strong> {cmd.notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Total */}
                <div className="flex justify-between items-center pt-4 mt-4 border-t border-dashed border-gray-100">
                  <span className="text-xs text-gray-400 font-semibold uppercase">Total de votre boutique (net 90%)</span>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-[#1A1730] font-display">{formatPrix(cmd.montant_total)}</span>
                    <div className="text-xs text-green-500 mt-0.5">Votre part : {formatPrix(cmd.montant_total * 0.9)} (comm. Vendam: 10%)</div>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
    </div>
  );
}
