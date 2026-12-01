-- ============================================================
-- VENDAM — Migration de remédiation (30 novembre 2026)
-- Corrige : élévation de privilèges, tables admin ouvertes, RLS manquante,
-- catégories, colonnes manquantes, modération vidéo, doublons d'avis.
-- Idempotente : peut être exécutée plusieurs fois sans erreur.
-- ============================================================

-- 1. Table des administrateurs (aucune policy = service_role uniquement)
CREATE TABLE IF NOT EXISTS public.admins (
  utilisateur_id UUID PRIMARY KEY REFERENCES public.utilisateurs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE utilisateur_id = auth.uid());
$$;

-- 2. Colonnes nécessaires avant la création des triggers de garde
ALTER TABLE public.utilisateurs ADD COLUMN IF NOT EXISTS statut_compte TEXT DEFAULT 'actif' CHECK (statut_compte IN ('actif', 'suspendu'));
ALTER TABLE public.utilisateurs ADD COLUMN IF NOT EXISTS niveau_confiance TEXT DEFAULT 'nouveau' CHECK (niveau_confiance IN ('nouveau', 'etabli', 'suspect'));
ALTER TABLE public.utilisateurs ADD COLUMN IF NOT EXISTS revue_manuelle_obligatoire BOOLEAN DEFAULT FALSE;
ALTER TABLE public.utilisateurs ADD COLUMN IF NOT EXISTS notif_email BOOLEAN DEFAULT TRUE;
ALTER TABLE public.utilisateurs ADD COLUMN IF NOT EXISTS notif_sms BOOLEAN DEFAULT TRUE;
ALTER TABLE public.retraits ADD COLUMN IF NOT EXISTS numero_compte_mobile TEXT;
ALTER TABLE public.retraits ADD COLUMN IF NOT EXISTS date_traitement TIMESTAMPTZ;
ALTER TABLE public.retraits ADD COLUMN IF NOT EXISTS type_solde TEXT NOT NULL DEFAULT 'ventes' CHECK (type_solde IN ('ventes', 'parrainage'));
ALTER TABLE public.retraits ADD COLUMN IF NOT EXISTS est_alerte_elevee BOOLEAN DEFAULT FALSE;
ALTER TABLE public.journal_audit ADD COLUMN IF NOT EXISTS admin_id UUID REFERENCES public.admins(utilisateur_id);

-- 3. Garde-fous contre la modification de champs privilégiés
CREATE OR REPLACE FUNCTION public.guard_user_privileged_fields()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND (
    NEW.role IS DISTINCT FROM OLD.role OR
    NEW.statut_compte IS DISTINCT FROM OLD.statut_compte OR
    NEW.niveau_confiance IS DISTINCT FROM OLD.niveau_confiance OR
    NEW.revue_manuelle_obligatoire IS DISTINCT FROM OLD.revue_manuelle_obligatoire
  ) THEN RAISE EXCEPTION 'Modification non autorisée d un champ privilégié'; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS utilisateurs_privileged_fields_guard ON public.utilisateurs;
CREATE TRIGGER utilisateurs_privileged_fields_guard BEFORE UPDATE ON public.utilisateurs
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_privileged_fields();

CREATE OR REPLACE FUNCTION public.guard_commercant_privileged_fields()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND (
    NEW.type_abonnement IS DISTINCT FROM OLD.type_abonnement OR
    NEW.date_expiration_premium IS DISTINCT FROM OLD.date_expiration_premium OR
    NEW.kyc_verifie IS DISTINCT FROM OLD.kyc_verifie
  ) THEN RAISE EXCEPTION 'Modification non autorisée de l abonnement ou du statut KYC'; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS commercants_privileged_fields_guard ON public.commercants;
CREATE TRIGGER commercants_privileged_fields_guard BEFORE UPDATE ON public.commercants
  FOR EACH ROW EXECUTE FUNCTION public.guard_commercant_privileged_fields();

CREATE OR REPLACE FUNCTION public.guard_order_amounts()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND (
    NEW.client_id IS DISTINCT FROM OLD.client_id OR
    NEW.montant_total IS DISTINCT FROM OLD.montant_total OR
    NEW.commission_vendam IS DISTINCT FROM OLD.commission_vendam
  ) THEN RAISE EXCEPTION 'Les montants d une commande ne peuvent pas être modifiés'; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS commandes_amounts_guard ON public.commandes;
CREATE TRIGGER commandes_amounts_guard BEFORE UPDATE ON public.commandes
  FOR EACH ROW EXECUTE FUNCTION public.guard_order_amounts();

