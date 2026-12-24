import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/auth/admin";
import { ShieldCheck, Store } from "lucide-react";
import AdminNav from "@/components/ui/AdminNav";

export const dynamic = "force-dynamic";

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
        <AdminNav />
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
