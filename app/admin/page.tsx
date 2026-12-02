import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { Users, Store, ShoppingBag, Package, ScanFace, Wallet, Scale } from "lucide-react";

export const dynamic = "force-dynamic";

async function count(table: string, filter?: [string, unknown]) {
  const admin = createAdminClient();
  let q = admin.from(table).select("id", { count: "exact", head: true });
  if (filter) q = q.eq(filter[0], filter[1] as string);
  const { count: n } = await q;
  return n ?? 0;
}

export default async function AdminHome() {
  const [utilisateurs, boutiques, commandes, produits, kyc, retraits, litiges] = await Promise.all([
    count("utilisateurs"), count("boutiques"), count("commandes"), count("produits"),
    count("documents_verification", ["statut", "en_attente"]),
    count("retraits", ["statut", "en_attente"]),
    count("litiges", ["statut", "en_cours"]),
  ]);

  const cards = [
    { label: "Utilisateurs", value: utilisateurs, icon: Users, href: "/admin/utilisateurs" },
    { label: "Boutiques", value: boutiques, icon: Store, href: "/admin/utilisateurs" },
    { label: "Commandes", value: commandes, icon: ShoppingBag, href: "/admin/litiges" },
    { label: "Produits", value: produits, icon: Package, href: "/admin/utilisateurs" },
    { label: "KYC à traiter", value: kyc, icon: ScanFace, href: "/admin/kyc", alerte: kyc > 0 },
    { label: "Retraits à traiter", value: retraits, icon: Wallet, href: "/admin/retraits", alerte: retraits > 0 },
    { label: "Litiges ouverts", value: litiges, icon: Scale, href: "/admin/litiges", alerte: litiges > 0 },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-[#1A1730]">Vue d'ensemble</h1>
        <p className="text-gray-500 mt-1">Pilotage de la marketplace Vendam</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, href, alerte }) => (
          <Link
            key={label}
            href={href}
            className={`card p-5 rounded-2xl border shadow-sm transition hover:shadow-md ${alerte ? "border-amber-300 bg-amber-50" : "border-gray-200 bg-white"}`}
          >
            <Icon size={20} className={alerte ? "text-amber-600" : "text-orange-600"} />
            <div className="text-3xl font-black text-[#1A1730] mt-3">{value}</div>
            <div className="text-sm font-semibold text-gray-600 mt-1">{label}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
