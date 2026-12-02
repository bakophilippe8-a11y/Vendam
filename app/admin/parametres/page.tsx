"use client";

import { useEffect, useState } from "react";

type Settings = {
  seuil_retrait_min: number;
  seuil_alerte_retrait: number;
  seuil_frais_retrait: number;
  taux_frais_retrait: number;
  regles_confiance_auto: boolean;
};

export default function AdminParametresPage() {
  const [values, setValues] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/settings");
      if (!res.ok) { setError("Chargement impossible"); return; }
      setValues(await res.json());
    })();
  }, []);

  const save = async () => {
    if (!values) return;
    setSaving(true); setError(""); setMessage("");
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error ?? "Enregistrement impossible");
    else setMessage("Paramètres enregistrés et tracés dans le journal d'audit.");
    setSaving(false);
  };

  if (!values) return <div className="text-gray-500">Chargement…</div>;

  const fields: { key: keyof Omit<Settings, "regles_confiance_auto">; label: string; suffix: string }[] = [
    { key: "seuil_retrait_min", label: "Retrait minimum", suffix: "FCFA" },
    { key: "seuil_alerte_retrait", label: "Seuil d'alerte", suffix: "FCFA" },
    { key: "seuil_frais_retrait", label: "Seuil d'application des frais", suffix: "FCFA" },
    { key: "taux_frais_retrait", label: "Taux de frais", suffix: "%" },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-black text-[#1A1730]">Paramètres</h1>
        <p className="text-gray-500 mt-1">Règles financières et de confiance</p>
      </div>
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm">{error}</div>}
      {message && <div className="bg-green-50 text-green-700 border border-green-200 rounded-xl p-3 text-sm">{message}</div>}
      <div className="card bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
        {fields.map(({ key, label, suffix }) => (
          <label key={key} className="block">
            <span className="text-sm font-bold text-[#1A1730]">{label}</span>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                min="0"
                value={values[key]}
                onChange={(e) => setValues((v) => v ? { ...v, [key]: Number(e.target.value) } : v)}
                className="form-input"
              />
              <span className="text-sm text-gray-500">{suffix}</span>
            </div>
          </label>
        ))}
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={values.regles_confiance_auto}
            onChange={(e) => setValues((v) => v ? { ...v, regles_confiance_auto: e.target.checked } : v)}
            className="w-5 h-5 accent-orange-600"
          />
          <span className="text-sm font-bold text-[#1A1730]">Validation automatique des vendeurs établis</span>
        </label>
        <button
          onClick={save}
          disabled={saving}
          className="btn btn-primary px-6 py-3 rounded-xl font-bold disabled:opacity-50"
        >{saving ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </div>
  );
}
