
-- ============================================================
-- VENDAM — Schema PostgreSQL complet
-- ============================================================

-- Extension pour la recherche full-text en français
CREATE EXTENSION IF NOT EXISTS unaccent;

-- ============================================================
-- UTILISATEURS (profil étendu lié à auth.users de Supabase)
-- ============================================================
CREATE TABLE IF NOT EXISTS utilisateurs (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  nom_complet TEXT,
  telephone TEXT,
  ville TEXT,
  pays TEXT DEFAULT 'Burkina Faso',
  photo_profil TEXT,
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'commercant', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- COMMERÇANTS (extension du profil utilisateur)
-- ============================================================
CREATE TABLE IF NOT EXISTS commercants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id UUID REFERENCES utilisateurs(id) ON DELETE CASCADE UNIQUE NOT NULL,
  type_commercant TEXT NOT NULL DEFAULT 'solo' CHECK (type_commercant IN ('solo', 'entreprise')),
  nom_prenom TEXT,          -- pour solo
  nom_entreprise TEXT,      -- pour entreprise
  rccm TEXT,                -- numéro registre commerce
  ifu TEXT,                 -- numéro fiscal
  type_abonnement TEXT NOT NULL DEFAULT 'gratuit' CHECK (type_abonnement IN ('gratuit', 'premium')),
  date_expiration_premium TIMESTAMPTZ,
  kyc_verifie BOOLEAN DEFAULT FALSE,
  document_kyc_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- BOUTIQUES
-- ============================================================
CREATE TABLE IF NOT EXISTS boutiques (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commercant_id UUID REFERENCES commercants(id) ON DELETE CASCADE NOT NULL,
  nom TEXT NOT NULL,
  slug TEXT UNIQUE,
  logo_url TEXT,
  banniere_url TEXT,
  description TEXT,
  categorie TEXT NOT NULL CHECK (categorie IN (
    'cosmetique & beaute',
    'technologie & electronique',
    'instruments_gadgets',
    'restauration_food',
    'mode & vetements',
    'maison & decoration',
    'location de voiture',
    'autre'
  )),
  adresse TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  zone_livraison TEXT,
  est_active BOOLEAN DEFAULT TRUE,
  est_verifiee BOOLEAN DEFAULT FALSE,
  note_moyenne DECIMAL(3, 2) DEFAULT 0,
  nombre_avis INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- GALERIE BOUTIQUE (photos libres de la boutique)
-- ============================================================
CREATE TABLE IF NOT EXISTS galerie_boutique (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id UUID REFERENCES boutiques(id) ON DELETE CASCADE NOT NULL,
  url_photo TEXT NOT NULL,
  legende TEXT,
  date_ajout TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PRODUITS
-- ============================================================
CREATE TABLE IF NOT EXISTS produits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id UUID REFERENCES boutiques(id) ON DELETE CASCADE NOT NULL,
  titre TEXT NOT NULL,
  description TEXT,
  photos TEXT[] DEFAULT '{}',
  prix DECIMAL(12, 0) NOT NULL,         -- en FCFA
  prix_promo DECIMAL(12, 0),
  date_debut_promo TIMESTAMPTZ,
  date_fin_promo TIMESTAMPTZ,
  stock INTEGER DEFAULT 0,
  variantes JSONB DEFAULT '{}',          -- {tailles: [...], couleurs: [...]}
  categorie TEXT,
  est_actif BOOLEAN DEFAULT TRUE,
  note_moyenne DECIMAL(3, 2) DEFAULT 0,
  nombre_avis INTEGER DEFAULT 0,
  -- Vecteur full-text search (français)
  search_vector TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('french', coalesce(titre, '') || ' ' || coalesce(description, ''))
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour la recherche full-text
CREATE INDEX IF NOT EXISTS produits_search_idx ON produits USING GIN(search_vector);
-- Index pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS produits_boutique_idx ON produits(boutique_id);
CREATE INDEX IF NOT EXISTS produits_actif_idx ON produits(est_actif);
CREATE INDEX IF NOT EXISTS produits_prix_idx ON produits(prix);

-- ============================================================
-- COMMANDES
-- ============================================================
CREATE TABLE IF NOT EXISTS commandes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES utilisateurs(id) NOT NULL,
  statut TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN (
    'en_attente', 'confirmee', 'en_preparation', 'expediee', 'livree', 'annulee', 'remboursee'
  )),
  statut_paiement TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut_paiement IN (
    'en_attente', 'bloque_escrow', 'libere', 'litige', 'rembourse'
  )),
  montant_total DECIMAL(12, 0) NOT NULL,
  commission_vendam DECIMAL(12, 0) NOT NULL,
  adresse_livraison TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- LIGNES DE COMMANDE
-- ============================================================
CREATE TABLE IF NOT EXISTS commande_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id UUID REFERENCES commandes(id) ON DELETE CASCADE NOT NULL,
  produit_id UUID REFERENCES produits(id) NOT NULL,
  boutique_id UUID REFERENCES boutiques(id) NOT NULL,
  quantite INTEGER NOT NULL DEFAULT 1,
  prix_unitaire DECIMAL(12, 0) NOT NULL,
  montant_commercant DECIMAL(12, 0) NOT NULL,  -- 90% du prix
  variante_choisie JSONB DEFAULT '{}'
);

