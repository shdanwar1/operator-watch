/** Re-checks the operator row on every action so a retained cookie loses access once deactivated or demoted. */
export async function assertActiveOperator(username: string, requireAdmin = false) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const name = username.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data, error } = await supabaseAdmin
    .from("operators").select("id, is_active, is_admin").ilike("username", name).maybeSingle();
  if (error) throw new Response("Could not verify operator", { status: 503 });
  if (!data || !data.is_active) throw new Response("Forbidden", { status: 403 });
  if (requireAdmin && !data.is_admin) throw new Response("Admin access required", { status: 403 });
  return data as { id: string; is_active: boolean; is_admin: boolean };
}
