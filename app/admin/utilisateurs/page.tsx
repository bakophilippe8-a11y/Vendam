"use client";

import { useEffect, useState } from "react";

type AdminUserRow = {
  id: string;
  nom_complet: string;
  email: string;
  telephone?: string;
  role: string;
  nom_entreprise?: string;
  type_abonnement?: string;
  kyc_statut?: string;
  statut_compte: string;
  chiffre_affaires?: number;
  created_at?: string;
};

export default function AdminUsersPage() {
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/users");
    if (!res.ok) { setError("Chargement impossible"); return; }
    setRows(await res.json());
  };
  useEffect(() => { void load(); }, []);

  const toggle = async (row: AdminUserRow) => {
    const statut = row.statut_compte === "actif" ? "suspendu" : "actif";
    setBusy(row.id);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, statut }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Action impossible");
    } else {
      await load();
    }
    setBusy(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-[#1A1730]">Utilisateurs</h1>
        <p className="text-gray-500 mt-1">{rows.length} compte(s)</p>
      </div>
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm">{error}</div>}
      <div className="card bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left p-3">Utilisateur</th>
                <th className="text-left p-3">Rôle</th>
                <th className="text-left p-3">Abonnement</th>
                <th className="text-left p-3">KYC</th>
                <th className="text-left p-3">Statut</th>
                <th className="text-left p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-t border-gray-100">
                  <td className="p-3">
                    <div className="font-bold text-[#1A1730]">{u.nom_complet}</div>
                    <div className="text-xs text-gray-500">{u.email}</div>
                  </td>
                  <td className="p-3">{u.role}</td>
                  <td className="p-3">{u.type_abonnement === "premium" ? "⭐ Premium" : "Gratuit"}</td>
                  <td className="p-3">{u.kyc_statut === "verifie" ? "✅ Vérifié" : "—"}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${u.statut_compte === "actif" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                      {u.statut_compte}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      disabled={busy === u.id}
                      onClick={() => toggle(u)}
                      className="text-xs font-bold text-orange-600 hover:underline disabled:opacity-50"
                    >
                      {u.statut_compte === "actif" ? "Suspendre" : "Réactiver"}
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">Aucun utilisateur</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
