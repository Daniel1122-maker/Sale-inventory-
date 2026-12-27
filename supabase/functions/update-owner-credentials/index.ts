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
    if (!url || !serviceKey || !anonKey) return json({ error: "Owner account service is not configured" }, 500);
    const token = req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return json({ error: "Please sign in again and retry" }, 401);

    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const userClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user?.email) return json({ error: "Your session is invalid. Sign in again." }, 401);

    const { data: actor, error: actorError } = await admin.from("profiles")
      .select("id,role,is_active").eq("id", authData.user.id).maybeSingle();
    if (actorError) {
      console.error("Owner profile lookup failed", actorError);
      return json({ error: "Could not verify owner permissions" }, 500);
    }
    if (!actor?.is_active || actor.role !== "owner") return json({ error: "Only an active owner can change owner login details" }, 403);

    let body: { email?: string; current_password?: string; new_password?: string };
    try { body = await req.json(); } catch { return json({ error: "Invalid request body" }, 400); }
    const requestedEmail = String(body.email ?? "").trim().toLowerCase();
    const currentPassword = String(body.current_password ?? "");
    const newPassword = String(body.new_password ?? "");
    const emailChanged = !!requestedEmail && requestedEmail !== authData.user.email.toLowerCase();
    const passwordChanged = !!newPassword;
    if (!emailChanged && !passwordChanged) return json({ error: "Enter a new email address or a new password" }, 400);
    if (!currentPassword) return json({ error: "Enter your current password to confirm this change" }, 400);
    if (emailChanged && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestedEmail)) return json({ error: "Enter a valid email address" }, 400);
    if (passwordChanged && (newPassword.length < 10 || newPassword.length > 128 || !/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)))
      return json({ error: "New password must be 10–128 characters and include uppercase, lowercase and a number" }, 400);

    const { error: reauthError } = await userClient.auth.signInWithPassword({
      email: authData.user.email, password: currentPassword,
    });
    if (reauthError) return json({ error: "Current password is incorrect. No changes were made." }, 401);

    const updates: { email?: string; email_confirm?: boolean; password?: string } = {};
    if (emailChanged) { updates.email = requestedEmail; updates.email_confirm = true; }
    if (passwordChanged) updates.password = newPassword;
    const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(authData.user.id, updates);
    if (updateError || !updated.user) {
      const message = updateError?.message ?? "Could not update owner login details";
      return json({ error: /already|registered|exists/i.test(message) ? "That email address is already in use." : message }, 400);
    }

    const { error: auditError } = await admin.from("audit_logs").insert({
      actor_id: actor.id, action: "owner.credentials_updated", entity_type: "profile",
      entity_id: actor.id, details: { email_changed: emailChanged, password_changed: passwordChanged },
    });
    if (auditError) console.error("Owner credentials updated but audit log failed", auditError);
    return json({
      success: true,
      email: updated.user.email ?? authData.user.email,
      email_changed: emailChanged,
      password_changed: passwordChanged,
      message: "Owner login details updated successfully.",
    });
  } catch (error) {
    console.error("Unexpected owner account update error", error);
    return json({ error: "Unexpected server error while updating owner login details" }, 500);
  }
});