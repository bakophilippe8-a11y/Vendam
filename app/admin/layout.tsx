import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/auth/admin";
import { ShieldCheck, LayoutDashboard, Users, ScanFace, Wallet, Scale, Settings, History, Store } from "lucide-react";

export const dynamic = "force-dynamic";

const nav = [
  { href: "/admin", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users },
  { href: "/admin/kyc", label: "Vérifications KYC", icon: ScanFace },
  { href: "/admin/retraits", label: "Retraits", icon: Wallet },
  { href: "/admin/litiges", label: "Litiges", icon: Scale },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings },
  { href: "/admin/journal", label: "Journal d'audit", icon: History },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FAFAF7]">
      <aside className="w-full md:w-64 shrink-0 bg-[#1A1730] text-white md:min-h-screen p-4 md:p-5">
        <div className="flex items-center gap-2 mb-8 px-1">
          <ShieldCheck size={22} className="text-amber-400" />
          <div>
            <div className="font-extrabold tracking-wide">Vendam</div>
            <div className="text-[11px] text-white/60 uppercase tracking-widest">Back-office</div>
          </div>
        </div>
        <nav className="flex md:flex-col gap-1 overflow-x-auto">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 whitespace-nowrap px-3 py-2.5 rounded-xl text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white transition"
            >
              <Icon size={17} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 pt-4 border-t border-white/10 hidden md:block">
          <Link href="/" className="flex items-center gap-2 text-xs text-white/60 hover:text-white">
            <Store size={14} /> Retour au site
          </Link>
          <div className="text-[11px] text-white/40 mt-3 truncate">{user.email}</div>
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-5 md:p-8 lg:p-10">{children}</main>
    </div>
  );
}
