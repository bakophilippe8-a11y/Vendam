"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Erreur Vendam:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAF7] p-6">
      <div className="max-w-lg w-full card bg-white border border-gray-200 rounded-3xl p-10 text-center space-y-5">
        <div className="text-5xl">🧰</div>
        <h1 className="text-2xl font-black text-[#1A1730]">Une erreur est survenue</h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          La page n&apos;a pas pu être affichée. Vos données sont intactes — vous pouvez réessayer ou revenir à l&apos;accueil.
        </p>
        {error.digest && <p className="text-xs font-mono text-gray-400">Référence : {error.digest}</p>}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={reset} className="btn btn-primary px-6 py-3 rounded-xl font-bold">Réessayer</button>
          <Link href="/" className="btn btn-ghost px-6 py-3 rounded-xl font-bold no-underline">Retour à l&apos;accueil</Link>
        </div>
      </div>
    </div>
  );
}
