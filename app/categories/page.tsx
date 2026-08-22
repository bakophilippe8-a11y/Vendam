import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";
import PublicHeader from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

// ─── Catégories Section ───────────────────────────────────────
function CategoriesSection() {
  return (
    <section id="categories" className="min-h-[calc(100vh-72px)] flex flex-col justify-center py-20 flex-1" style={{ background: "#FAFAF7" }}>
      <div className="container max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14 mt-4">
          <h1
            style={{ fontFamily: "var(--font-syne)", color: "#1A1730" }}
            className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight"
          >
            Trouvez ce que vous cherchez
          </h1>
          <p className="text-gray-500 text-base md:text-lg max-w-2xl mx-auto font-medium leading-relaxed">
            Des milliers de produits et de services locaux vous attendent, organisés par univers pour un shopping intuitif et rapide.
          </p>
        </div>

        <div className="category-grid">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/catalogue?categorie=${cat.id}`}
              className="category-card no-underline group p-6 hover:shadow-lg transition-all border border-gray-200/80 bg-white rounded-2xl"
            >
              <div className="icon group-hover:scale-110 transition-transform duration-200">{cat.emoji}</div>
              <div>
                <div className="name text-[#1A1730] font-extrabold text-base">{cat.nom}</div>
                <div className="text-xs text-gray-500 font-medium mt-1.5 leading-snug">{cat.description}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CategoriesPage() {
  return (
    <div style={{ background: "#FAFAF7" }} className="min-h-screen flex flex-col">
      <PublicHeader transparent={false} />
      <main className="flex-1 flex flex-col">
        <CategoriesSection />
      </main>
      <Footer />
    </div>
  );
}