-- ============================================================
-- TRANSACTIONS PAIEMENT
-- ============================================================
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id UUID REFERENCES commandes(id) NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('cinetpay', 'paydunya', 'test')),
  reference_externe TEXT,
  statut TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'complete', 'echoue', 'rembourse')),
  montant DECIMAL(12, 0) NOT NULL,
  devise TEXT DEFAULT 'XOF',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- AVIS ET NOTES
-- ============================================================
CREATE TABLE IF NOT EXISTS avis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES utilisateurs(id) NOT NULL,
  boutique_id UUID REFERENCES boutiques(id),
  produit_id UUID REFERENCES produits(id),
  note INTEGER NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT avis_target CHECK (boutique_id IS NOT NULL OR produit_id IS NOT NULL)
);

-- Avis : lecture publique, insertion réservée aux acheteurs livrés et vérifiés.
ALTER TABLE avis ENABLE ROW LEVEL SECURITY;
CREATE POLICY "avis_select_public" ON avis FOR SELECT USING (TRUE);
CREATE POLICY "avis_insert_verified_buyer" ON avis
  FOR INSERT WITH CHECK (
    client_id = auth.uid()
    AND produit_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM commande_items ci
      JOIN commandes c ON c.id = ci.commande_id
      WHERE ci.produit_id = avis.produit_id
        AND c.client_id = auth.uid()
        AND c.statut = 'livree'
    )
  );

-- ============================================================
-- MESSAGERIE INTERNE
-- ============================================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediteur_id UUID REFERENCES utilisateurs(id) NOT NULL,
  destinataire_id UUID REFERENCES utilisateurs(id) NOT NULL,
  boutique_id UUID REFERENCES boutiques(id),
  contenu TEXT NOT NULL,
  lu BOOLEAN DEFAULT FALSE,
  date_envoi TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CAMPAGNES MARKETING IA
-- ============================================================
CREATE TABLE IF NOT EXISTS campagnes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id UUID REFERENCES boutiques(id) ON DELETE CASCADE NOT NULL,
  produit_id UUID REFERENCES produits(id),
  type TEXT NOT NULL CHECK (type IN ('affiche', 'video', 'post_texte')),
  plateforme TEXT CHECK (plateforme IN ('whatsapp', 'facebook', 'tiktok', 'instagram')),
  contenu_texte TEXT,
  contenu_url TEXT,
  statut TEXT DEFAULT 'brouillon' CHECK (statut IN ('brouillon', 'publie', 'erreur')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- RETRAITS (Demandes de retrait vers Mobile Money)
-- ============================================================
CREATE TABLE IF NOT EXISTS retraits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commercant_id UUID REFERENCES commercants(id) ON DELETE CASCADE NOT NULL,
  montant DECIMAL(12, 0) NOT NULL,
  frais DECIMAL(12, 0) DEFAULT 0,
  type_retrait TEXT NOT NULL DEFAULT 'standard' CHECK (type_retrait IN ('standard', 'express')),
  statut TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'traite', 'rejete')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- AFFILIATION
