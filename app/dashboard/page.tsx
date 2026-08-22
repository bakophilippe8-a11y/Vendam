"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Store, ShoppingBag, BarChart3, Megaphone, Package,
  MessageSquare, Settings, LogOut, ChevronRight, Bell,
  TrendingUp, Users, DollarSign, Eye, Sparkles, Award, ShieldCheck
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatPrix } from "@/lib/constants";

// (Sidebar est désormais géré automatiquement par app/dashboard/layout.tsx)

// ─── Overview Dashboard ───────────────────────────────────────
function DashboardOverview({ stats, isPremium }: {
  stats: { commandes: number; revenus: number; produits: number; vues: number };
  isPremium: boolean;
}) {
  const cards = [
    { 
      label: "Revenus (Marge Nette)", 
      value: formatPrix(stats.revenus), 
      icon: <DollarSign size={20} />, 
      color: "text-green-600", 
      bg: "#DCFCE7",
      sub: isPremium ? "💎 Commission réduite 10% (VIP)" : "⚠️ Commission 15% (Plan Standard)"
    },
    { 
      label: "Commandes Reçues", 
      value: stats.commandes, 
      icon: <ShoppingBag size={20} />, 
      color: "text-orange-600", 
      bg: "var(--vendam-orange-light)",
      sub: isPremium ? "⚡ Priorité de traitement VIP" : "⏳ Flux de commande standard"
    },
    { 
      label: "Produits en Ligne", 
      value: stats.produits, 
      icon: <Package size={20} />, 
      color: "text-blue-600", 
      bg: "#EFF6FF",
      sub: isPremium ? "♾️ Capacité stock illimitée ∞" : "📦 Capacité limitée au plan standard"
    },
    { 
      label: "Visibilité Vitrine", 
      value: stats.vues, 
      icon: <Eye size={20} />, 
      color: "text-purple-600", 
      bg: "#F5F3FF",
      sub: isPremium ? "⭐ Sceau Or de confiance actif" : "👁️ Référencement standard"
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card) => (
        <div key={card.label} className={`stat-card transition-all ${isPremium && card.label.includes("Revenus") ? "border-amber-300 ring-2 ring-amber-500/10 shadow-md" : "hover:shadow-lg"}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-600 text-sm font-bold">{card.label}</span>
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm" style={{ background: card.bg }}>
              <span className={card.color}>{card.icon}</span>
            </div>
          </div>
          <div className="stat-value tracking-tight mt-2">{card.value}</div>
          <div className="text-xs font-semibold text-gray-500 mt-2 pt-2 border-t border-gray-100 flex items-center gap-1">
            {card.sub}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Page Dashboard principale ────────────────────────────────
export default function DashboardPage() {
  const [boutique, setBoutique] = useState<{ nom: string; id: string; logo_url?: string; categorie: string; slug: string; est_verifiee?: boolean } | null>(null);
  const [commandes, setCommandes] = useState<{ id: string; statut: string; montant_total: number; created_at: string }[]>([]);
  const [produitsCount, setProduitsCount] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
    const checkStore = () => {
      if (typeof window !== "undefined") {
        setIsPremium(localStorage.getItem("vendam_premium") === "true");
      }
    };
    checkStore();
  }, []);

  async function loadDashboard() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { window.location.href = "/login"; return; }

    // Charger boutique du commerçant
    const { data: commercantData } = await supabase
      .from("commercants")
      .select("id")
      .eq("utilisateur_id", user.id)
      .single();

    if (commercantData) {
      const { data: boutiqueData } = await supabase
        .from("boutiques")
        .select("id, nom, logo_url, categorie, slug, est_verifiee")
        .eq("commercant_id", commercantData.id)
        .single();

      if (boutiqueData) {
        setBoutique(boutiqueData);
        if (boutiqueData.est_verifiee || (typeof window !== "undefined" && localStorage.getItem("vendam_premium") === "true")) {
          setIsPremium(true);
        }
      }

      // Charger commandes récentes
      if (boutiqueData) {
        const { data: items } = await supabase
          .from("commande_items")
          .select("commande_id, commandes(id, statut, montant_total, created_at)")
          .eq("boutique_id", boutiqueData.id)
          .order("commande_id", { ascending: false })
          .limit(5);

        if (items) {
          const seen = new Set<string>();
          const uniqueCommandes: { id: string; statut: string; montant_total: number; created_at: string }[] = [];
           items.forEach((item: any) => {
            if (item.commandes && !seen.has(item.commande_id)) {
              seen.add(item.commande_id);
              // Handle potential Supabase single join vs array types
              const cmd = Array.isArray(item.commandes) ? item.commandes[0] : item.commandes;
              if (cmd) {
                uniqueCommandes.push({
                  id: cmd.id,
                  statut: cmd.statut,
                  montant_total: Number(cmd.montant_total),
                  created_at: cmd.created_at,
                });
              }
            }
          });
          setCommandes(uniqueCommandes);
        }

        // Charger le nombre réel d'articles ajoutés par ce commerçant
        const { count } = await supabase
          .from("produits")
          .select("id", { count: "exact", head: true })
          .eq("boutique_id", boutiqueData.id);
        
        if (count !== null && count !== undefined) {
          setProduitsCount(count);
        }
      }
    }
    setLoading(false);
  }

  const STATUT_COLORS: Record<string, string> = {
    en_attente: "badge-gold",
    confirmee: "badge-green",
    en_preparation: "badge-orange",
    expediee: "badge-orange",
    livree: "badge-green",
    annulee: "badge-gray",
  };

  const STATUT_LABELS: Record<string, string> = {
    en_attente: "En attente",
    confirmee: "Confirmée",
    en_preparation: "En préparation",
    expediee: "Expédiée",
    annulee: "Annulée",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 36, height: 36, borderWidth: 3 }} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 md:gap-12 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between border-b border-gray-200/60 pb-6 gap-5">
        <div className="w-full">
          <div className="flex items-center gap-2 mb-2">
            {isPremium ? (
              <span className="badge badge-gold px-3 py-1 text-xs font-black tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm">
                <Sparkles size={14} /> Vendeur Certifié VIP Premium
              </span>
            ) : (
              <span className="badge badge-gray text-xs px-3 py-1 font-semibold">
                Plan Standard (Gratuit)
              </span>
            )}
          </div>
          <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-4xl font-black text-[#1A1730] tracking-tight">
            {isPremium ? "👑 Tableau de Bord VIP" : "Bonjour 👋"}
          </h1>
          <p className="text-gray-500 text-base mt-1 max-w-xl">
            Voici un aperçu en temps réel de votre activité commerciale et de vos performances sur la marketplace
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <Link href="/dashboard/messages" title="Accéder aux messages" className="w-12 h-12 rounded-xl border border-gray-200 bg-white shadow-sm flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-all relative cursor-pointer no-underline flex-shrink-0">
            <Bell size={20} className="text-gray-600" />
          </Link>
          {boutique && (
            <Link
              href={`/boutique/${boutique.slug}`}
              className="btn btn-secondary flex-1 md:flex-none h-12 no-underline active:scale-95 transition-all shadow-sm flex items-center justify-center gap-2 font-bold"
              target="_blank"
            >
              <Eye size={16} /> <span className="whitespace-nowrap">Voir ma boutique</span>
            </Link>
          )}
        </div>
      </div>

      {/* Bandeau d'Adaptation Statut Plan (VIP Premium vs Standard) */}
      {!isPremium && (
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-[#1A1730] to-orange-950 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-amber-500/30 relative overflow-hidden">
          <div className="absolute right-0 top-0 w-80 h-80 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="flex items-start md:items-center gap-4 md:gap-5 relative z-10 w-full">
            <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white text-2xl md:text-3xl shadow-xl shadow-orange-500/30 flex-shrink-0 animate-pulse">
              🔥
            </div>
            <div className="flex-1">
              <span className="badge bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] md:text-xs px-2.5 py-1 font-black tracking-wider uppercase inline-flex items-center gap-1.5 mb-1.5 md:mb-2">
                <Sparkles size={12} /> Offre de Croissance Professionnelle
              </span>
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight leading-snug" style={{ fontFamily: "var(--font-syne)" }}>
                Passez Premium (15 000 FCFA <span className="text-xs md:text-sm font-normal text-white/70">/ mois</span>)
              </h2>
              <p className="text-white/70 text-xs md:text-sm mt-1.5 leading-relaxed max-w-2xl">
                Votre boutique est actuellement sur le <strong>Plan Standard</strong>. Débloquez immédiatement le <strong>badge de confiance doré</strong>, réduisez vos commissions à <strong>10%</strong>, et automatisez vos publicités !
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/premium"
            className="btn w-full md:w-auto px-6 md:px-8 py-3.5 md:py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-[#1A1730] font-black hover:opacity-95 transition-all shadow-xl text-sm no-underline flex items-center justify-center gap-2 flex-shrink-0 relative z-10 hover:scale-105"
          >
            <span>👑 Activer mon VIP</span> <ChevronRight size={18} />
          </Link>
        </div>
      )}

      {/* Stats */}
      <DashboardOverview
        stats={{ 
          commandes: commandes.length, 
          revenus: commandes.reduce((s, c) => s + c.montant_total * (isPremium ? 0.90 : 0.85), 0), 
          produits: produitsCount, 
          vues: 0 
        }}
        isPremium={isPremium}
      />

      {/* Quick actions adaptés */}
      <section className="flex flex-col gap-5 mt-4">
        <h2 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730] px-1 md:px-0">
          Raccourcis rapides
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {[
            { 
              href: "/dashboard/produits/nouveau", 
              icon: isPremium ? "👑" : "📦", 
              title: isPremium ? "Ajouter un produit VIP" : "Ajouter un produit", 
              desc: isPremium ? "Catalogue et photos HD en quantité illimitée" : "Mettez en vente un nouvel article", 
              color: isPremium ? "rgba(245,158,11,0.12)" : "var(--vendam-orange-light)", 
              borderColor: isPremium ? "rgba(245,158,11,0.35)" : "rgba(232,84,26,0.2)" 
            },
            { 
              href: "/dashboard/marketing", 
              icon: "🤖", 
              title: isPremium ? "Générateur IA VIP & Ads" : "Créer une pub IA", 
              desc: isPremium ? "Propulsé en priorité par Google Gemini" : "Générez une affiche publicitaire", 
              color: "#F5F3FF", 
              borderColor: "rgba(139,92,246,0.2)" 
            },
            { 
              href: "/dashboard/commandes", 
              icon: "📋", 
              title: "Gérer les commandes", 
              desc: `${commandes.filter(c => c.statut === "en_attente").length} commande(s) en attente`, 
              color: "#DCFCE7", 
              borderColor: "rgba(34,197,94,0.2)" 
            },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="p-6 md:p-8 rounded-3xl border-2 flex items-center gap-5 hover:shadow-xl hover:-translate-y-1 transition-all no-underline shadow-sm group"
              style={{ background: action.color, borderColor: action.borderColor }}
            >
              <div className="text-4xl p-3 bg-white rounded-2xl shadow-sm group-hover:scale-110 transition-transform flex-shrink-0">{action.icon}</div>
              <div className="flex-1">
                <div className="font-extrabold text-[#1A1730] text-[15px] md:text-base" style={{ fontFamily: "var(--font-syne)" }}>{action.title}</div>
                <div className="text-gray-600 text-[13px] md:text-sm mt-1 leading-snug font-medium">{action.desc}</div>
              </div>
              <ChevronRight size={20} className="text-gray-400 ml-auto flex-shrink-0 group-hover:text-[#1A1730] transition-colors" />
            </Link>
          ))}
        </div>
      </section>

      {/* Commandes récentes */}
      <section className="mt-8 md:mt-12 bg-white p-6 md:p-8 rounded-3xl border border-gray-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
          <h2 style={{ fontFamily: "var(--font-syne)" }} className="text-xl font-bold text-[#1A1730]">
            Commandes récentes
          </h2>
          <Link href="/dashboard/commandes" className="btn btn-ghost btn-sm text-xs font-bold w-full sm:w-auto flex items-center justify-center no-underline">
            Voir tout l'historique <ChevronRight size={14} />
          </Link>
        </div>

          {commandes.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="text-4xl mb-3">📭</div>
              <h3 className="font-bold text-[#1A1730] mb-2" style={{ fontFamily: "var(--font-syne)" }}>Aucune commande encore</h3>
              <p className="text-gray-400 text-sm">Ajoutez des produits et partagez votre boutique pour recevoir vos premières commandes</p>
              <Link href="/dashboard/produits/nouveau" className="btn btn-primary btn-sm mt-4 inline-flex">
                Ajouter mon premier produit
              </Link>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left p-4 text-gray-500 font-semibold">Commande</th>
                    <th className="text-left p-4 text-gray-500 font-semibold">Statut</th>
                    <th className="text-left p-4 text-gray-500 font-semibold">Montant</th>
                    <th className="text-left p-4 text-gray-500 font-semibold">Date</th>
                    <th className="p-4" />
                  </tr>
                </thead>
                <tbody>
                  {commandes.map((cmd) => (
                    <tr key={cmd.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="p-4 font-mono text-xs text-gray-500">#{cmd.id.slice(0, 8)}</td>
                      <td className="p-4">
                        <span className={`badge ${STATUT_COLORS[cmd.statut] || "badge-gray"}`}>
                          {STATUT_LABELS[cmd.statut] || cmd.statut}
                        </span>
                      </td>
                      <td className="p-4 font-semibold text-[#1A1730]">{formatPrix(cmd.montant_total)}</td>
                      <td className="p-4 text-gray-400">
                        {new Date(cmd.created_at).toLocaleDateString("fr-BF")}
                      </td>
                      <td className="p-4">
                        <Link href={`/dashboard/commandes/${cmd.id}`} className="btn btn-ghost btn-sm no-underline">
                          Voir
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>

      {/* Premium upsell */}
      <div className="p-8 rounded-3xl relative overflow-hidden shadow-xl" style={{ background: "linear-gradient(135deg, var(--vendam-dark) 0%, #2A1F3D 100%)" }}>
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10" style={{ background: "radial-gradient(circle, #F5A623, transparent)", transform: "translate(20%, -30%)" }} />
        <div className="flex items-center justify-between gap-6 relative z-10 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="badge badge-gold px-3 py-1 text-xs">✨ Premium Vendeur</span>
            </div>
            <h3 style={{ fontFamily: "var(--font-syne)" }} className="text-white font-bold text-xl mb-1.5">
              Passez Premium pour 15 000 FCFA / mois
            </h3>
            <p className="text-white/70 text-sm max-w-lg leading-relaxed">
              Profitez de produits illimités, d'une mise en avant prioritaire sur la marketplace et des outils d'IA marketing avancés.
            </p>
          </div>
          <Link href="/dashboard/premium" className="btn btn-primary px-6 py-3.5 shadow-lg shadow-orange-500/30 no-underline font-semibold flex-shrink-0 active:scale-95 transition-all cursor-pointer inline-flex items-center">
            <TrendingUp size={18} className="mr-2" /> Passer Premium
          </Link>
        </div>
      </div>
    </div>
  );
}
