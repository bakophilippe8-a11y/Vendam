-- ============================================================
-- RLS POUR LA TABLE CAMPAGNES MARKETING
-- Ce fichier est compatibility avec les installations existantes.
-- La version de référence se trouve dans supabase/schema.sql et
-- supabase/migrations/20261130_audit_fixes.sql.
-- ============================================================

ALTER TABLE public.campagnes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "campagnes_select_own" ON public.campagnes;
CREATE POLICY "campagnes_select_own" ON public.campagnes
  FOR SELECT USING (
    public.is_admin() OR boutique_id IN (
      SELECT b.id FROM public.boutiques b
      JOIN public.commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "campagnes_manage_own" ON public.campagnes;
CREATE POLICY "campagnes_manage_own" ON public.campagnes
  FOR ALL USING (
    public.is_admin() OR boutique_id IN (
      SELECT b.id FROM public.boutiques b
      JOIN public.commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR boutique_id IN (
      SELECT b.id FROM public.boutiques b
      JOIN public.commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );
