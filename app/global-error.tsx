"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#FAFAF7", color: "#1A1730", margin: 0 }}>
        <div style={{ maxWidth: 520, margin: "15vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24 }}>Vendam est momentanément indisponible</h1>
          <p style={{ color: "#6B7280" }}>Une erreur critique est survenue. Vos données restent intactes.</p>
          <button
            onClick={reset}
            style={{ marginTop: 16, padding: "12px 24px", border: 0, borderRadius: 12, background: "#E8541A", color: "white", fontWeight: 700, cursor: "pointer" }}
          >
            Réessayer
          </button>
        </div>
      </body>
    </html>
  );
}
