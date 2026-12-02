"use client";

import { useEffect, useState } from "react";

type Retrait = {
  id: string;
  montant_demande: number;
  frais_deduits: number;
  moyen_paiement: string;
  numero_compte_mobile: string;
  statut: string;
  date_demande: string;
  est_alerte_elevee: boolean;
  niveau_confiance: string;
  valide_par?: string;
};

const fmt = (n: number) => new Intl.NumberFormat("fr-BF").format(n) + " F";

export default function AdminRetraitsPage() {
  const [rows, setRows] = useState<Retrait[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/withdrawals");
    if (!res.ok) { setError("Chargement impossible"); return; }
    setRows(await res.json());
  };
  useEffect(() => { void load(); }, []);

  const decide = async (row: Retrait, statut: "valide" | "rejete") => {
    setError(""); setMessage(""); setBusy(row.id);
    const res = await fetch("/api/admin/withdrawals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, statut }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error ?? "Action impossible");
    else { setMessage(data.message ?? "Traitement effectué"); await load(); }
    setBusy(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-[#1A1730]">Retraits</h1>
        <p className="text-gray-500 mt-1">{rows.filter((r) => r.statut === "en_attente").length} demande(s) en attente</p>
      </div>
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm">{error}</div>}
      {message && <div className="bg-green-50 text-green-700 border border-green-200 rounded-xl p-3 text-sm">{message}</div>}
      <div className="card bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left p-3">Montant</th>
                <th className="text-left p-3">Destination</th>
                <th className="text-left p-3">Date</th>
                <th className="text-left p-3">Statut</th>
                <th className="text-left p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-gray-100">
                  <td className="p-3 font-bold text-[#1A1730]">
                    {fmt(r.montant_demande)}
                    {r.est_alerte_elevee && <span className="ml-2 text-xs text-red-600">⚠️ alerte</span>}
                    <div className="text-xs font-normal text-gray-500">frais {fmt(r.frais_deduits)}</div>
                  </td>
                  <td className="p-3">{r.moyen_paiement}<div className="text-xs text-gray-500">{r.numero_compte_mobile}</div></td>
                  <td className="p-3">{new Date(r.date_demande).toLocaleDateString("fr-BF")}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      r.statut === "en_attente" ? "bg-amber-100 text-amber-700" :
                      r.statut === "traite" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}>{r.statut}</span>
                  </td>
                  <td className="p-3">
                    {r.statut === "en_attente" ? (
                      <div className="flex gap-3">
                        <button disabled={busy === r.id} onClick={() => decide(r, "valide")} className="text-xs font-bold text-green-700 hover:underline disabled:opacity-50">✅ Payer</button>
                        <button disabled={busy === r.id} onClick={() => decide(r, "rejete")} className="text-xs font-bold text-red-700 hover:underline disabled:opacity-50">❌ Rejeter</button>
                      </div>
                    ) : (r.valide_par ? "traité" : "—")}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">Aucune demande</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
