"use client";

import { useEffect, useState } from "react";

type Litige = {
  id: string;
  commande_id: string;
  motif: string;
  description: string;
  statut: string;
  date_creation: string;
  historique: { date: string; acteur: string; action: string }[];
};

export default function AdminLitigesPage() {
  const [rows, setRows] = useState<Litige[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/disputes");
    if (!res.ok) { setError("Chargement impossible"); return; }
    setRows(await res.json());
  };
  useEffect(() => { void load(); }, []);

  const decide = async (row: Litige, statut: string) => {
    setBusy(row.id);
    const res = await fetch("/api/admin/disputes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, statut }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Action impossible");
    } else await load();
    setBusy(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-[#1A1730]">Litiges</h1>
        <p className="text-gray-500 mt-1">{rows.filter((r) => r.statut === "en_cours").length} litige(s) ouvert(s)</p>
      </div>
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm">{error}</div>}
      <div className="space-y-4">
        {rows.map((r) => (
          <div key={r.id} className="card bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <div className="font-bold text-[#1A1730]">{r.motif}</div>
                <div className="text-xs text-gray-500">Commande {r.commande_id} · {new Date(r.date_creation).toLocaleDateString("fr-BF")}</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">{r.statut}</span>
            </div>
            {r.description && <p className="text-sm text-gray-600">{r.description}</p>}
            {r.historique.length > 0 && (
              <ul className="text-xs text-gray-500 space-y-1 border-t border-gray-100 pt-3">
                {r.historique.map((h, i) => <li key={i}>• {h.acteur} — {h.action}</li>)}
              </ul>
            )}
            {r.statut === "en_cours" && (
              <div className="flex flex-wrap gap-3">
                <button disabled={busy === r.id} onClick={() => decide(r, "resolu_remboursement")} className="text-xs font-bold text-green-700 hover:underline disabled:opacity-50">💸 Rembourser le client</button>
                <button disabled={busy === r.id} onClick={() => decide(r, "resolu_rejet")} className="text-xs font-bold text-red-700 hover:underline disabled:opacity-50">❌ Rejeter la réclamation</button>
              </div>
            )}
          </div>
        ))}
        {rows.length === 0 && <div className="card bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">Aucun litige</div>}
      </div>
    </div>
  );
}
