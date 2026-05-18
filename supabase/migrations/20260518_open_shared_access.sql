-- =============================================================
-- Migration: Open shared access — any authenticated user sees all data
-- Date: 2026-05-18
-- =============================================================
-- Replaces the team-member-based RLS with simple "logged in = full access".
-- All employees share one workspace; no per-user isolation.
-- =============================================================

-- clients
DROP POLICY IF EXISTS "Users and team members can access clients" ON clients;
DROP POLICY IF EXISTS "Users can manage their own clients" ON clients;

CREATE POLICY "Authenticated users can access all clients" ON clients
FOR ALL USING (auth.uid() IS NOT NULL);

-- generations
DROP POLICY IF EXISTS "Users and team members can access generations" ON generations;
DROP POLICY IF EXISTS "Users can manage their own generations" ON generations;

CREATE POLICY "Authenticated users can access all generations" ON generations
FOR ALL USING (auth.uid() IS NOT NULL);

-- generated_content
DROP POLICY IF EXISTS "Users and team members can access generated content" ON generated_content;
DROP POLICY IF EXISTS "Users can manage their own generated content" ON generated_content;

CREATE POLICY "Authenticated users can access all generated content" ON generated_content
FOR ALL USING (auth.uid() IS NOT NULL);

-- profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;

CREATE POLICY "Authenticated users can view all profiles" ON profiles
FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own profile" ON profiles
FOR UPDATE USING (id = auth.uid());
