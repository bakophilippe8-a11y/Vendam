# Vendam

Marketplace e-commerce dédiée aux entrepreneurs du Burkina Faso et d'Afrique de l'Ouest. Les commerçants créent leur boutique, publient leurs produits et utilisent l'IA pour rédiger descriptions et contenus marketing. La plateforme gère également les abonnements Premium, l'affiliation, les retraits Mobile Money et un back-office d'administration.

## Stack

- **Next.js 16** (App Router) + **React 19**
- **TypeScript**, **Tailwind CSS 4**
- **Supabase** (auth, base de données PostgreSQL, RLS)
- **Google Gemini** (`@google/genai`) pour la génération de texte
- Passerelle de paiement Mobile Money / cartes via agrégateur (LigdiCash, FedaPay, Orange, Moov, Coris)

## Démarrage

```bash
npm install
cp .env.example .env.local
# renseigner les variables dans .env.local
npm run dev
```

Application disponible sur [http://localhost:3000](http://localhost:3000).

## Variables d'environnement

Voir `.env.example`. Les clés serveur (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `AGGREGATOR_API_KEY`, `AGGREGATOR_API_SECRET`, `AGGREGATOR_WEBHOOK_SECRET`) ne doivent **jamais** être préfixées `NEXT_PUBLIC_` et ne sont utilisées que dans des routes serveur.

## Base de données

Le schéma de référence est `supabase/schema.sql`. Pour une base existante, appliquer la migration `supabase/migrations/20261130_audit_fixes.sql` via le Supabase SQL Editor ou la CLI Supabase.

> ⚠️ Les tables administratives sont protégées par RLS : seuls les comptes présents dans la table `admins` peuvent y accéder. Ajouter un administrateur :
>
> ```sql
> INSERT INTO public.admins (utilisateur_id)
> SELECT id FROM public.utilisateurs WHERE email = 'admin@example.com';
> ```

## Scripts

| Commande | Description |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run start` | Serveur de production |
| `npm run lint` | ESLint |
| `npm test` | Tests unitaires (Vitest) |

## Back-office

Accessible sur **`/admin`** (réservé aux comptes présents dans `public.admins` ou `public.admin_roles`). Interface de traitement des vérifications KYC, des demandes de retrait, des litiges, des utilisateurs, des paramètres financiers et du journal d'audit. Toutes les actions passent par des routes serveur qui vérifient le rôle administrateur et écrivent dans le journal d'audit.

## Modèle économique

- Plan gratuit : **15 %** de commission par vente
- Plan Premium : **15 000 FCFA/mois**, **10 %** de commission
- Parrainage : bonus inscription et premières commandes (voir `lib/constants.ts`)

## Sécurité

Les appels à la passerelle de paiement et les actions d'administration sont effectués exclusivement côté serveur. Le statut Premium est lu depuis la base de données (`commercants.date_expiration_premium`), jamais depuis le navigateur.
