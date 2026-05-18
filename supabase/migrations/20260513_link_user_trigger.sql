-- =============================================================
-- Migration: Auto-link new users to pending team_members rows
-- Date: 2026-05-13
-- =============================================================
-- When a new user registers, look for any team_members row with
-- the same email and a NULL member_user_id, then link them.
-- This covers the common case where the admin creates the
-- record before the employee has a Supabase account.
-- =============================================================

CREATE OR REPLACE FUNCTION link_user_to_team()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE team_members
  SET
    member_user_id = NEW.id,
    accepted_at    = NOW(),
    updated_at     = NOW()
  WHERE member_email     = NEW.email
    AND member_user_id   IS NULL
    AND status           != 'suspended';

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_user_created ON auth.users;

CREATE TRIGGER on_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE PROCEDURE link_user_to_team();
