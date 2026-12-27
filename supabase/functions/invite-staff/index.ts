import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.89.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !serviceKey || !anonKey) return json({ error: "Staff account service is not configured" }, 500);
    const token = req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return json({ error: "Please sign in again and retry" }, 401);
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const userClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid or expired. Sign in again." }, 401);
    const { data: actor, error: actorError } = await admin.from("profiles")
      .select("id, role, is_active").eq("id", authData.user.id).maybeSingle();
    if (actorError) { console.error("Could not verify staff creator", actorError); return json({ error: "Could not verify your account permissions" }, 500); }
    if (!actor?.is_active || !["owner", "manager"].includes(actor.role))
      return json({ error: "Only an active owner or manager can create staff accounts" }, 403);
    let body: { email?: string; full_name?: string; password?: string; role?: string };
    try { body = await req.json(); } catch { return json({ error: "Invalid request body" }, 400); }
    const email = String(body.email ?? "").trim().toLowerCase();
    const fullName = String(body.full_name ?? "").trim();
    const password = String(body.password ?? "");
    const role = String(body.role ?? "cashier");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid staff email address" }, 400);
    if (fullName.length < 2 || fullName.length > 100) return json({ error: "Staff name must be between 2 and 100 characters" }, 400);
    if (!(actor.role === "owner" ? ["cashier", "supervisor", "manager", "owner"] : ["cashier"]).includes(role)) return json({ error: "Choose a valid staff role" }, 400);
    if (actor.role === "manager" && role !== "cashier") return json({ error: "Managers can create cashier accounts only" }, 403);
    if (password.length < 10 || password.length > 128 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password))
      return json({ error: "Password must be 10–128 characters and include uppercase, lowercase and a number" }, 400);
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name: fullName },
    });
    if (createError || !created.user) {
      const message = createError?.message ?? "Could not create staff account";
      return json({ error: message }, /already|registered|exists/i.test(message) ? 409 : 400);
    }
    const { error: profileError } = await admin.from("profiles").upsert(
      { id: created.user.id, full_name: fullName, role, is_active: true }, { onConflict: "id" },
    );
    if (profileError) {
      console.error("Profile creation failed; rolling back Auth user", profileError);
      await admin.auth.admin.deleteUser(created.user.id);
      return json({ error: "Account was not completed because the staff profile could not be saved. Please retry." }, 500);
    }
    const { error: auditError } = await admin.from("audit_logs").insert({
      actor_id: actor.id, action: "staff.created", entity_type: "profile",
      entity_id: created.user.id, details: { email, role },
    });
    if (auditError) console.error("Staff created but audit log insert failed", auditError);
    return json({ success: true, user_id: created.user.id, email, role,
      message: role === "owner" ? "Boss account created. The new owner can sign in with this email and password." : "Staff account created. The employee can sign in with this email and password." });
  } catch (error) {
    console.error("Unexpected staff account error", error);
    return json({ error: "Unexpected server error while creating the staff account" }, 500);
  }
});