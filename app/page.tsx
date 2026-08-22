import Link from "next/link";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

// ─── SVG Motif décoratif (ondulations fines) ────────────────
function DecorativeLines() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        {/* Lignes ondulées fines */}
        <pattern id="wave-lines" x="0" y="0" width="120" height="120" patternUnits="userSpaceOnUse">
          <path
            d="M0 30 Q30 10 60 30 Q90 50 120 30"
            fill="none"
            stroke="#D9722C"
            strokeWidth="0.6"
            opacity="0.12"
          />
          <path
            d="M0 60 Q30 40 60 60 Q90 80 120 60"
            fill="none"
            stroke="#D9722C"
            strokeWidth="0.6"
            opacity="0.08"
          />
          <path
            d="M0 90 Q30 70 60 90 Q90 110 120 90"
            fill="none"
            stroke="#D9722C"
            strokeWidth="0.6"
            opacity="0.06"
          />
        </pattern>

        {/* Grille de points très fins */}
        <pattern id="dot-grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.8" fill="#C4621A" opacity="0.12" />
        </pattern>
      </defs>

      {/* Couche ondulations */}
      <rect width="100%" height="100%" fill="url(#wave-lines)" />

      {/* Couche points — uniquement dans les coins, pas au centre */}
      <rect x="0" y="0" width="30%" height="100%" fill="url(#dot-grid)" opacity="0.5" />
      <rect x="70%" y="0" width="30%" height="100%" fill="url(#dot-grid)" opacity="0.5" />

      {/* Arc décoratif droit — très subtil */}
      <path
        d="M 110% 50% A 55% 55% 0 0 0 55% -10%"
        fill="none"
        stroke="#E8541A"
        strokeWidth="1"
        opacity="0.07"
        vectorEffect="non-scaling-stroke"
      />

      {/* Arc décoratif gauche */}
      <path
        d="M -10% 50% A 55% 55% 0 0 1 45% 110%"
        fill="none"
        stroke="#E8541A"
        strokeWidth="1"
        opacity="0.07"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

// ─── Hero Section ─────────────────────────────────────────────
function HeroSection() {
  return (
    <section
      className="relative min-h-[calc(100vh-72px)] flex flex-col items-center justify-center overflow-hidden py-12 px-5 sm:px-4"
      style={{ background: "#FAFAF7" }}
    >
      {/* Arrière-plan décoratif */}
      <DecorativeLines />

      {/* Tache lumineuse très douce — orange, coin sup. droit */}
      <div
        className="absolute top-0 right-0 w-[500px] h-[500px] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at top right, rgba(217,114,44,0.08) 0%, transparent 65%)",
        }}
      />
      {/* Tache lumineuse — bas gauche */}
      <div
        className="absolute bottom-0 left-0 w-[400px] h-[400px] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at bottom left, rgba(245,166,35,0.07) 0%, transparent 65%)",
        }}
      />

      {/* Contenu principal */}
      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center text-center mx-auto">
        {/* Titre H1 */}
        <h1
          style={{ fontFamily: "var(--font-syne)", color: "#1A1730" }}
          className="text-3xl sm:text-5xl md:text-6xl lg:text-[68px] font-extrabold mb-6 leading-[1.15] tracking-tight text-center"
        >
          Vendez en ligne,{" "}
          <span
            style={{
              background: "linear-gradient(135deg, #D9722C 0%, #E8541A 50%, #F5A623 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            touchez l'Afrique.
          </span>
        </h1>

        {/* Description */}
        <p
          className="text-base sm:text-xl leading-relaxed mb-10 max-w-2xl text-center"
          style={{ color: "#4B5563" }}
        >
          Vendam connecte les entrepreneurs locaux du Burkina Faso à leurs clients.
          Créez votre boutique en quelques minutes, utilisez l'IA pour vos descriptions et publicités.
        </p>

        {/* Boutons Se connecter / S'inscrire — visibles uniquement sur mobile */}
        <div className="flex flex-col gap-3 w-full md:hidden">
          <Link href="/register" className="btn btn-primary btn-lg w-full active:scale-[0.96] transition-transform">
            S'inscrire
          </Link>
          <Link
            href="/login"
            className="btn btn-ghost btn-lg w-full active:scale-[0.96] transition-transform"
            style={{ borderColor: "#B8BFC9", borderWidth: "1.5px" }}
          >
            Se connecter
          </Link>
        </div>

      </div>

      {/* Trait horizontal décoratif bas de page */}
      <div
        className="absolute bottom-0 left-0 right-0 h-px pointer-events-none"
        style={{ background: "linear-gradient(90deg, transparent, rgba(217,114,44,0.2) 30%, rgba(217,114,44,0.2) 70%, transparent)" }}
      />
    </section>
  );
}

// ─── Page principale ─────────────────────────────────────────
export default function HomePage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1">
        <HeroSection />
      </main>
      <Footer />
    </div>
  );
}