-- ============================================================
CREATE TABLE IF NOT EXISTS liens_affiliation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affilie_id UUID REFERENCES utilisateurs(id) ON DELETE CASCADE NOT NULL,
  produit_id UUID REFERENCES produits(id) ON DELETE CASCADE NOT NULL,
  code_unique TEXT UNIQUE NOT NULL,
  commission_pourcentage DECIMAL(5, 2) DEFAULT 5.0,
  clics INTEGER DEFAULT 0,
  ventes INTEGER DEFAULT 0,
  revenus_generes DECIMAL(12, 0) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Activer RLS sur toutes les tables sensibles
ALTER TABLE utilisateurs ENABLE ROW LEVEL SECURITY;
ALTER TABLE commercants ENABLE ROW LEVEL SECURITY;
ALTER TABLE boutiques ENABLE ROW LEVEL SECURITY;
ALTER TABLE produits ENABLE ROW LEVEL SECURITY;
ALTER TABLE commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Utilisateurs : lecture de son propre profil
CREATE POLICY "utilisateurs_select_own" ON utilisateurs
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "utilisateurs_update_own" ON utilisateurs
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "utilisateurs_insert_own" ON utilisateurs
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Commerçants : lecture publique, écriture par le propriétaire
CREATE POLICY "commercants_select_public" ON commercants
  FOR SELECT USING (TRUE);
CREATE POLICY "commercants_insert_own" ON commercants
  FOR INSERT WITH CHECK (utilisateur_id = auth.uid());
CREATE POLICY "commercants_update_own" ON commercants
  FOR UPDATE USING (utilisateur_id = auth.uid());
CREATE POLICY "commercants_delete_own" ON commercants
  FOR DELETE USING (utilisateur_id = auth.uid());

-- Boutiques : lecture publique, écriture par le commerçant propriétaire
CREATE POLICY "boutiques_select_public" ON boutiques
  FOR SELECT USING (est_active = TRUE);
CREATE POLICY "boutiques_manage_own" ON boutiques
  FOR ALL USING (
    commercant_id IN (
      SELECT id FROM commercants WHERE utilisateur_id = auth.uid()
    )
  );

-- Produits : lecture publique, écriture par le commerçant propriétaire
CREATE POLICY "produits_select_public" ON produits
  FOR SELECT USING (est_actif = TRUE);
CREATE POLICY "produits_manage_own" ON produits
  FOR ALL USING (
    boutique_id IN (
      SELECT b.id FROM boutiques b
      JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );

-- Commandes : insertion par le client, lecture par le client ou le commerçant concerné
CREATE POLICY "commandes_insert_own" ON commandes
  FOR INSERT WITH CHECK (client_id = auth.uid());
CREATE POLICY "commandes_select_own" ON commandes
  FOR SELECT USING (client_id = auth.uid());
CREATE POLICY "commandes_select_merchant" ON commandes
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM commande_items ci
      JOIN boutiques b ON b.id = ci.boutique_id
      JOIN commercants c ON c.id = b.commercant_id
      WHERE ci.commande_id = commandes.id
        AND c.utilisateur_id = auth.uid()
    )
  );
-- Le commerçant peut mettre à jour les commandes qui le concernent (ex. statut).
-- En production, préférer une route serveur/service_role pour restreindre les colonnes modifiables.
CREATE POLICY "commandes_update_merchant" ON commandes
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM commande_items ci
      JOIN boutiques b ON b.id = ci.boutique_id
      JOIN commercants c ON c.id = b.commercant_id
      WHERE ci.commande_id = commandes.id
        AND c.utilisateur_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1
      FROM commande_items ci
      JOIN boutiques b ON b.id = ci.boutique_id
      JOIN commercants c ON c.id = b.commercant_id
      WHERE ci.commande_id = commandes.id
        AND c.utilisateur_id = auth.uid()
    )
  );

-- Lignes de commande : RLS activée.
ALTER TABLE commande_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "commande_items_insert_own_order" ON commande_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM commandes c
      WHERE c.id = commande_id AND c.client_id = auth.uid()
    )
  );
CREATE POLICY "commande_items_select_own_order" ON commande_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM commandes c
      WHERE c.id = commande_id AND c.client_id = auth.uid()
    )
  );
CREATE POLICY "commande_items_select_merchant" ON commande_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM boutiques b
      JOIN commercants c ON c.id = b.commercant_id
      WHERE b.id = commande_items.boutique_id AND c.utilisateur_id = auth.uid()
    )
  );

-- Transactions paiement : RLS activée. Une vraie intégration provider doit utiliser une route serveur/service_role + webhooks.
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transactions_insert_own_order" ON transactions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM commandes c
      WHERE c.id = commande_id AND c.client_id = auth.uid()
    )
  );
CREATE POLICY "transactions_select_own_order" ON transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM commandes c
      WHERE c.id = commande_id AND c.client_id = auth.uid()
    )
  );

-- Messages : lecture par expéditeur ou destinataire
CREATE POLICY "messages_select_own" ON messages
  FOR SELECT USING (expediteur_id = auth.uid() OR destinataire_id = auth.uid());
CREATE POLICY "messages_insert_own" ON messages
  FOR INSERT WITH CHECK (expediteur_id = auth.uid());

-- ============================================================
-- FONCTION TRIGGER : mise à jour du timestamp updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER boutiques_updated_at BEFORE UPDATE ON boutiques
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER produits_updated_at BEFORE UPDATE ON produits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER commandes_updated_at BEFORE UPDATE ON commandes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- FONCTION : Créer profil utilisateur à l'inscription
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.utilisateurs (id, email, nom_complet)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- DONNÉES DE TEST (catégories visuelles)
-- ============================================================
-- Ces données sont gérées dans le code, pas en base
-- Les catégories sont des constantes côté application

-- ============================================================
-- EXTENSIONS BACK-OFFICE / ADMINISTRATION VENDAM (Juillet 2026)
-- ============================================================

-- Enrichissement de la table utilisateurs pour la modération
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS statut_compte TEXT DEFAULT 'actif' CHECK (statut_compte IN ('actif', 'suspendu'));
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS niveau_confiance TEXT DEFAULT 'nouveau' CHECK (niveau_confiance IN ('nouveau', 'etabli', 'suspect'));
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS revue_manuelle_obligatoire BOOLEAN DEFAULT FALSE;

-- Enrichissement de la table retraits
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS moyen_paiement TEXT DEFAULT 'Orange Money' CHECK (moyen_paiement IN ('Orange Money', 'Moov Money', 'Ligdi Cash', 'FedaPay'));
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS frais_pourcentage DECIMAL(5, 2) DEFAULT 0.0;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS est_suspect BOOLEAN DEFAULT FALSE;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS valide_par TEXT;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS solde_au_moment_retrait DECIMAL(12, 0) DEFAULT 0;

-- Table des paramètres dynamiques de l'administration
CREATE TABLE IF NOT EXISTS parametres_admin (
  cle TEXT PRIMARY KEY,
  valeur JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by TEXT DEFAULT 'Philippe'
);

-- Insertion des paramètres par défaut validés
INSERT INTO parametres_admin (cle, valeur, description) VALUES
('seuil_retrait_min', '2000'::jsonb, 'Seuil minimal de retrait en FCFA'),
('seuil_alerte_retrait', '250000'::jsonb, 'Montant déclenchant une alerte de retrait élevé'),
('seuil_frais_retrait', '100000'::jsonb, 'Montant au-delà duquel des frais spéciaux s appliquent'),
('taux_frais_retrait', '5.0'::jsonb, 'Pourcentage de frais déduits pour les retraits dépassant 100 000 FCFA'),
('regles_confiance_auto', 'true'::jsonb, 'Validation automatique activée pour les vendeurs établis')
ON CONFLICT (cle) DO UPDATE SET valeur = EXCLUDED.valeur;