-- 4. RLS sur toutes les tables sensibles
DO $$ DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'utilisateurs','commercants','boutiques','galerie_boutique','produits',
    'commandes','commande_items','transactions','avis','messages','campagnes',
    'retraits','liens_affiliation','documents_verification','videos',
    'video_likes','video_enregistrements','video_commentaires',
    'parametres_admin','litiges','journal_audit'
  ] LOOP
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = t) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    END IF;
  END LOOP;
END $$;

-- 5. Tables administratives : plus aucun accès USING (TRUE)
DROP POLICY IF EXISTS "admin_all_access_parametres" ON public.parametres_admin;
CREATE POLICY "admin_all_access_parametres" ON public.parametres_admin
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "admin_all_access_litiges" ON public.litiges;
CREATE POLICY "admin_all_access_litiges" ON public.litiges
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "admin_all_access_audit" ON public.journal_audit;
CREATE POLICY "admin_all_access_audit" ON public.journal_audit
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "docs_verification_admin_all" ON public.documents_verification;
CREATE POLICY "docs_verification_admin_all" ON public.documents_verification
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "docs_verification_select_own" ON public.documents_verification;
CREATE POLICY "docs_verification_select_own" ON public.documents_verification
  FOR SELECT USING (public.is_admin() OR commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));
DROP POLICY IF EXISTS "docs_verification_insert_own" ON public.documents_verification;
CREATE POLICY "docs_verification_insert_own" ON public.documents_verification
  FOR INSERT WITH CHECK (commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));

-- 6. Retraits : lecture/écriture par le vendeur concerné, le reste réservé à l'admin
DROP POLICY IF EXISTS "retraits_select_own" ON public.retraits;
CREATE POLICY "retraits_select_own" ON public.retraits
  FOR SELECT USING (public.is_admin() OR commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));
DROP POLICY IF EXISTS "retraits_insert_own" ON public.retraits;
CREATE POLICY "retraits_insert_own" ON public.retraits
  FOR INSERT WITH CHECK (commercant_id IN (SELECT id FROM commercants WHERE utilisateur_id = auth.uid()));

-- 7. Commandes / lignes / transactions : lecture et insertion par le client
DROP POLICY IF EXISTS "commandes_select_own" ON public.commandes;
CREATE POLICY "commandes_select_own" ON public.commandes
  FOR SELECT USING (public.is_admin() OR client_id = auth.uid());
DROP POLICY IF EXISTS "commandes_insert_own" ON public.commandes;
CREATE POLICY "commandes_insert_own" ON public.commandes
  FOR INSERT WITH CHECK (client_id = auth.uid());
DROP POLICY IF EXISTS "commande_items_select_own" ON public.commande_items;
CREATE POLICY "commande_items_select_own" ON public.commande_items
  FOR SELECT USING (public.is_admin() OR commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid()));
DROP POLICY IF EXISTS "commande_items_insert_own" ON public.commande_items;
CREATE POLICY "commande_items_insert_own" ON public.commande_items
  FOR INSERT WITH CHECK (commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid()));
DROP POLICY IF EXISTS "transactions_select_own" ON public.transactions;
CREATE POLICY "transactions_select_own" ON public.transactions
  FOR SELECT USING (public.is_admin() OR commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid()));
DROP POLICY IF EXISTS "transactions_insert_own" ON public.transactions;
CREATE POLICY "transactions_insert_own" ON public.transactions
  FOR INSERT WITH CHECK (commande_id IN (SELECT id FROM commandes WHERE client_id = auth.uid()));

-- 8. Campagnes : la policy existante reste valide mais on ajoute WITH CHECK
DROP POLICY IF EXISTS "campagnes_manage_own" ON public.campagnes;
CREATE POLICY "campagnes_manage_own" ON public.campagnes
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

-- 9. Catégories : la virgule manquante produisait 'location de voitureautre'
ALTER TABLE public.boutiques DROP CONSTRAINT IF EXISTS boutiques_categorie_check;
ALTER TABLE public.boutiques ADD CONSTRAINT boutiques_categorie_check CHECK (categorie IN (
  'cosmetique & beaute', 'technologie & electronique', 'instruments_gadgets',
  'restauration_food', 'mode & vetements', 'maison & decoration',
  'location de voiture', 'autre'
));

-- 10. Table d'abonnements aux boutiques (utilisée par le lecteur vidéo)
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

-- 11. Modération vidéo activée par défaut et avis uniques
ALTER TABLE public.videos ALTER COLUMN statut_moderation SET DEFAULT 'en_attente';
CREATE UNIQUE INDEX IF NOT EXISTS avis_produit_client_unique
  ON public.avis (client_id, produit_id) WHERE produit_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS avis_boutique_client_unique
  ON public.avis (client_id, boutique_id) WHERE boutique_id IS NOT NULL;

-- Vérification
SELECT 'Remédiation Vendam appliquée' AS resultat;
