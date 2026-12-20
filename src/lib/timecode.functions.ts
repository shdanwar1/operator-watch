import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { durationBetween, type TimecodeState } from "./timecode";

type GateSession = { siteUnlocked?: boolean; username?: string; isAdmin?: boolean };

async function requireOperator() {
  const password = process.env.SESSION_SECRET;
  if (!password) throw new Error("SESSION_SECRET is not set");
  const session = await useSession<GateSession>({
    password,
    name: "site-gate",
    maxAge: 60 * 60 * 24 * 30,
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
  });
  if (!session.data.siteUnlocked) throw new Response("Unauthorized", { status: 401 });
  const username = session.data.username ?? null;
  if (!username || session.data.isAdmin) throw new Response("Forbidden", { status: 403 });
  const { assertActiveOperator } = await import("./operator-active.server");
  await assertActiveOperator(username);
  return username;
}

/** Existing timecode rows may only be changed by the operator who saved them. */
async function assertOwnsOrNew(
  db: (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"],
  classId: string,
  operator: string,
) {
  const { data: row, error } = await db
    .from("class_timecodes")
    .select("operator")
    .eq("class_id", classId)
    .maybeSingle();
  if (error) throw new Error("Could not verify timecode");
  if (row && row.operator.trim().toLowerCase() !== operator.trim().toLowerCase()) {
    throw new Response("Forbidden", { status: 403 });
  }
}

const id = (v: unknown) => {
  const s = String(v ?? "");
  if (!s || s.length > 128) throw new Error("Invalid classId");
  return s;
};

export const getClassTimecode = createServerFn({ method: "POST" })
  .inputValidator((d: { classId: string }) => ({ classId: id(d?.classId) }))
  .handler(async ({ data }): Promise<TimecodeState | null> => {
    const operator = await requireOperator();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("class_timecodes")
      .select("state")
      .eq("class_id", data.classId)
      .eq("operator", operator)
      .maybeSingle();
    if (error) throw new Error("Could not load timecode");
    return (row?.state as TimecodeState | undefined) ?? null;
  });

export const saveClassTimecode = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      classId: string;
      className?: string;
      teacherName?: string;
      date?: string;
      state: TimecodeState;
    }) => {
      const s = d?.state;
      if (!s || !Array.isArray(s.markers) || s.markers.length > 2000) throw new Error("Invalid state");
      const date = d.date && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : null;
      return {
        classId: id(d.classId),
        className: String(d.className ?? "").slice(0, 200),
        teacherName: String(d.teacherName ?? "").slice(0, 200),
        date,
        state: {
          runningSince: typeof s.runningSince === "number" ? s.runningSince : null,
          elapsedMs: Number(s.elapsedMs) || 0,
          markers: s.markers.map((m) => ({
            id: String(m.id).slice(0, 64),
            frames: Math.max(0, Math.floor(Number(m.frames) || 0)),
            kind: m.kind,
            note: String(m.note ?? "").slice(0, 500),
            ...(typeof m.at === "number" && Number.isFinite(m.at) ? { at: m.at } : {}),
          })),
          ...(s.anchor && Number.isFinite(Number(s.anchor.at)) && Number.isFinite(Number(s.anchor.frames))
            ? { anchor: { at: Number(s.anchor.at), frames: Math.max(0, Math.floor(Number(s.anchor.frames))) } }
            : {}),
        } as TimecodeState,
      };
    },
  )
  .handler(async ({ data }) => {
    const operator = await requireOperator();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertOwnsOrNew(supabaseAdmin, data.classId, operator);
    const { error } = await supabaseAdmin.from("class_timecodes").upsert({
      class_id: data.classId,
      operator,
      class_name: data.className || null,
      teacher_name: data.teacherName || null,
      class_date: data.date,
      state: data.state as never,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Could not save timecode");
    return { ok: true };
  });

export type PastTimecode = {
  classId: string;
  className: string | null;
  teacherName: string | null;
  date: string | null;
  start: string | null;
  end: string | null;
  updatedAt: string;
  state: TimecodeState;
};

/** Only the operator who saved a session may delete it. */
export const deleteClassTimecode = createServerFn({ method: "POST" })
  .inputValidator((d: { classId: string }) => ({ classId: id(d?.classId) }))
  .handler(async ({ data }) => {
    const operator = await requireOperator();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertOwnsOrNew(supabaseAdmin, data.classId, operator);
    const { error } = await supabaseAdmin.from("class_timecodes").delete().eq("class_id", data.classId);
    if (error) throw new Error("Could not delete timecode");
    return { ok: true };
  });

/** All saved timecode sessions, newest first, plus ids the list deliberately hides. */
export const listPastTimecodes = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ rows: PastTimecode[]; hiddenIds: string[] }> => {
    const operator = await requireOperator();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("class_timecodes")
      .select("class_id, class_name, teacher_name, class_date, state, updated_at")
      .eq("operator", operator)
      .order("updated_at", { ascending: false })
      .limit(300);
    if (error) throw new Error("Could not load timecodes");
    // Ids of every saved session, so the device library never resurfaces a
    // server-hidden session (non-ballet class, or beyond the 300-row cap) as
    // an unnamed local-only draft.
    const { data: allRows, error: idsError } = await supabaseAdmin
      .from("class_timecodes")
      .select("class_id")
      .eq("operator", operator);
    if (idsError) throw new Error("Could not load timecodes");
    const ids = (rows ?? []).map((r) => r.class_id);
    const times = new Map<string, { start: string; end: string }>();
    if (ids.length) {
      const { data: cls } = await supabaseAdmin
        .from("calendar_classes")
        .select("id, start_time, end_time")
        .in("id", ids)
        // Only the operator's own classes: a saved id must not reveal another operator's schedule.
        .ilike("operator", operator.replace(/[\\%_]/g, (c) => `\\${c}`));
      for (const c of cls ?? []) times.set(c.id, { start: c.start_time.slice(0, 5), end: c.end_time.slice(0, 5) });
    }
    const visible = (rows ?? [])
      .map((r) => ({
        classId: r.class_id,
        className: r.class_name,
        teacherName: r.teacher_name,
        date: r.class_date,
        start: times.get(r.class_id)?.start ?? null,
        end: times.get(r.class_id)?.end ?? null,
        updatedAt: r.updated_at,
        state: r.state as unknown as TimecodeState,
      }))
      .filter((r) => Array.isArray(r.state?.markers))
      // Ballet-only: a save whose class is a known length other than 60 minutes is
      // no longer listed. The row itself is kept, so nothing is lost if a class
      // length changes; saves with no class row left are still shown.
      .filter((r) => !(r.start && r.end && durationBetween(r.start, r.end) !== 60));
    const shown = new Set(visible.map((r) => r.classId));
    const hiddenIds = (allRows ?? []).map((r) => r.class_id).filter((cid) => !shown.has(cid));
    return { rows: visible, hiddenIds };
  },
);
