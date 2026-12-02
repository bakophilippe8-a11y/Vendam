import { createAdminClient } from "@/lib/supabase/admin";
import { Users, Store, ShoppingBag, Package, ScanFace, Wallet, Scale } from "lucide-react";
import PageTitle from "@/components/ui/PageTitle";
import StatCard from "@/components/ui/StatCard";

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
    { label: "Utilisateurs", value: utilisateurs, icon: <Users size={20} />, href: "/admin/utilisateurs" },
    { label: "Boutiques", value: boutiques, icon: <Store size={20} />, href: "/admin/utilisateurs" },
    { label: "Commandes", value: commandes, icon: <ShoppingBag size={20} />, href: "/admin/litiges" },
    { label: "Produits", value: produits, icon: <Package size={20} />, href: "/admin/utilisateurs" },
    { label: "KYC à traiter", value: kyc, icon: <ScanFace size={20} />, href: "/admin/kyc", alerte: kyc > 0 },
    { label: "Retraits à traiter", value: retraits, icon: <Wallet size={20} />, href: "/admin/retraits", alerte: retraits > 0 },
    { label: "Litiges ouverts", value: litiges, icon: <Scale size={20} />, href: "/admin/litiges", alerte: litiges > 0 },
  ];

  return (
    <div className="space-y-8">
      <PageTitle title="Vue d'ensemble" subtitle="Pilotage de la marketplace Vendam" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => <StatCard key={c.label} {...c} />)}
      </div>
    </div>
  );
}
