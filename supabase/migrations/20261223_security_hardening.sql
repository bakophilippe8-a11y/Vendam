-- ============================================================
-- VENDAM — Durcissement sécurité (23 décembre 2026)
-- Idempotent. Corrige les contournements RLS, le séquestre,
-- l'idempotence des webhooks et le contrat parrainage.
-- ============================================================

create or replace function public.is_service_role()
returns boolean language sql stable as $$
  select current_user = 'service_role'
    or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role';
$$;

create or replace function public.is_admin()
returns boolean language sql security definer set search_path=public stable as $$
  select exists (select 1 from public.admins where utilisateur_id = auth.uid());
$$;

-- C1 : empêcher l'auto-activation Premium / KYC par INSERT direct
create or replace function public.guard_commercant_privileged_fields()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if public.is_service_role() or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if new.type_abonnement is distinct from 'gratuit'
       or new.date_expiration_premium is not null or new.kyc_verifie is true then
      raise exception 'Champs privilegies interdits a l insertion';
    end if;
  else
    if new.type_abonnement is distinct from old.type_abonnement
       or new.date_expiration_premium is distinct from old.date_expiration_premium
       or new.kyc_verifie is distinct from old.kyc_verifie then
      raise exception 'Modification non autorisee de l abonnement ou du statut KYC';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists commercants_privileged_fields_guard on public.commercants;
create trigger commercants_privileged_fields_guard before insert or update on public.commercants
  for each row execute function public.guard_commercant_privileged_fields();

create or replace function public.guard_documents_verification()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if public.is_service_role() or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if new.statut is distinct from 'en_attente' or new.date_traitement is not null or new.traite_par is not null then
      raise exception 'Validation KYC reserve a l administration';
    end if;
  else
    if new.statut is distinct from old.statut or new.motif_rejet is distinct from old.motif_rejet
       or new.date_traitement is distinct from old.date_traitement or new.traite_par is distinct from old.traite_par then
      raise exception 'Traitement KYC reserve a l administration';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists documents_verification_guard on public.documents_verification;
create trigger documents_verification_guard before insert or update on public.documents_verification
  for each row execute function public.guard_documents_verification();

-- C2 : protéger statut / statut_paiement / montants des commandes
create or replace function public.guard_order_amounts()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if public.is_service_role() or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if new.statut is distinct from 'en_attente' or new.statut_paiement is distinct from 'en_attente' then
      raise exception 'Statut de commande reserve au serveur';
    end if;
    return new;
  end if;
  if new.client_id is distinct from old.client_id or new.montant_total is distinct from old.montant_total
     or new.commission_vendam is distinct from old.commission_vendam
     or new.statut is distinct from old.statut or new.statut_paiement is distinct from old.statut_paiement then
    raise exception 'Modification non autorisee d une commande';
  end if;
  return new;
end $$;
drop trigger if exists commandes_amounts_guard on public.commandes;
create trigger commandes_amounts_guard before insert or update on public.commandes
  for each row execute function public.guard_order_amounts();

-- H1 : modération vidéo réservée à l'administration
create or replace function public.guard_video_moderation()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if public.is_service_role() or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if new.statut_moderation is distinct from 'en_attente' or new.vues is distinct from 0 then
      raise exception 'Publication immediate interdite sans moderation';
    end if;
  else
    if new.statut_moderation is distinct from old.statut_moderation or new.vues is distinct from old.vues then
      raise exception 'Moderation reserve a l administration';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists videos_moderation_guard on public.videos;
create trigger videos_moderation_guard before insert or update on public.videos
  for each row execute function public.guard_video_moderation();

-- Séquestre atomique et décrément de stock sans survente
create or replace function public.decrementer_stock(p_produit_id uuid, p_quantite integer)
returns boolean language plpgsql security definer set search_path=public as $$
declare v_ok boolean;
begin
  update public.produits set stock = stock - p_quantite
  where id = p_produit_id and (stock is null or stock >= p_quantite)
  returning true into v_ok;
  return coalesce(v_ok, false);
end $$;

create or replace function public.confirmer_escrow(p_order_id uuid)
returns boolean language plpgsql security definer set search_path=public as $$
declare v_statut text; v_item record;
begin
  select statut_paiement into v_statut from public.commandes where id = p_order_id for update;
  if v_statut is null or v_statut <> 'en_attente' then return false; end if;
  for v_item in select produit_id, quantite from public.commande_items where commande_id = p_order_id loop
    if exists (select 1 from public.produits where id = v_item.produit_id and stock is not null and stock < v_item.quantite) then
      return false;
    end if;
  end loop;
  for v_item in select produit_id, quantite from public.commande_items where commande_id = p_order_id loop
    perform public.decrementer_stock(v_item.produit_id, v_item.quantite);
  end loop;
  update public.commandes set statut_paiement = 'bloque_escrow' where id = p_order_id;
  return true;
end $$;

-- M3 : journal d'audit non modifiable
drop policy if exists "admin_all_access_audit" on public.journal_audit;
create policy "admin_select_audit" on public.journal_audit for select using (public.is_admin());
create policy "admin_insert_audit" on public.journal_audit for insert with check (public.is_admin());
revoke update, delete on public.journal_audit from anon, authenticated;

-- C6 : idempotence des webhooks
create table if not exists public.webhooks_traites (
  transaction_id text primary key,
  reference text not null,
  traite_le timestamptz default now()
);
alter table public.webhooks_traites enable row level security;

-- H7 : un seul litige ouvert par commande
create unique index if not exists litiges_ouvert_unique
  on public.litiges (commande_id) where statut in ('en_cours', 'en_attente_commercant');

-- P0 : contrat parrainage utilisé par l'inscription et /admin/affiliation
alter table public.utilisateurs add column if not exists code_parrainage text unique;
alter table public.utilisateurs add column if not exists solde_parrainage numeric(12,0) default 0;
alter table public.utilisateurs add column if not exists adresse text;

create table if not exists public.transactions_parrainage (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references public.utilisateurs(id) on delete cascade,
  filleul_id uuid references public.utilisateurs(id) on delete set null,
  type text not null default 'inscription_parrain',
  montant numeric(12,0) not null default 0,
  statut text not null default 'en_attente',
  created_at timestamptz default now()
);
alter table public.transactions_parrainage enable row level security;
drop policy if exists "parrainage_select_own" on public.transactions_parrainage;
create policy "parrainage_select_own" on public.transactions_parrainage
  for select using (utilisateur_id = auth.uid() or public.is_admin());

create or replace function public.process_referral_bonus(parrain_code_param text, filleul_id_param uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_parrain uuid;
begin
  if parrain_code_param is null or filleul_id_param is null then return; end if;
  select id into v_parrain from public.utilisateurs where code_parrainage = parrain_code_param;
  if v_parrain is null or v_parrain = filleul_id_param then return; end if;
  insert into public.transactions_parrainage (utilisateur_id, filleul_id, type, montant)
  values (v_parrain, filleul_id_param, 'inscription_parrain', 200);
  update public.utilisateurs set solde_parrainage = coalesce(solde_parrainage, 0) + 200 where id = v_parrain;
end $$;

-- Paramètres plateforme (référence de calcul des commissions)
create table if not exists public.parametres_plateforme (
  id uuid primary key default gen_random_uuid(),
  commission_gratuite numeric default 15 not null,
  commission_premium numeric default 10 not null,
  prix_abonnement numeric default 15000 not null,
  seuil_retrait numeric default 2000 not null,
  mis_a_jour_le timestamptz default now(),
  mis_a_jour_par uuid
);
alter table public.parametres_plateforme enable row level security;
