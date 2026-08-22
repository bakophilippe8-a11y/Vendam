"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store, ShoppingBag, Video, User, Search, Menu, X, HelpCircle, CreditCard, ShieldCheck, Home } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function PublicHeader({ 
  transparent = false,
  showSearch = false,
  onSearch,
  searchValue = "",
  onSearchChange
}: { 
  transparent?: boolean;
  showSearch?: boolean;
  onSearch?: (e: React.FormEvent) => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userRole, setUserRole] = useState<"guest" | "client" | "commercant">("guest");
  const pathname = usePathname();

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        setUserRole("guest");
        return;
      }
      
      const { data: commercant } = await supabase
        .from("commercants")
        .select("id")
        .eq("utilisateur_id", session.user.id)
        .single();
        
      if (commercant) {
        setUserRole("commercant");
      } else {
        setUserRole("client");
      }
    };
    checkUser();
  }, []);

  useEffect(() => {
    if (!transparent) return;
    
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [transparent]);

  // Si le menu mobile est ouvert, on force le header à devenir blanc (isDarkTheme = false)
  // Sinon, c'est dark theme uniquement si on est transparent ET pas encore scrollé.
  const isDarkTheme = transparent && !scrolled && !menuOpen;
  
  const navClasses = transparent
    ? `fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        (scrolled || menuOpen)
          ? "bg-white/95 backdrop-blur-xl border-b border-gray-200 shadow-sm"
          : "bg-transparent"
      }`
    : "bg-white border-b border-gray-200 sticky top-0 z-50 py-1 shadow-sm";

  // Utiliser des variables CSS pour garantir que le texte change de couleur, Tailwind dynamique peut parfois échouer
  const headerTextColor = isDarkTheme ? "#FFFFFF" : "#111827";
  const mutedTextColor = isDarkTheme ? "#D1D5DB" : "#4B5563";
  const logoColor = "white"; // Toujours blanc car dans un fond orange (gradient-bg)

  // Le lien "Accueil" est désormais toujours affiché, y compris sur la page d'accueil elle-même.
  const links = [
    { href: "/", label: "Accueil", icon: <Home size={18} /> },
    { href: "/categories", label: "Catégories", icon: <ShoppingBag size={18} /> },
    { href: "/comment-ca-marche", label: "Comment ça marche", icon: <HelpCircle size={18} /> },
    { href: "/fiabilite", label: "Fiabilité & Séquestre", icon: <ShieldCheck size={18} /> },
    { href: "/tarifs", label: "Tarifs", icon: <CreditCard size={18} /> },
  ];

  return (
    <nav className={navClasses}>
      <div className="container flex items-center justify-between h-[64px] sm:h-[72px] gap-4">
        {/* Logo */}
        <Link href="/" aria-label="Accueil Vendam Marketplace" className="flex items-center gap-3 no-underline group flex-shrink-0">
          <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Store size={20} color={logoColor} />
          </div>
          <span
            style={{ fontFamily: "var(--font-syne)", color: headerTextColor }}
            className="text-2xl font-black tracking-tight"
          >
            Vendam
          </span>
        </Link>

        {/* Optional Search Bar */}
        {showSearch && onSearch && (
          <form onSubmit={onSearch} className="hidden md:flex flex-1 max-w-xl mx-4">
            <div className="flex w-full items-center gap-2 bg-gray-100 rounded-full px-4 py-2 border border-transparent focus-within:border-orange-500 focus-within:bg-white transition-colors">
              <Search size={16} className="text-gray-400 flex-shrink-0" />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Rechercher un produit..."
                className="flex-1 bg-transparent border-none outline-none text-sm text-gray-900"
              />
              {searchValue && (
                <button type="button" onClick={() => onSearchChange?.("")} className="text-gray-400 hover:text-gray-600 p-1">
                  <X size={14} />
                </button>
              )}
            </div>
          </form>
        )}

        {/* Desktop Links */}
        <div className="hidden md:flex desktop-only items-center gap-2 lg:gap-3">
          {links.map((link) => {
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center gap-2 text-sm font-bold no-underline px-3 lg:px-4 py-2 rounded-full border border-transparent transition-all text-gray-600 whitespace-nowrap"
              >
                <span className={`flex items-center transition-all duration-200 ${isActive ? "scale-110 text-[#D9722C]" : "group-hover:scale-110 group-hover:text-[#D9722C]"}`}>
                  {link.icon}
                </span>
                <span className={`transition-colors duration-200 ${isActive ? "text-[#D9722C] font-extrabold" : "group-hover:text-[#D9722C]"}`}>
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Desktop Auth */}
        <div className="hidden md:flex desktop-only items-center gap-3 flex-shrink-0 border-l pl-6 border-gray-200">
          {userRole === "commercant" ? (
            <Link href="/dashboard" className="btn btn-primary btn-sm font-bold shadow-md active:scale-95 transition-all">
              Mon Dashboard
            </Link>
          ) : userRole === "client" ? (
            <>
              <Link href="/client/profil" style={{ color: mutedTextColor }} className="flex items-center gap-2 text-sm font-bold no-underline hover:text-orange-500">
                <User size={18} /> Mon Profil
              </Link>
              <Link href="/register?type=commercant" className="btn btn-primary btn-sm font-bold shadow-md active:scale-95 transition-all">
                Devenir Vendeur
              </Link>
            </>
          ) : (
            <>
              <Link href="/register" className="btn btn-primary btn-sm font-bold shadow-md active:scale-95 transition-all">
                S'inscrire
              </Link>
              <Link
                href="/login"
                className={`btn btn-sm ${isDarkTheme ? "text-gray-200 hover:text-white bg-white/10" : "text-gray-700 bg-gray-100 hover:bg-gray-200"} font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all`}
                style={{ border: isDarkTheme ? "1.5px solid rgba(255,255,255,0.3)" : "1.5px solid #B8BFC9" }}
              >
                Se connecter
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle & Direct Accueil button */}
        <div className="md:hidden mobile-only flex items-center gap-1.5 sm:gap-2">
          {pathname !== "/" && (
            <Link
              href="/"
              className="flex items-center gap-1 sm:gap-1.5 text-xs font-extrabold px-2.5 sm:px-3 py-1.5 rounded-full bg-orange-50 text-[#E8541A] border border-orange-200/80 shadow-sm no-underline active:scale-95 transition-all whitespace-nowrap"
            >
              <Home size={15} />
              <span>Accueil</span>
            </Link>
          )}

          <button
            className="p-2 cursor-pointer focus:outline-none border-none bg-transparent flex-shrink-0"
            style={{ color: headerTextColor }}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu de navigation"
          >
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-6 py-6 flex flex-col gap-5 shadow-2xl absolute w-full left-0 z-50">
          {showSearch && onSearch && (
            <form onSubmit={(e) => { onSearch(e); setMenuOpen(false); }} className="flex mb-2">
              <div className="flex w-full items-center gap-2 bg-gray-100 rounded-full px-4 py-2 border border-gray-200">
                <Search size={16} className="text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  placeholder="Rechercher..."
                  className="flex-1 bg-transparent border-none outline-none text-sm text-gray-900"
                />
              </div>
            </form>
          )}

          {links.map((link) => {
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="group flex items-center gap-3 text-base font-bold no-underline p-2 rounded-xl transition-colors text-gray-700"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gray-100 transition-all duration-200 ${
                  isActive ? "scale-110 text-[#D9722C]" : "text-gray-600 group-hover:scale-110 group-hover:text-[#D9722C]"
                }`}>
                  {link.icon}
                </div>
                <span className={`transition-colors duration-200 ${isActive ? "text-[#D9722C] font-extrabold" : "group-hover:text-[#D9722C]"}`}>
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
