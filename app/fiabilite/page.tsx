import { Shield, CheckCircle, Star, MapPin } from "lucide-react";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

// ─── Confiance ───────────────────────────────────────────────
function TrustSection() {
  const items = [
    {
      icon: <Shield size={24} />,
      title: "Paiements sécurisés",
      desc: "Transactions 100% protégées via Orange Money, Moov Money, Ligdi Cash et cartes bancaires via notre passerelle certifiée.",
    },
    {
      icon: <CheckCircle size={24} />,
      title: "Boutiques vérifiées",
      desc: "Nos équipes contrôlent l'identité et le sérieux des commerçants pour vous garantir une expérience d'achat sereine.",
    },
    {
      icon: <Star size={24} />,
      title: "Avis authentiques",
      desc: "Uniquement des avis déposés par de véritables acheteurs ayant finalisé et réceptionné leur commande.",
    },
    {
      icon: <MapPin size={24} />,
      title: "Commerce local",
      desc: "Soutenez directement les entrepreneurs et commerçants talentueux de votre ville et de votre sous-région.",
    },
  ];

  return (
    <section className="min-h-[calc(100vh-72px)] flex flex-col justify-center py-20 flex-1" style={{ background: "#FAFAF7" }}>
      <div className="container max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14 flex flex-col items-center">
          <h1
            style={{ fontFamily: "var(--font-syne)", color: "#1A1730" }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-4 tracking-tight text-center"
          >
            Votre confiance, notre engagement
          </h1>
          <p className="text-gray-500 text-base md:text-lg max-w-2xl text-center font-medium">
            Un écosystème commercial bâti sur la transparence absolue et la protection des paiements.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item, i) => (
            <div
              key={i}
              className="p-6 rounded-2xl border border-gray-200/80 bg-white hover:shadow-md transition-all shadow-sm flex flex-col justify-between"
            >
              <div>
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                  style={{ background: "#FEF0EA", color: "#E8541A" }}
                >
                  {item.icon}
                </div>
                <h2
                  className="font-bold text-lg text-[#1A1730] mb-2"
                  style={{ fontFamily: "var(--font-syne)" }}
                >
                  {item.title}
                </h2>
                <p className="text-gray-500 text-sm leading-snug font-normal">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function FiabilitePage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1 flex flex-col">
        <TrustSection />
      </main>
      <Footer />
    </div>
  );
}
