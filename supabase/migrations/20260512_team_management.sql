-- =============================================================
-- Migration: Team Management — Roles, Permissions, Client Access
-- Date: 2026-05-12
-- =============================================================

-- -------------------------------------------------------------
-- 1. team_members — update role constraint to include 'client'
-- -------------------------------------------------------------

ALTER TABLE team_members
DROP CONSTRAINT IF EXISTS team_members_role_check;

ALTER TABLE team_members
ADD CONSTRAINT team_members_role_check
CHECK (role IN ('content_manager', 'operations_manager', 'client_manager', 'client'));

-- -------------------------------------------------------------
-- 2. team_members — add permissions JSONB column
-- -------------------------------------------------------------

ALTER TABLE team_members
ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '{}';

-- -------------------------------------------------------------
-- 3. client_access — new table for client ↔ record mapping
-- -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS client_access (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_user_id    UUID        NOT NULL REFERENCES auth.users(id)  ON DELETE CASCADE,
  client_record_id  UUID        NOT NULL REFERENCES clients(id)     ON DELETE CASCADE,
  organization_owner UUID       NOT NULL REFERENCES auth.users(id)  ON DELETE CASCADE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (client_user_id, client_record_id)
);

-- -------------------------------------------------------------
-- 4. RLS — client_access
-- -------------------------------------------------------------

ALTER TABLE client_access ENABLE ROW LEVEL SECURITY;

-- Organization owner sees all their own rows
CREATE POLICY "owner_select_client_access"
  ON client_access FOR SELECT
  USING (organization_owner = auth.uid());

CREATE POLICY "owner_insert_client_access"
  ON client_access FOR INSERT
  WITH CHECK (organization_owner = auth.uid());

CREATE POLICY "owner_delete_client_access"
  ON client_access FOR DELETE
  USING (organization_owner = auth.uid());

-- Client user sees only their own access rows
CREATE POLICY "client_select_own_access"
  ON client_access FOR SELECT
  USING (client_user_id = auth.uid());

-- -------------------------------------------------------------
-- 5. Index for fast lookup by client_user_id
-- -------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_client_access_client_user
  ON client_access (client_user_id);

CREATE INDEX IF NOT EXISTS idx_client_access_org_owner
  ON client_access (organization_owner);
