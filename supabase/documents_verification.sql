-- ============================================================
-- VENDAM — Table documents_verification (Vérification KYC Manuelle)
-- ============================================================

CREATE TABLE IF NOT EXISTS documents_verification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commercant_id UUID REFERENCES commercants(id) ON DELETE CASCADE NOT NULL,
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

-- Index pour requêtes rapides par commerçant et statut
CREATE INDEX IF NOT EXISTS idx_docs_commercant ON documents_verification(commercant_id);
CREATE INDEX IF NOT EXISTS idx_docs_statut ON documents_verification(statut);

-- Row Level Security (RLS)
ALTER TABLE documents_verification ENABLE ROW LEVEL SECURITY;

-- Polices RLS
CREATE POLICY "docs_verification_select_own" ON documents_verification
  FOR SELECT USING (
    commercant_id IN (
      SELECT id FROM commercants WHERE utilisateur_id = auth.uid()
    )
  );

CREATE POLICY "docs_verification_insert_own" ON documents_verification
  FOR INSERT WITH CHECK (
    commercant_id IN (
      SELECT id FROM commercants WHERE utilisateur_id = auth.uid()
    )
  );

CREATE POLICY "docs_verification_admin_all" ON documents_verification
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM utilisateurs WHERE id = auth.uid() AND role = 'admin'
    )
  );
