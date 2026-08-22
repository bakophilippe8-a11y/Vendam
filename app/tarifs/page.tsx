import Link from "next/link";
import { CheckCircle } from "lucide-react";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

function PricingSection() {
  const plans = [
    {
      name: "Gratuit",
      price: "0",
      desc: "Pour démarrer sans aucun risque",
      features: [
        "Jusqu'à 15 articles dans le catalogue",
        "Vitrine boutique en ligne officielle",
        "Génération IA de descriptions (5/mois)",
        "Commandes et clients illimitées",
        "Paiement Mobile Money sécurisé",
        "Commission de service de 15% par vente",
      ],
      cta: "Commencer gratuitement",
      ctaClass: "btn-ghost border-2 border-gray-300 hover:border-[#1A1730] font-bold",
      popular: false,
    },
    {
      name: "Premium",
      price: "15 000",
      unit: "FCFA/mois",
      desc: "Pour les commerçants pro & ambitieux",
      features: [
        "Catalogue produits illimité",
        "Mise en avant prioritaire sur le catalogue",
        "Badge officiel ✓ Commerçant Premium",
        "Génération IA descriptions illimitées",
        "Régie Pubs IA & génération de visuels",
        "Export et synchronisation WhatsApp & Facebook",
        "Tableau de bord financier approfondi",
        "Commission de service réduite (10%)",
      ],
      cta: "Passer Premium",
      ctaClass: "btn-primary font-black shadow-lg",
      popular: true,
    },
  ];

  return (
    <section className="min-h-[calc(100vh-72px)] flex flex-col justify-center pt-16 pb-28 flex-1" style={{ background: "#FAFAF7" }}>
      <div className="container max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14 flex flex-col items-center">
          <h1
            style={{ fontFamily: "var(--font-syne)", color: "#1A1730" }}
            className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight text-center"
          >
            Choisissez l&apos;offre de votre succès
          </h1>
          <p className="text-gray-500 text-base md:text-lg max-w-3xl text-center font-medium">
            Débutez gratuitement ou optez immédiatement pour notre offre Premium à <span className="whitespace-nowrap">15 000 FCFA/mois</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`p-8 md:p-10 border-2 rounded-3xl bg-white flex flex-col justify-between h-full transition-all ${
                plan.popular
                  ? "border-[#E8541A] shadow-lg"
                  : "border-gray-200/90 shadow-sm"
              }`}
            >
              <div>
                {/* Badge Recommandé élégamment intégré au-dessus du titre */}
                {plan.popular ? (
                  <div className="mb-3">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-orange-100 text-[#E8541A] border border-orange-200/80 uppercase tracking-wider">
                      ★ Recommandé par les marchands
                    </span>
                  </div>
                ) : (
                  <div className="mb-3 opacity-0 text-xs py-1 select-none pointer-events-none">
                    &nbsp;
                  </div>
                )}

                <div className="mb-6 pb-6 border-b border-gray-100">
                  <h2
                    className="text-2xl font-extrabold text-[#1A1730] mb-1"
                    style={{ fontFamily: "var(--font-syne)" }}
                  >
                    {plan.name}
                  </h2>
                  <p className="text-gray-500 font-medium text-sm">{plan.desc}</p>
                  <div className="flex items-baseline gap-2 mt-5">
                    <span
                      className="text-4xl md:text-5xl font-black text-[#1A1730] tracking-tight"
                      style={{ fontFamily: "var(--font-syne)" }}
                    >
                      {plan.price}
                    </span>
                    {plan.unit && (
                      <span className="text-gray-500 font-bold text-sm">
                        {plan.unit}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="space-y-3.5 mb-8">
                  {plan.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-center gap-3 text-sm text-[#1A1730] font-medium leading-snug"
                    >
                      <CheckCircle
                        size={18}
                        className="text-green-600 flex-shrink-0"
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/register?type=commercant"
                className={`btn ${plan.ctaClass} w-full justify-center py-3.5 text-base active:scale-95 transition-all no-underline mt-auto`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function TarifsPage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1 flex flex-col">
        <PricingSection />
      </main>
      <Footer />
    </div>
  );
}
