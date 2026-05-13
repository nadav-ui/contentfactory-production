-- =============================================================
-- Migration: RLS — Team Member Access to Organization Data
-- Date: 2026-05-13
-- =============================================================
-- Allows active team members to read/write their organization
-- owner's clients, generations, and generated_content rows.
-- The subquery pattern is safe: team_members itself has its
-- own RLS policy that only exposes rows where member_user_id
-- matches the caller, preventing cross-org leakage.
-- =============================================================

-- -------------------------------------------------------------
-- clients
-- -------------------------------------------------------------

DROP POLICY IF EXISTS "Users can manage their own clients" ON clients;

CREATE POLICY "Users and team members can access clients" ON clients
FOR ALL USING (
  user_id = auth.uid()
  OR user_id IN (
    SELECT organization_owner
    FROM team_members
    WHERE member_user_id = auth.uid()
      AND status = 'active'
  )
);

-- -------------------------------------------------------------
-- generations
-- -------------------------------------------------------------

DROP POLICY IF EXISTS "Users can manage their own generations" ON generations;

CREATE POLICY "Users and team members can access generations" ON generations
FOR ALL USING (
  user_id = auth.uid()
  OR user_id IN (
    SELECT organization_owner
    FROM team_members
    WHERE member_user_id = auth.uid()
      AND status = 'active'
  )
);

-- -------------------------------------------------------------
-- generated_content
-- -------------------------------------------------------------

DROP POLICY IF EXISTS "Users can manage their own generated content" ON generated_content;

CREATE POLICY "Users and team members can access generated content" ON generated_content
FOR ALL USING (
  generation_id IN (
    SELECT id FROM generations
    WHERE user_id = auth.uid()
      OR user_id IN (
        SELECT organization_owner
        FROM team_members
        WHERE member_user_id = auth.uid()
          AND status = 'active'
      )
  )
);
