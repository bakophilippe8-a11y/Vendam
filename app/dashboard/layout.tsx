"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Store, ShoppingBag, BarChart3, Megaphone, Package,
  MessageSquare, Settings, LogOut, Users, DollarSign, Award, Sparkles,
  Menu, X, Video
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function Sidebar({ boutique, isPremium }: { boutique: { nom: string; logo_url?: string; categorie?: string } | null; isPremium: boolean }) {
  const pathname = usePathname();

  const navItems = [
    { href: "/dashboard", icon: <BarChart3 size={20} />, label: "Vue d'ensemble" },
    { href: "/dashboard/produits", icon: <Package size={20} />, label: "Mes Produits" },
    { href: "/dashboard/commandes", icon: <ShoppingBag size={20} />, label: "Commandes" },
    { href: "/dashboard/marketing", icon: <Megaphone size={20} />, label: "IA Marketing" },
    { href: "/dashboard/videos", icon: <Video size={20} />, label: "Vidéos & Reels" },
    { href: "/dashboard/retraits", icon: <DollarSign size={20} />, label: "Retraits" },
    { href: "/dashboard/affiliation", icon: <Users size={20} />, label: "Affiliation" },
    { href: "/dashboard/messages", icon: <MessageSquare size={20} />, label: "Messages" },
    { href: "/dashboard/boutique", icon: <Store size={20} />, label: "Ma Boutique" },
    { href: "/dashboard/premium", icon: <Award size={20} />, label: isPremium ? "⭐ Mon Statut VIP" : "🔥 Devenir VIP (15 000 FCFA)", isSpecial: true },
    { href: "/dashboard/parametres", icon: <Settings size={20} />, label: "Paramètres" },
  ];

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <aside className="flex flex-col w-full h-full bg-[#FAFAF7] border-r border-[#E8E6DF] overflow-y-auto">
      {/* Logo */}
      <div className="p-6 md:p-8 flex-shrink-0">
        <Link href="/" className="flex items-center gap-3 no-underline">
          <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center flex-shrink-0 shadow-md shadow-orange-500/20">
            <Store size={18} color="white" />
          </div>
          <span className="text-xl font-bold text-[#1A1730] tracking-wide" style={{ fontFamily: "var(--font-syne)" }}>Vendam</span>
        </Link>

        {/* Infos boutique adaptées selon le Plan Standard ou VIP Premium */}
        {boutique && (
          <div className={`mt-5 p-4 rounded-2xl transition-all ${
            isPremium 
              ? "bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-orange-500/20 border border-amber-400/50 shadow-sm" 
              : "bg-white border border-gray-200/80 shadow-sm"
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base flex-shrink-0 shadow-inner ${
                isPremium ? "bg-amber-400/30 ring-2 ring-amber-400/50" : "bg-orange-500/20"
              }`}>
                {boutique.logo_url ? (
                  <img src={boutique.logo_url} alt="" className="w-full h-full object-cover rounded-xl" />
                ) : (isPremium ? "👑" : "🏪")}
              </div>
              <div className="overflow-hidden">
                <div className="text-[#1A1730] text-sm font-bold truncate flex items-center gap-1.5">
                  {boutique.nom}
                </div>
                {isPremium ? (
                  <div className="text-amber-600 text-xs font-extrabold tracking-wide flex items-center gap-1 mt-0.5 animate-pulse">
                    <Sparkles size={12} /> CERTIFIÉ VIP
                  </div>
                ) : (
                  <div className="text-gray-500 text-xs font-medium">Plan Gratuit</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="sidebar-section-title">Principal</div>
        {navItems.slice(0, 4).map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-item no-underline ${isActive ? "active" : ""}`}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <div className="sidebar-section-title mt-2">Gestion & Outils</div>
        {navItems.slice(4).map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          if (item.isSpecial) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-item no-underline transition-all ${
                  isPremium 
                    ? "bg-amber-500/20 text-amber-700 border border-amber-500/30 hover:bg-amber-500/30 shadow-sm font-extrabold" 
                    : "bg-gradient-to-r from-orange-600 to-amber-600 text-white font-extrabold shadow-md hover:opacity-95 hover:scale-[1.02]"
                }`}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-item no-underline ${isActive ? "active" : ""}`}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-gray-200 mt-auto">
        <button
          onClick={handleLogout}
          className="sidebar-item w-full text-red-600 hover:bg-red-50 py-3"
        >
          <LogOut size={20} />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [boutique, setBoutique] = useState<{ nom: string; logo_url?: string; categorie?: string } | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const checkPremiumState = () => {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("vendam_premium") === "true";
        setIsPremium(stored);
      }
    };
    checkPremiumState();

    const interval = setInterval(checkPremiumState, 1500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    async function loadBoutiqueInfo() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: commercant } = await supabase
        .from("commercants")
        .select("id")
        .eq("utilisateur_id", user.id)
        .single();

      if (commercant) {
        const { data: bout } = await supabase
          .from("boutiques")
          .select("nom, logo_url, categorie, est_verifiee")
          .eq("commercant_id", commercant.id)
          .single();

        if (bout) {
          setBoutique(bout);
          if (bout.est_verifiee || localStorage.getItem("vendam_premium") === "true") {
            setIsPremium(true);
            localStorage.setItem("vendam_premium", "true");
          }
        }
      }
    }
    loadBoutiqueInfo();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAF7] flex flex-col md:flex-row w-full">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-[#FAFAF7] text-[#1A1730] border-b border-[#E8E6DF] z-40 sticky top-0">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
            <Store size={16} color="white" />
          </div>
          <span className="text-lg font-bold" style={{ fontFamily: "var(--font-syne)" }}>Vendam</span>
        </Link>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2.5 mr-1 md:mr-2 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-xl active:scale-95 transition-all shadow-sm flex items-center gap-2 text-sm font-bold text-gray-800"
        >
          {mobileMenuOpen ? (
            <><X size={18} /> <span className="hidden sm:inline">Fermer</span></>
          ) : (
            <><Menu size={18} /> Menu</>
          )}
        </button>
      </div>

      {/* Sidebar Desktop & Mobile */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-[280px] transform transition-transform duration-300 ease-in-out bg-[#FAFAF7] border-r border-[#E8E6DF]
        ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
        md:relative md:translate-x-0 md:flex-shrink-0 md:h-screen md:sticky md:top-0 md:overflow-y-auto
      `}>
        <Sidebar boutique={boutique} isPremium={isPremium} />
      </div>

      {/* Overlay pour le menu mobile */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main content — scroll naturel de la page entière, sans conflit */}
      <main className="flex-1 w-full max-w-full overflow-x-hidden p-4 md:p-8 lg:p-12">
        {children}
      </main>
    </div>
  );
}
