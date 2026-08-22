-- ============================================================
-- RLS POUR LA TABLE CAMPAGNES MARKETING
-- ============================================================

-- 1. Activer RLS sur la table campagnes
ALTER TABLE public.campagnes ENABLE ROW LEVEL SECURITY;

-- 2. Supprimer les anciennes politiques si elles existent (pour éviter l'erreur 42710)
DROP POLICY IF EXISTS "campagnes_select_own" ON public.campagnes;
DROP POLICY IF EXISTS "campagnes_manage_own" ON public.campagnes;

-- 3. Politique de LECTURE : Le commerçant ne peut voir que les campagnes de sa boutique
CREATE POLICY "campagnes_select_own" ON public.campagnes
  FOR SELECT USING (
    boutique_id IN (
      SELECT b.id FROM public.boutiques b
      JOIN public.commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );

-- 4. Politique d'ÉCRITURE/MODIFICATION : Le commerçant ne peut gérer que ses propres campagnes
CREATE POLICY "campagnes_manage_own" ON public.campagnes
  FOR ALL USING (
    boutique_id IN (
      SELECT b.id FROM public.boutiques b
      JOIN public.commercants c ON b.commercant_id = c.id
      WHERE c.utilisateur_id = auth.uid()
    )
  );

SELECT 'Success: RLS policies for campagnes applied!' as verification;