-- Table de gestion des litiges et réclamations clients
CREATE TABLE IF NOT EXISTS litiges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id UUID REFERENCES commandes(id) ON DELETE CASCADE,
  client_id UUID REFERENCES utilisateurs(id),
  boutique_id UUID REFERENCES boutiques(id),
  motif TEXT NOT NULL,
  description TEXT,
  statut TEXT NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_cours', 'resolu_remboursement', 'resolu_rejet', 'en_attente_commercant')),
  decision_historique JSONB[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table du journal d'audit infalsifiable ("Qui a fait quoi et quand")
CREATE TABLE IF NOT EXISTS journal_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_username TEXT NOT NULL DEFAULT 'Philippe',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Activation RLS pour les tables Admin (accès réservé en lecture/écriture à l administration)
ALTER TABLE parametres_admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE litiges ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_audit ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $
  SELECT EXISTS (
    SELECT 1
    FROM public.utilisateurs
    WHERE id = auth.uid()
      AND role = 'admin'
      AND statut_compte = 'actif'
  );
$;

-- Admin : accès réservé aux administrateurs actifs, pas USING (TRUE).
CREATE POLICY "admin_all_access_parametres" ON parametres_admin FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_access_litiges" ON litiges FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_access_audit" ON journal_audit FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================
-- MODULE VIDÉOS COURTES (TikTok / Reels Style)
-- ============================================================

CREATE TABLE IF NOT EXISTS videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commercant_id UUID REFERENCES commercants(id) ON DELETE CASCADE NOT NULL,
  boutique_id UUID REFERENCES boutiques(id) ON DELETE CASCADE NOT NULL,
  produit_id UUID REFERENCES produits(id) ON DELETE SET NULL,
  type_lien TEXT NOT NULL CHECK (type_lien IN ('produit', 'boutique')),
  url_video TEXT NOT NULL,
  legende TEXT,
  categorie TEXT,
  statut_moderation TEXT NOT NULL DEFAULT 'valide' CHECK (statut_moderation IN ('en_attente', 'valide', 'rejete')),
  vues INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT videos_type_lien_produit CHECK (type_lien = 'boutique' OR (type_lien = 'produit' AND produit_id IS NOT NULL))
);

-- Interactions futures (Phase 2)
CREATE TABLE IF NOT EXISTS video_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID REFERENCES videos(id) ON DELETE CASCADE NOT NULL,
  utilisateur_id UUID REFERENCES utilisateurs(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(video_id, utilisateur_id)
);

CREATE TABLE IF NOT EXISTS video_enregistrements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID REFERENCES videos(id) ON DELETE CASCADE NOT NULL,
  utilisateur_id UUID REFERENCES utilisateurs(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(video_id, utilisateur_id)
);

CREATE TABLE IF NOT EXISTS video_commentaires (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID REFERENCES videos(id) ON DELETE CASCADE NOT NULL,
  utilisateur_id UUID REFERENCES utilisateurs(id) ON DELETE CASCADE NOT NULL,
  contenu TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_enregistrements ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_commentaires ENABLE ROW LEVEL SECURITY;

-- Lecture : Les vidéos valides sont publiques, le vendeur peut voir toutes ses vidéos
CREATE POLICY "videos_select_public" ON videos
  FOR SELECT USING (statut_moderation = 'valide' OR commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));

-- Insertion : Le vendeur peut insérer ses propres vidéos
CREATE POLICY "videos_insert_own" ON videos
  FOR INSERT WITH CHECK (commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));

-- Update : Le vendeur peut modifier ses propres vidéos
CREATE POLICY "videos_update_own" ON videos
  FOR UPDATE USING (commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));

-- Trigger update_updated_at
CREATE TRIGGER videos_updated_at BEFORE UPDATE ON videos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

