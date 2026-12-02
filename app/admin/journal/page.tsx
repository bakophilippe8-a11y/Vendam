"use client";

import { useEffect, useState } from "react";

type Log = {
  id: string;
  admin_username: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  timestamp: string;
};

export default function AdminAuditPage() {
  const [rows, setRows] = useState<Log[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/audit");
      if (!res.ok) { setError("Chargement impossible"); return; }
      setRows(await res.json());
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-[#1A1730]">Journal d'audit</h1>
        <p className="text-gray-500 mt-1">100 dernières actions administratives</p>
      </div>
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm">{error}</div>}
      <div className="card bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left p-3">Date</th>
                <th className="text-left p-3">Administrateur</th>
                <th className="text-left p-3">Action</th>
                <th className="text-left p-3">Cible</th>
                <th className="text-left p-3">Détails</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id} className="border-t border-gray-100 align-top">
                  <td className="p-3 whitespace-nowrap text-xs text-gray-500">{new Date(l.timestamp).toLocaleString("fr-BF")}</td>
                  <td className="p-3 font-semibold">{l.admin_username}</td>
                  <td className="p-3"><span className="px-2 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-700">{l.action}</span></td>
                  <td className="p-3 text-xs">{l.target_type} · {l.target_id}</td>
                  <td className="p-3 text-xs text-gray-600">{l.details}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">Aucune action enregistrée</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
