/**
 * Test script for client DB operations.
 * Run with:  node --env-file=.env.local scripts/test-client-actions.mjs
 *
 * Uses service-role key (bypasses RLS) to simulate what Server Actions do,
 * and verifies that INSERT/SELECT/DELETE work correctly against the schema.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// Parse .env.local manually (handles comments and blank lines)
const envPath = resolve(process.cwd(), ".env.local");
const envLines = readFileSync(envPath, "utf-8").split("\n");
for (const line of envLines) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIndex = trimmed.indexOf("=");
  if (eqIndex === -1) continue;
  const key = trimmed.slice(0, eqIndex).trim();
  const value = trimmed.slice(eqIndex + 1).trim();
  if (key && !(key in process.env)) process.env[key] = value;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("❌  Missing env vars. Make sure .env.local has NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ── helpers ──────────────────────────────────────────────────────────────────

function ok(label, value) {
  console.log(`✅  ${label}:`, JSON.stringify(value, null, 2));
}

function fail(label, error) {
  console.error(`❌  ${label}:`, error?.message ?? error);
  process.exit(1);
}

// ── 1. Find the test user ─────────────────────────────────────────────────────

console.log("\n── Step 1: Get current user from auth ──────────────────────────");

const { data: usersData, error: usersError } = await supabase.auth.admin.listUsers();
if (usersError) fail("listUsers", usersError);

if (usersData.users.length === 0) {
  fail("listUsers", "No users found in auth.users. Register first.");
}

// Pick the first user (or filter by email if you have multiple)
const user = usersData.users[0];
ok("Found user", { id: user.id, email: user.email });

// ── 2. getClients — should be empty ──────────────────────────────────────────

console.log("\n── Step 2: getClients() before insert ──────────────────────────");

const { data: before, error: beforeError } = await supabase
  .from("clients")
  .select("*")
  .eq("user_id", user.id)
  .order("created_at", { ascending: false });

if (beforeError) fail("getClients (before)", beforeError);
ok(`Clients count before insert`, before.length);

// ── 3. createClient — INSERT ──────────────────────────────────────────────────

console.log("\n── Step 3: createClient() ──────────────────────────────────────");

const { data: inserted, error: insertError } = await supabase
  .from("clients")
  .insert({
    user_id: user.id,
    name: "Test Client",
    profession: "עורך דין",
    tone: "מקצועי",
    language: "he",
    description: "לקוח בדיקה",
    is_active: true,
    enabled_platforms: ["linkedin", "facebook"],
    forbidden_words: [],
    disclaimer_mode: "none",
    disclaimer_text: null,
  })
  .select()
  .single();

if (insertError) fail("createClient", insertError);
ok("Inserted client", { id: inserted.id, name: inserted.name, profession: inserted.profession });

// ── 4. getClients — should have 1 more ───────────────────────────────────────

console.log("\n── Step 4: getClients() after insert ───────────────────────────");

const { data: after, error: afterError } = await supabase
  .from("clients")
  .select("id, name, profession, enabled_platforms, disclaimer_mode, created_at")
  .eq("user_id", user.id)
  .order("created_at", { ascending: false });

if (afterError) fail("getClients (after)", afterError);
ok(`Clients count after insert`, after.length);
ok("First client", after[0]);

// ── 5. Cleanup — DELETE the test record ──────────────────────────────────────

console.log("\n── Step 5: Cleanup — delete test client ────────────────────────");

const { error: deleteError } = await supabase
  .from("clients")
  .delete()
  .eq("id", inserted.id);

if (deleteError) fail("deleteClient", deleteError);
ok("Deleted client", inserted.id);

// ── Done ─────────────────────────────────────────────────────────────────────

console.log("\n✅  All checks passed — DB operations work correctly.\n");
