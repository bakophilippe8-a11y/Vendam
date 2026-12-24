"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Store, ShoppingBag, BarChart3, Megaphone, Package,
  MessageSquare, Settings, LogOut, Users, DollarSign, Award,
  Menu, X, Video, ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Boutique = { nom: string; logo_url?: string; categorie?: string; est_verifiee?: boolean };

const NAV = [
  { href: "/dashboard", label: "Vue d'ensemble", icon: BarChart3, group: "Pilotage" },
  { href: "/dashboard/commandes", label: "Commandes", icon: ShoppingBag, group: "Pilotage" },
  { href: "/dashboard/produits", label: "Mes produits", icon: Package, group: "Pilotage" },
  { href: "/dashboard/marketing", label: "IA Marketing", icon: Megaphone, group: "Croissance" },
  { href: "/dashboard/videos", label: "Vidéos & Reels", icon: Video, group: "Croissance" },
  { href: "/dashboard/affiliation", label: "Affiliation", icon: Users, group: "Croissance" },
  { href: "/dashboard/retraits", label: "Retraits", icon: DollarSign, group: "Croissance" },
  { href: "/dashboard/messages", label: "Messages", icon: MessageSquare, group: "Gestion" },
  { href: "/dashboard/boutique", label: "Ma boutique", icon: Store, group: "Gestion" },
  { href: "/dashboard/premium", label: "Offre Premium", icon: Award, group: "Gestion", special: true },
  { href: "/dashboard/parametres", label: "Paramètres", icon: Settings, group: "Gestion" },
];

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  premium,
  special,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: typeof BarChart3;
  active: boolean;
  premium: boolean;
  special?: boolean;
  onNavigate: () => void;
}) {
  const className = special
    ? `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-all no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
        premium
          ? "bg-amber-400/15 text-amber-200 border border-amber-400/30"
          : "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md hover:brightness-110"
      }`
    : `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
        active ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/8 hover:text-white"
      }`;

  return (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={className}>
      <Icon size={18} className="shrink-0" aria-hidden="true" />
      <span className="truncate flex-1">{label}</span>
      {active && <ChevronRight size={14} className="shrink-0 opacity-70" aria-hidden="true" />}
    </Link>
  );
}

function Sidebar({
  boutique,
  isPremium,
  loading,
  pathname,
  onNavigate,
  onLogout,
}: {
  boutique: Boutique | null;
  isPremium: boolean;
  loading: boolean;
  pathname: string;
  onNavigate: () => void;
  onLogout: () => void;
}) {
  const groups = [...new Set(NAV.map((n) => n.group))];

  return (
    <aside className="flex h-full w-full flex-col bg-[#1A1730] text-white" aria-label="Navigation du tableau de bord">
      <div className="px-5 py-6 md:px-6">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-3 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500 shadow-lg shadow-orange-900/30">
            <Store size={18} color="white" aria-hidden="true" />
          </span>
          <span className="text-xl font-extrabold tracking-wide" style={{ fontFamily: "var(--font-syne)" }}>
            Vendam
          </span>
        </Link>

        <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
          {loading ? (
            <div className="h-12 animate-pulse rounded-xl bg-white/10" aria-label="Chargement de la boutique" />
          ) : boutique ? (
            <div className="flex items-center gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl text-base ${
                isPremium ? "bg-amber-400/20 ring-2 ring-amber-400/40" : "bg-orange-500/20"
              }`}>
                {boutique.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" decoding="async" src={boutique.logo_url} alt="" className="h-full w-full object-cover" />
                ) : isPremium ? "👑" : "🏪"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{boutique.nom}</span>
                <span className={`block text-[11px] font-bold uppercase tracking-wide ${isPremium ? "text-amber-300" : "text-white/45"}`}>
                  {isPremium ? "Certifié VIP" : "Plan gratuit"}
                </span>
              </span>
            </div>
          ) : (
            <span className="text-xs text-white/55">Aucune boutique configurée</span>
          )}
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-4 pb-4" aria-label="Sections">
        {groups.map((group) => (
          <div key={group}>
            <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/35">{group}</p>
            <div className="space-y-1">
              {NAV.filter((n) => n.group === group).map((item) => (
                <NavLink
                  key={item.href}
                  {...item}
                  active={item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname === item.href || pathname.startsWith(item.href + "/")}
                  premium={isPremium}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <LogOut size={18} aria-hidden="true" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const closeMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    closeMenu();
  }, [pathname, closeMenu]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeMenu]);

  useEffect(() => {
    let mounted = true;
    async function loadBoutiqueInfo() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (mounted) setLoading(false);
        return;
      }

      const { data: commercant } = await supabase
        .from("commercants")
        .select("id, type_abonnement, date_expiration_premium")
        .eq("utilisateur_id", user.id)
        .maybeSingle();

      if (commercant && mounted) {
        setIsPremium(
          commercant.type_abonnement === "premium" &&
            Boolean(commercant.date_expiration_premium) &&
            new Date(commercant.date_expiration_premium).getTime() > Date.now()
        );

        const { data: bout } = await supabase
          .from("boutiques")
          .select("nom, logo_url, categorie, est_verifiee")
          .eq("commercant_id", commercant.id)
          .maybeSingle();
        if (bout && mounted) setBoutique(bout);
      }
      if (mounted) setLoading(false);
    }
    void loadBoutiqueInfo();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] md:flex">
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[#E8E6DF] bg-white/95 p-4 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500">
            <Store size={16} color="white" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold" style={{ fontFamily: "var(--font-syne)" }}>Vendam</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="dashboard-sidebar"
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-gray-200 bg-gray-100 px-3 py-2.5 text-sm font-bold text-gray-800 transition hover:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          {mobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          <span className="hidden sm:inline">{mobileMenuOpen ? "Fermer" : "Menu"}</span>
        </button>
      </div>

      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Fermer le menu"
          onClick={closeMenu}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <div
        id="dashboard-sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-[280px] transform transition-transform duration-300 md:visible md:sticky md:top-0 md:h-screen md:w-64 md:translate-x-0 ${
          mobileMenuOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <Sidebar
          boutique={boutique}
          isPremium={isPremium}
          loading={loading}
          pathname={pathname}
          onNavigate={closeMenu}
          onLogout={handleLogout}
        />
      </div>

      <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10" id="contenu-principal">
        {children}
      </main>
    </div>
  );
}
