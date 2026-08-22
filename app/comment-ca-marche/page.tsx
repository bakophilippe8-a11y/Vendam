import Link from "next/link";
import { Store, ShoppingBag, Zap, BarChart3, ChevronRight } from "lucide-react";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

function HowItWorksSection() {
  const stepsCommercant = [
    {
      icon: <Store size={24} />,
      title: "Créez votre boutique",
      desc: "Configurez votre vitrine en quelques clics avec votre logo et vos informations.",
    },
    {
      icon: <ShoppingBag size={24} />,
      title: "Ajoutez vos produits",
      desc: "Publiez vos articles avec leurs prix et laissez l'IA rédiger vos fiches.",
    },
    {
      icon: <Zap size={24} />,
      title: "Lancez vos pubs IA",
      desc: "Générez des visuels vendeurs et partagez-les directement sur vos réseaux.",
    },
    {
      icon: <BarChart3 size={24} />,
      title: "Suivez vos ventes",
      desc: "Gérez vos commandes et recevez vos paiements en toute sécurité.",
    },
  ];

  return (
    <section className="min-h-[calc(100vh-72px)] flex flex-col justify-center py-20 flex-1" style={{ background: "#FAFAF7" }}>
      <div className="container max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14">
          <h1
            style={{ fontFamily: "var(--font-syne)", color: "#1A1730" }}
            className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight"
          >
            Comment ça marche ?
          </h1>
          <p className="text-gray-500 text-base md:text-lg max-w-xl mx-auto font-medium">
            4 étapes simples pour lancer votre activité et vendre en ligne dès aujourd'hui.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stepsCommercant.map((step, i) => (
            <div key={i} className="relative">
              <div className="p-6 h-full bg-white border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow rounded-2xl flex flex-col justify-between">
                <div>
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                    style={{ background: "#FEF0EA", color: "#E8541A" }}
                  >
                    {step.icon}
                  </div>
                  <div
                    className="text-3xl font-black text-gray-200 absolute top-5 right-6 select-none pointer-events-none"
                    style={{ fontFamily: "var(--font-syne)" }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <h2
                    className="font-bold text-lg text-[#1A1730] mb-2"
                    style={{ fontFamily: "var(--font-syne)" }}
                  >
                    {step.title}
                  </h2>
                  <p className="text-gray-500 text-sm leading-snug font-normal">
                    {step.desc}
                  </p>
                </div>
              </div>
              {i < stepsCommercant.length - 1 && (
                <div className="hidden lg:flex absolute top-1/2 -right-3 -translate-y-1/2 z-10 bg-white rounded-full p-1 border border-gray-200 shadow-sm">
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CommentCaMarchePage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1 flex flex-col">
        <HowItWorksSection />
      </main>
      <Footer />
    </div>
  );
}
