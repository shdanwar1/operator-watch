import { createServerFn } from "@tanstack/react-start";
import { isAllowedPushEndpoint } from "./push-endpoint";
import { useSession } from "@tanstack/react-start/server";

/**
 * Web Push subscription management for the signed-in operator.
 *
 * Devices register their push endpoint here; the dispatcher (cron) sends to
 * them later, so notifications arrive with the app closed.
 */

type GateSession = { siteUnlocked?: boolean; username?: string; isAdmin?: boolean };

function getSessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password) throw new Error("SESSION_SECRET is not set");
  return {
    password,
    name: "site-gate",
    maxAge: 60 * 60 * 24 * 30,
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
  };
}

async function requireOperatorId() {
  const session = await useSession<GateSession>(getSessionConfig());
  const username = session.data.username ?? "";
  if (!session.data.siteUnlocked || !username) {
    throw new Response("Unauthorized", { status: 401 });
  }
  const { resolveByUsername } = await import("@/domain/operator-resolver.server");
  const operator = await resolveByUsername(username);
  if (!operator) throw new Response("Unauthorized", { status: 401 });
  return { operatorId: operator.id, username };
}

/** The VAPID public key the browser needs to create a subscription. */
export const getPushPublicKey = createServerFn({ method: "GET" }).handler(async () => {
  return { publicKey: process.env["VAPID_PUBLIC_KEY"] ?? null };
});

type SubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
  platform?: string;
  deviceType?: string;
  browser?: string;
  label?: string;
};

function validateSubscription(data: SubscriptionInput): SubscriptionInput {
  const endpoint = String(data?.endpoint ?? "");
  const p256dh = String(data?.p256dh ?? "");
  const auth = String(data?.auth ?? "");
  if (!isAllowedPushEndpoint(endpoint) || endpoint.length > 2000) {
    throw new Error("Invalid push endpoint");
  }
  if (!p256dh || p256dh.length > 500 || !auth || auth.length > 500) {
    throw new Error("Invalid push keys");
  }
  return {
    endpoint,
    p256dh,
    auth,
    userAgent: String(data?.userAgent ?? "").slice(0, 300) || undefined,
    platform: String(data?.platform ?? "").slice(0, 100) || undefined,
    deviceType: String(data?.deviceType ?? ""),
    browser: String(data?.browser ?? "").slice(0, 60) || undefined,
    label: String(data?.label ?? "").slice(0, 80) || undefined,
  };
}

export const registerPushSubscription = createServerFn({ method: "POST" })
  .inputValidator(validateSubscription)
  .handler(async ({ data }) => {
    const { operatorId } = await requireOperatorId();
    // Notifications are for phones/tablets only; desktop browsers are refused.
    if (data.deviceType !== "mobile" && data.deviceType !== "tablet") {
      throw new Error("Notifications are available on mobile devices only.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // A device belongs to exactly one operator. An endpoint already owned by
    // someone else may only be taken over when the caller proves possession
    // of that same device by presenting its matching encryption keys.
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("push_subscriptions")
      .select("operator_id, p256dh, auth")
      .eq("endpoint", data.endpoint)
      .maybeSingle();
    if (existingError) throw new Error(existingError.message);
    const prior = existing as { operator_id: string; p256dh: string; auth: string } | null;
    if (prior && prior.operator_id !== operatorId) {
      if (prior.p256dh !== data.p256dh || prior.auth !== data.auth) {
        throw new Error("This device could not be registered. Please try again.");
      }
    }

    const { error } = await supabaseAdmin.from("push_subscriptions").upsert(
      {
        operator_id: operatorId,
        endpoint: data.endpoint,
        p256dh: data.p256dh,
        auth: data.auth,
        user_agent: data.userAgent ?? null,
        platform: data.platform ?? null,
        device_type: data.deviceType,
        browser: data.browser ?? null,
        device_label: data.label ?? null,
        last_seen_at: new Date().toISOString(),
        disabled_at: null,
      } as never,
      { onConflict: "endpoint" },
    );
    if (error) throw new Error(error.message);

    // Confirm the row really is stored for this operator before the UI says "On".
    const { data: stored, error: readError } = await supabaseAdmin
      .from("push_subscriptions")
      .select("endpoint")
      .eq("operator_id", operatorId)
      .eq("endpoint", data.endpoint)
      .is("disabled_at", null)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!stored) throw new Error("The device could not be saved. Please try again.");
    return { ok: true, endpoint: data.endpoint };
  });

export const unregisterPushSubscription = createServerFn({ method: "POST" })
  .inputValidator((data: { endpoint: string }) => ({ endpoint: String(data?.endpoint ?? "") }))
  .handler(async ({ data }) => {
    const { operatorId } = await requireOperatorId();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("push_subscriptions")
      .delete()
      .eq("operator_id", operatorId)
      .eq("endpoint", data.endpoint);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export type PushDevice = { endpoint: string; label: string; lastSeenAt: string };

/** The devices this operator currently receives notifications on. */
export const getMyPushStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { operatorId } = await requireOperatorId();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { detectDevice } = await import("./device-info");
  const { data, error } = await supabaseAdmin
    .from("push_subscriptions")
    .select("endpoint, device_label, user_agent, last_seen_at")
    .eq("operator_id", operatorId)
    .is("disabled_at", null)
    .order("last_seen_at", { ascending: false });
  if (error) throw new Error(error.message);
  const devices: PushDevice[] = (data ?? []).map((r) => {
    const row = r as { endpoint: string; device_label: string | null; user_agent: string | null; last_seen_at: string };
    return {
      endpoint: row.endpoint,
      label: row.device_label ?? detectDevice(row.user_agent ?? "").label,
      lastSeenAt: row.last_seen_at,
    };
  });
  return { devices };
});

/** Removes every notification device of the signed-in operator. */
export const clearMyPushDevices = createServerFn({ method: "POST" }).handler(async () => {
  const { operatorId } = await requireOperatorId();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("push_subscriptions").delete().eq("operator_id", operatorId);
  if (error) throw new Error(error.message);
  return { ok: true };
});

/** Sends a test notification to every device of the signed-in operator. */
export const sendTestPush = createServerFn({ method: "POST" }).handler(async () => {
  const { operatorId } = await requireOperatorId();
  const { sendToOperator } = await import("./push.server");
  return sendToOperator(operatorId, {
    title: "Notifications are on",
    body: "You'll get shift reminders here, even when the app is closed.",
    tag: "test",
    url: "/",
  });
});

/**
 * Detaches this device's endpoint from *any* operator.
 *
 * Called at sign-out: the browser may next be used by a different operator,
 * and a subscription must never outlive the session that created it.
 */
export const releasePushEndpoint = createServerFn({ method: "POST" })
  .inputValidator((data: { endpoint: string }) => ({ endpoint: String(data?.endpoint ?? "") }))
  .handler(async ({ data }) => {
    if (!/^https:\/\//.test(data.endpoint)) return { ok: true };
    const { operatorId } = await requireOperatorId();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("push_subscriptions")
      .delete()
      .eq("operator_id", operatorId)
      .eq("endpoint", data.endpoint);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
