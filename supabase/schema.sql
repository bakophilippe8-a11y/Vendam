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
  montant_commercant DECIMAL(12, 0) NOT NULL,  -- montant net selon le taux de commission du plan du vendeur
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

-- Table des administrateurs. Aucune policy n'est définie volontairement :
-- seul le rôle service_role (côté serveur) peut y lire/écrire.
CREATE TABLE IF NOT EXISTS public.admins (
  utilisateur_id UUID PRIMARY KEY REFERENCES public.utilisateurs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- Vérification du rôle admin, utilisable depuis les politiques RLS.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins WHERE utilisateur_id = auth.uid()
  );
$$;

-- Empêche un vendeur de modifier lui-même son abonnement ou sa date d'expiration.
CREATE OR REPLACE FUNCTION public.guard_commercant_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND (
    NEW.type_abonnement IS DISTINCT FROM OLD.type_abonnement OR
    NEW.date_expiration_premium IS DISTINCT FROM OLD.date_expiration_premium OR
    NEW.kyc_verifie IS DISTINCT FROM OLD.kyc_verifie
  ) THEN
    RAISE EXCEPTION 'Modification non autorisée de l abonnement ou du statut KYC';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS commercants_privileged_fields_guard ON public.commercants;
CREATE TRIGGER commercants_privileged_fields_guard
  BEFORE UPDATE ON public.commercants
  FOR EACH ROW EXECUTE FUNCTION public.guard_commercant_privileged_fields();

-- Empêche la modification des montants d'une commande après sa création.
CREATE OR REPLACE FUNCTION public.guard_order_amounts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND (
    NEW.client_id IS DISTINCT FROM OLD.client_id OR
    NEW.montant_total IS DISTINCT FROM OLD.montant_total OR
    NEW.commission_vendam IS DISTINCT FROM OLD.commission_vendam
  ) THEN
    RAISE EXCEPTION 'Les montants d une commande ne peuvent pas être modifiés';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS commandes_amounts_guard ON public.commandes;
CREATE TRIGGER commandes_amounts_guard
  BEFORE UPDATE ON public.commandes
  FOR EACH ROW EXECUTE FUNCTION public.guard_order_amounts();

