# Vendam

**Marketplace e-commerce pour les entrepreneurs africains**, principalement au Burkina Faso et en Afrique de l'Ouest.

Les commerçants peuvent créer une boutique, gérer leurs produits, recevoir des commandes, vérifier leur identité KYC, faire du marketing, publier des vidéos courtes, gérer les retraits et accéder à un back-office. Les clients peuvent découvrir des boutiques, rechercher des produits, acheter et contacter les commerçants.

## Stack

- Next.js 16 App Router + React 19 + TypeScript
- Tailwind CSS 4
- Supabase Auth + PostgreSQL + RLS
- Google Gemini pour la génération de contenu marketing
- Supabase pour les données

> **Important :** certaines parties paiement/marketing/admin restent en simulation ou démo. Voir le code et les règles métier avant production. Paiements réels, webhooks, RLS admin et tests nécessitent une validation dédiée.

## Développement

```bash
npm install
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

Scripts :

```bash
npm run dev
npm run build
npm run start
npm run lint
```

Pas de script `test` dans `package.json`.

## Configuration

Ne committe pas de secrets. `.env*` est ignoré. Configurer au minimum selon les fonctionnalités utilisées :

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- paiement/marketing selon intégrations réelles ; voir `lib/payment/aggregator.ts`, `.env`/`.env.local` local

## Base de données

Appliquer `supabase/schema.sql`, puis les migrations/compléments du dossier `supabase/` dans l'ordre voulu. **Valider les RLS Supabase** avant production.

## Agent

Ce projet contient `AGENTS.md` : lire la doc Next.js 16 dans `node_modules/next/dist/docs/` avant d'écrire du code et respecter les dépréciations.

## Règles métier

Voir `regles_de_gestion_vendam.html` et `Regles_de_Gestion_VENDAM_Suite_Executive.pdf`. Le script `generate-pdf.js` régénère le PDF des règles depuis le HTML avec Microsoft Edge + Puppeteer Core.
