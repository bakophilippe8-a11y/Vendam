"use client";

import Link from "next/link";
import { Store } from "lucide-react";

export default function Footer() {
  return (
    <footer
      className="border-t w-full mt-auto"
      style={{ background: "#1F2421", borderColor: "#E0DDD5" }}
    >
      <div
        className="grid grid-cols-1 md:grid-cols-4 mx-auto"
        style={{
          gap: "24px",
          paddingLeft: "16px",
          paddingRight: "16px",
          paddingTop: "32px",
          paddingBottom: "32px",
          maxWidth: "1280px",
        }}
      >
        {/* Colonne marque */}
        <div className="md:col-span-1 mb-8 md:mb-0">
          <div className="flex items-center gap-2 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ background: "#D9722C" }}
            >
              <Store size={20} color="#F0EFE9" />
            </div>
            <span
              className="font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "#F0EFE9",
                fontSize: "32px",
                lineHeight: "40px",
              }}
            >
              Vendam
            </span>
          </div>
          <p
            className="opacity-80"
            style={{
              fontFamily: "var(--font-jakarta)",
              color: "#F0EFE9",
              fontSize: "16px",
              lineHeight: "24px",
              fontWeight: 400,
            }}
          >
            La marketplace de confiance des entrepreneurs africains. Propulsons
            le commerce en ligne au Burkina Faso.
          </p>
        </div>

        {/* Colonnes de liens */}
        {[
          {
            title: "Commerçants",
            links: [
              { href: "/register?type=commercant", label: "Ouvrir ma boutique" },
              { href: "/login", label: "Se connecter" },
              { href: "/tarifs", label: "Offre Premium" },
              { href: "/dashboard", label: "Mon espace de gestion" },
            ],
          },
          {
            title: "Acheteurs",
            links: [
              { href: "/catalogue", label: "Explorer les vitrines" },
              { href: "/panier", label: "Mon panier" },
              { href: "/client/profil", label: "Suivi & Séquestre" },
              { href: "/categories", label: "Catégories" },
            ],
          },
          {
            title: "Légal",
            links: [
              { href: "/cgu", label: "Conditions générales" },
              { href: "/confidentialite", label: "Vie privée" },
              { href: "/mentions-legales", label: "Mentions légales" },
              { href: "#", label: "Paiements sécurisés" },
            ],
          },
        ].map((col) => (
          <div key={col.title} className="flex flex-col gap-4">
            <h3
              className="font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "#D9722C",
                fontSize: "24px",
                lineHeight: "32px",
                fontWeight: 600,
              }}
            >
              {col.title}
            </h3>
            <ul className="flex flex-col gap-2">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="opacity-80 no-underline transition-colors duration-200 hover:text-[#D9722C]"
                    style={{
                      fontFamily: "var(--font-jakarta)",
                      color: "#F0EFE9",
                      fontSize: "14px",
                      lineHeight: "20px",
                      letterSpacing: "0.01em",
                      fontWeight: 600,
                    }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Barre de bas de footer */}
      <div
        className="mx-auto w-full text-center md:text-left"
        style={{
          borderTop: "1px solid rgba(224,221,213,0.2)",
        }}
      >
        <div
          className="mx-auto"
          style={{
            maxWidth: "1280px",
            paddingLeft: "16px",
            paddingRight: "16px",
            paddingTop: "24px",
            paddingBottom: "24px",
          }}
        >
          <p
            className="opacity-60"
            style={{
              fontFamily: "var(--font-jakarta)",
              color: "#F0EFE9",
              fontSize: "12px",
              lineHeight: "16px",
              fontWeight: 500,
            }}
          >
            © 2026 Vendam. Tous droits réservés. Conçu au Burkina Faso.
          </p>
        </div>
      </div>
    </footer>
  );
}