-- Activer RLS sur TOUTES les tables (y compris celles qui n'en avaient pas).
ALTER TABLE utilisateurs ENABLE ROW LEVEL SECURITY;
ALTER TABLE commercants ENABLE ROW LEVEL SECURITY;
ALTER TABLE boutiques ENABLE ROW LEVEL SECURITY;
ALTER TABLE galerie_boutique ENABLE ROW LEVEL SECURITY;
ALTER TABLE produits ENABLE ROW LEVEL SECURITY;
ALTER TABLE commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE commande_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE avis ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE campagnes ENABLE ROW LEVEL SECURITY;
ALTER TABLE retraits ENABLE ROW LEVEL SECURITY;
ALTER TABLE liens_affiliation ENABLE ROW LEVEL SECURITY;

-- Utilisateurs
DROP POLICY IF EXISTS "utilisateurs_select_own" ON utilisateurs;
CREATE POLICY "utilisateurs_select_own" ON utilisateurs
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "utilisateurs_update_own" ON utilisateurs;
CREATE POLICY "utilisateurs_update_own" ON utilisateurs
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "utilisateurs_insert_own" ON utilisateurs;
CREATE POLICY "utilisateurs_insert_own" ON utilisateurs
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Commerçants
DROP POLICY IF EXISTS "commercants_select_public" ON commercants;
CREATE POLICY "commercants_select_public" ON commercants FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "commercants_insert_own" ON commercants;
CREATE POLICY "commercants_insert_own" ON commercants
  FOR INSERT WITH CHECK (utilisateur_id = auth.uid());
DROP POLICY IF EXISTS "commercants_update_own" ON commercants;
CREATE POLICY "commercants_update_own" ON commercants
  FOR UPDATE USING (utilisateur_id = auth.uid() OR public.is_admin())
  WITH CHECK (utilisateur_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "commercants_delete_own" ON commercants;
CREATE POLICY "commercants_delete_own" ON commercants
  FOR DELETE USING (utilisateur_id = auth.uid());

-- Boutiques et galerie
DROP POLICY IF EXISTS "boutiques_select_public" ON boutiques;
CREATE POLICY "boutiques_select_public" ON boutiques
  FOR SELECT USING (est_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS "boutiques_manage_own" ON boutiques;
CREATE POLICY "boutiques_manage_own" ON boutiques
  FOR ALL USING (
    public.is_admin() OR commercant_id IN (
      SELECT id FROM commercants WHERE utilisateur_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR commercant_id IN (
      SELECT id FROM commercants WHERE utilisateur_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "galerie_select_public" ON galerie_boutique;
CREATE POLICY "galerie_select_public" ON galerie_boutique FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "galerie_manage_own" ON galerie_boutique;
CREATE POLICY "galerie_manage_own" ON galerie_boutique
  FOR ALL USING (
    public.is_admin() OR boutique_id IN (
      SELECT b.id FROM boutiques b JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR boutique_id IN (
      SELECT b.id FROM boutiques b JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );

-- Produits
DROP POLICY IF EXISTS "produits_select_public" ON produits;
CREATE POLICY "produits_select_public" ON produits
  FOR SELECT USING (est_actif = TRUE OR public.is_admin());
DROP POLICY IF EXISTS "produits_manage_own" ON produits;
CREATE POLICY "produits_manage_own" ON produits
  FOR ALL USING (
    public.is_admin() OR boutique_id IN (
      SELECT b.id FROM boutiques b JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR boutique_id IN (
      SELECT b.id FROM boutiques b JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );

-- Commandes, lignes et transactions
DROP POLICY IF EXISTS "commandes_select_own" ON commandes;
CREATE POLICY "commandes_select_own" ON commandes
  FOR SELECT USING (
    public.is_admin() OR client_id = auth.uid() OR id IN (
      SELECT ci.commande_id FROM commande_items ci
      JOIN boutiques b ON ci.boutique_id = b.id
      JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "commandes_insert_own" ON commandes;
CREATE POLICY "commandes_insert_own" ON commandes
  FOR INSERT WITH CHECK (client_id = auth.uid());
DROP POLICY IF EXISTS "commandes_update_merchant" ON commandes;
CREATE POLICY "commandes_update_merchant" ON commandes
  FOR UPDATE USING (
    public.is_admin() OR id IN (
      SELECT ci.commande_id FROM commande_items ci
      JOIN boutiques b ON ci.boutique_id = b.id
      JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "commande_items_select_own" ON commande_items;
CREATE POLICY "commande_items_select_own" ON commande_items
  FOR SELECT USING (
    public.is_admin() OR commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid())
    OR boutique_id IN (
      SELECT b.id FROM boutiques b JOIN commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "commande_items_insert_own" ON commande_items;
CREATE POLICY "commande_items_insert_own" ON commande_items
  FOR INSERT WITH CHECK (
    commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid())
  );
DROP POLICY IF EXISTS "transactions_select_own" ON transactions;
CREATE POLICY "transactions_select_own" ON transactions
  FOR SELECT USING (
    public.is_admin() OR commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid())
  );
DROP POLICY IF EXISTS "transactions_insert_own" ON transactions;
CREATE POLICY "transactions_insert_own" ON transactions
  FOR INSERT WITH CHECK (
    commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid())
  );

-- Avis, messages, retraits, affiliation
DROP POLICY IF EXISTS "avis_select_public" ON avis;
CREATE POLICY "avis_select_public" ON avis FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "avis_insert_own" ON avis;
CREATE POLICY "avis_insert_own" ON avis FOR INSERT WITH CHECK (client_id = auth.uid());
DROP POLICY IF EXISTS "messages_select_own" ON messages;
CREATE POLICY "messages_select_own" ON messages
  FOR SELECT USING (expediteur_id = auth.uid() OR destinataire_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "messages_insert_own" ON messages;
CREATE POLICY "messages_insert_own" ON messages
  FOR INSERT WITH CHECK (expediteur_id = auth.uid());
DROP POLICY IF EXISTS "messages_update_own" ON messages;
CREATE POLICY "messages_update_own" ON messages
  FOR UPDATE USING (destinataire_id = auth.uid());
DROP POLICY IF EXISTS "retraits_select_own" ON retraits;
CREATE POLICY "retraits_select_own" ON retraits
  FOR SELECT USING (
    public.is_admin() OR commercant_id IN (
      SELECT id FROM commercants WHERE utilisateur_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "retraits_insert_own" ON retraits;
CREATE POLICY "retraits_insert_own" ON retraits
  FOR INSERT WITH CHECK (
    commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid())
  );
DROP POLICY IF EXISTS "affiliation_select_public" ON liens_affiliation;
CREATE POLICY "affiliation_select_public" ON liens_affiliation FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "affiliation_insert_own" ON liens_affiliation;
CREATE POLICY "affiliation_insert_own" ON liens_affiliation
  FOR INSERT WITH CHECK (affilie_id = auth.uid());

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
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS notif_email BOOLEAN DEFAULT TRUE;
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS notif_sms BOOLEAN DEFAULT TRUE;

-- Un utilisateur ne peut pas s'auto-déclarer admin ni modifier son statut.
CREATE OR REPLACE FUNCTION public.guard_user_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND (
    NEW.role IS DISTINCT FROM OLD.role OR
    NEW.statut_compte IS DISTINCT FROM OLD.statut_compte OR
    NEW.niveau_confiance IS DISTINCT FROM OLD.niveau_confiance OR
    NEW.revue_manuelle_obligatoire IS DISTINCT FROM OLD.revue_manuelle_obligatoire
  ) THEN
    RAISE EXCEPTION 'Modification non autorisée d un champ privilégié';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS utilisateurs_privileged_fields_guard ON public.utilisateurs;
CREATE TRIGGER utilisateurs_privileged_fields_guard
  BEFORE UPDATE ON public.utilisateurs
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_privileged_fields();

-- Enrichissement de la table retraits
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS moyen_paiement TEXT DEFAULT 'Orange Money' CHECK (moyen_paiement IN ('Orange Money', 'Moov Money', 'Ligdi Cash', 'FedaPay'));
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS frais_pourcentage DECIMAL(5, 2) DEFAULT 0.0;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS est_suspect BOOLEAN DEFAULT FALSE;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS valide_par TEXT;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS solde_au_moment_retrait DECIMAL(12, 0) DEFAULT 0;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS numero_compte_mobile TEXT;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS date_traitement TIMESTAMPTZ;
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS type_solde TEXT NOT NULL DEFAULT 'ventes' CHECK (type_solde IN ('ventes', 'parrainage'));
ALTER TABLE retraits ADD COLUMN IF NOT EXISTS est_alerte_elevee BOOLEAN DEFAULT FALSE;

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
  admin_id UUID REFERENCES public.admins(utilisateur_id),
  admin_username TEXT NOT NULL,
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

-- Ces tables sont critiques : aucun accès public. Seuls les administrateurs
-- (table public.admins) ou le rôle service_role peuvent y accéder.
DROP POLICY IF EXISTS "admin_all_access_parametres" ON parametres_admin;
CREATE POLICY "admin_all_access_parametres" ON parametres_admin
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "admin_all_access_litiges" ON litiges;
CREATE POLICY "admin_all_access_litiges" ON litiges
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "admin_all_access_audit" ON journal_audit;
CREATE POLICY "admin_all_access_audit" ON journal_audit
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Abonnements aux boutiques (utilisés par le lecteur vidéo)
CREATE TABLE IF NOT EXISTS public.abonnements_boutique (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id UUID REFERENCES public.boutiques(id) ON DELETE CASCADE NOT NULL,
  utilisateur_id UUID REFERENCES public.utilisateurs(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (boutique_id, utilisateur_id)
);
ALTER TABLE public.abonnements_boutique ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "abonnements_select_own" ON public.abonnements_boutique;
CREATE POLICY "abonnements_select_own" ON public.abonnements_boutique
  FOR SELECT USING (utilisateur_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "abonnements_manage_own" ON public.abonnements_boutique;
CREATE POLICY "abonnements_manage_own" ON public.abonnements_boutique
  FOR ALL USING (utilisateur_id = auth.uid()) WITH CHECK (utilisateur_id = auth.uid());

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
  statut_moderation TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut_moderation IN ('en_attente', 'valide', 'rejete')),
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

-- Lecture : les vidéos validées sont publiques ; le vendeur voit toutes les siennes
DROP POLICY IF EXISTS "videos_select_public" ON videos;
CREATE POLICY "videos_select_public" ON videos
  FOR SELECT USING (
    public.is_admin() OR statut_moderation = 'valide'
    OR commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid())
  );
DROP POLICY IF EXISTS "videos_insert_own" ON videos;
CREATE POLICY "videos_insert_own" ON videos
  FOR INSERT WITH CHECK (commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));
DROP POLICY IF EXISTS "videos_update_own" ON videos;
CREATE POLICY "videos_update_own" ON videos
  FOR UPDATE USING (
    public.is_admin() OR commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid())
  );
-- La modération est réservée aux administrateurs
DROP POLICY IF EXISTS "videos_moderate_admin" ON videos;
CREATE POLICY "videos_moderate_admin" ON videos
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Interactions vidéo : lecture publique, écriture par l'utilisateur concerné
DROP POLICY IF EXISTS "video_likes_select" ON video_likes;
CREATE POLICY "video_likes_select" ON video_likes FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "video_likes_manage_own" ON video_likes;
CREATE POLICY "video_likes_manage_own" ON video_likes
  FOR ALL USING (utilisateur_id = auth.uid()) WITH CHECK (utilisateur_id = auth.uid());
DROP POLICY IF EXISTS "video_saves_select" ON video_enregistrements;
CREATE POLICY "video_saves_select" ON video_enregistrements FOR SELECT USING (utilisateur_id = auth.uid());
DROP POLICY IF EXISTS "video_saves_manage_own" ON video_enregistrements;
CREATE POLICY "video_saves_manage_own" ON video_enregistrements
  FOR ALL USING (utilisateur_id = auth.uid()) WITH CHECK (utilisateur_id = auth.uid());
DROP POLICY IF EXISTS "video_comments_select" ON video_commentaires;
CREATE POLICY "video_comments_select" ON video_commentaires FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "video_comments_insert_own" ON video_commentaires;
CREATE POLICY "video_comments_insert_own" ON video_commentaires
  FOR INSERT WITH CHECK (utilisateur_id = auth.uid());
DROP POLICY IF EXISTS "video_comments_delete_own" ON video_commentaires;
CREATE POLICY "video_comments_delete_own" ON video_commentaires
  FOR DELETE USING (utilisateur_id = auth.uid() OR public.is_admin());

-- Un seul avis par produit (ou boutique) et par client
CREATE UNIQUE INDEX IF NOT EXISTS avis_produit_client_unique
  ON public.avis (client_id, produit_id) WHERE produit_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS avis_boutique_client_unique
  ON public.avis (client_id, boutique_id) WHERE boutique_id IS NOT NULL;

-- Trigger update_updated_at
DROP TRIGGER IF EXISTS videos_updated_at ON videos;
CREATE TRIGGER videos_updated_at BEFORE UPDATE ON videos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- VÉRIFICATION DES DOCUMENTS (KYC) — intégrée au schéma de référence
-- ============================================================
CREATE TABLE IF NOT EXISTS public.documents_verification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commercant_id UUID REFERENCES public.commercants(id) ON DELETE CASCADE NOT NULL,
  type_document TEXT NOT NULL CHECK (type_document IN ('cnib', 'rccm_cnib', 'passeport', 'autre')),
  fichiers_urls TEXT[] DEFAULT '{}',
  statut TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'valide', 'rejete')),
  motif_rejet TEXT,
  date_soumission TIMESTAMPTZ DEFAULT NOW(),
  date_traitement TIMESTAMPTZ,
  traite_par TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_docs_commercant ON public.documents_verification(commercant_id);
CREATE INDEX IF NOT EXISTS idx_docs_statut ON public.documents_verification(statut);
ALTER TABLE public.documents_verification ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "docs_verification_select_own" ON public.documents_verification;
CREATE POLICY "docs_verification_select_own" ON public.documents_verification
  FOR SELECT USING (
    public.is_admin() OR commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid())
  );
DROP POLICY IF EXISTS "docs_verification_insert_own" ON public.documents_verification;
CREATE POLICY "docs_verification_insert_own" ON public.documents_verification
  FOR INSERT WITH CHECK (commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));
DROP POLICY IF EXISTS "docs_verification_admin_all" ON public.documents_verification;
CREATE POLICY "docs_verification_admin_all" ON public.documents_verification
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

