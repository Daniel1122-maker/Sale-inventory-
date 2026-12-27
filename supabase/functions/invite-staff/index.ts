import { withSupabase } from "npm:@supabase/server@1";
import { createClient } from "npm:@supabase/supabase-js@2.89.0";

type InviteBody = { email?: string; full_name?: string; role?: "cashier" | "supervisor" | "manager" };

export default {
  fetch: withSupabase({ auth: "publishable" }, async (req, ctx) => {
    if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    let body: InviteBody;
    try { body = await req.json(); } catch { return Response.json({ error: "Invalid JSON body" }, { status: 400 }); }

    const email = String(body.email ?? "").trim().toLowerCase();
    const fullName = String(body.full_name ?? "").trim();
    const requestedRole = body.role ?? "cashier";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Enter a valid staff email address" }, { status: 400 });
    if (fullName.length < 2 || fullName.length > 100) return Response.json({ error: "Staff name must be between 2 and 100 characters" }, { status: 400 });
    if (!["cashier", "supervisor", "manager"].includes(requestedRole)) return Response.json({ error: "Invalid staff role" }, { status: 400 });

    const authorization = req.headers.get("Authorization") ?? "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!token || token === authorization) return Response.json({ error: "A signed-in staff session is required" }, { status: 401 });

    const projectUrl = Deno.env.get("SUPABASE_URL");
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
    const publishableKey = publishableKeys.default ?? Deno.env.get("SUPABASE_ANON_KEY");
    if (!projectUrl || !publishableKey) return Response.json({ error: "Supabase function environment is not configured" }, { status: 500 });

    const userClient = createClient(projectUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } }
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return Response.json({ error: "Your session is invalid or expired" }, { status: 401 });

    const { data: actor, error: actorError } = await ctx.supabaseAdmin.from("profiles")
      .select("id,role,is_active").eq("id", authData.user.id).maybeSingle();
    if (actorError || !actor?.is_active || !["owner","manager"].includes(actor.role)) {
      return Response.json({ error: "Only an active owner or manager can invite staff" }, { status: 403 });
    }
    if (actor.role === "manager" && requestedRole !== "cashier") {
      return Response.json({ error: "Managers can invite cashier accounts only" }, { status: 403 });
    }

    const { data: invited, error: inviteError } = await ctx.supabaseAdmin.auth.admin.inviteUserByEmail(email, { data: { full_name: fullName } });
    if (inviteError || !invited.user) return Response.json({ error: inviteError?.message ?? "Invitation could not be sent" }, { status: 409 });

    const { error: profileError } = await ctx.supabaseAdmin.from("profiles")
      .upsert({ id: invited.user.id, full_name: fullName, role: requestedRole, is_active: true }, { onConflict: "id" });
    if (profileError) return Response.json({ invited: true, profile_updated: false, email, message: "Invitation sent, but the staff profile could not be updated. Contact the owner." }, { status: 500 });

    await ctx.supabaseAdmin.from("audit_logs").insert({
      actor_id: actor.id, action: "staff.invited", entity_type: "profile",
      entity_id: invited.user.id, details: { email, role: requestedRole }
    });
    return Response.json({ invited: true, email, role: requestedRole, message: "Invitation email sent successfully." });
  })
};
