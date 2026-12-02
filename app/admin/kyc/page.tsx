"use client";

import { useEffect, useState } from "react";

type Doc = {
  id: string;
  commercant_id: string;
  type_document: string;
  fichiers_urls: string[] | null;
  statut: string;
  motif_rejet?: string | null;
  date_soumission: string;
  commercants?: { nom_prenom?: string; nom_entreprise?: string; utilisateur_id?: string } | null;
};

export default function AdminKycPage() {
  const [rows, setRows] = useState<Doc[]>([]);
  const [error, setError] = useState("");
  const [motif, setMotif] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/kyc");
    if (!res.ok) { setError("Chargement impossible"); return; }
    setRows(await res.json());
  };
  useEffect(() => { void load(); }, []);

  const decide = async (doc: Doc, statut: "valide" | "rejete") => {
    setBusy(doc.id);
    const res = await fetch("/api/admin/kyc", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: doc.id, statut, motif_rejet: motif[doc.id] ?? "" }),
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
        <h1 className="text-3xl font-black text-[#1A1730]">Vérifications KYC</h1>
        <p className="text-gray-500 mt-1">{rows.filter((d) => d.statut === "en_attente").length} dossier(s) en attente</p>
      </div>
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm">{error}</div>}
      <div className="space-y-4">
        {rows.map((doc) => (
          <div key={doc.id} className="card bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-[#1A1730]">
                  {doc.commercants?.nom_entreprise || doc.commercants?.nom_prenom || "Commerçant"}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {doc.type_document} · soumis le {new Date(doc.date_soumission).toLocaleDateString("fr-BF")}
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                doc.statut === "en_attente" ? "bg-amber-100 text-amber-700" :
                doc.statut === "valide" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              }`}>{doc.statut}</span>
            </div>
            {(doc.fichiers_urls ?? []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {doc.fichiers_urls!.map((url, i) => (
                  <a key={i} href={url} target="_blank" rel="noreferrer" className="text-xs text-orange-600 font-bold hover:underline">
                    📎 Document {i + 1}
                  </a>
                ))}
              </div>
            )}
            {doc.statut === "en_attente" && (
              <div className="flex flex-wrap gap-3 items-center">
                <input
                  value={motif[doc.id] ?? ""}
                  onChange={(e) => setMotif((m) => ({ ...m, [doc.id]: e.target.value }))}
                  placeholder="Motif de rejet (optionnel)"
                  className="form-input flex-1 min-w-52"
                />
                <button
                  disabled={busy === doc.id}
                  onClick={() => decide(doc, "valide")}
                  className="btn btn-primary px-5 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
                >✅ Valider</button>
                <button
                  disabled={busy === doc.id}
                  onClick={() => decide(doc, "rejete")}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50"
                >❌ Rejeter</button>
              </div>
            )}
          </div>
        ))}
        {rows.length === 0 && <div className="card bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">Aucun dossier soumis</div>}
      </div>
    </div>
  );
}
