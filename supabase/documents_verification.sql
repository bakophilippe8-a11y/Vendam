-- ============================================================
-- VENDAM — Table documents_verification (Vérification KYC manuelle)
-- Conservé pour compatibilité. Version de référence : supabase/schema.sql
-- et supabase/migrations/20261130_audit_fixes.sql.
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
    public.is_admin() OR commercant_id IN (SELECT id FROM public.commercants WHERE utilisateur_id = auth.uid())
  );

DROP POLICY IF EXISTS "docs_verification_insert_own" ON public.documents_verification;
CREATE POLICY "docs_verification_insert_own" ON public.documents_verification
  FOR INSERT WITH CHECK (
    commercant_id IN (SELECT id FROM public.commercants WHERE utilisateur_id = auth.uid())
  );

DROP POLICY IF EXISTS "docs_verification_admin_all" ON public.documents_verification;
CREATE POLICY "docs_verification_admin_all" ON public.documents_verification
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
