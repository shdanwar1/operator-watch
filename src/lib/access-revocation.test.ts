import { beforeEach, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  session: {} as Record<string, unknown>,
  active: true,
  admin: true,
  touched: [] as string[],
  updatedBy: null as [string, string] | null,
  classFilter: null as [string, string] | null,
}));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate = (data: unknown) => data;
  const chain = {
    inputValidator: (fn: typeof validate) => { validate = fn; return chain; },
    handler: (fn: (args: { data: unknown }) => unknown) => (args?: { data: unknown }) => fn({ data: validate(args?.data) }),
  };
  return chain;
} }));
vi.mock("@tanstack/react-start/server", () => ({ useSession: async () => ({ data: mock.session }) }));
vi.mock("./operator-active.server", () => ({
  assertActiveOperator: async (_name: string, requireAdmin = false) => {
    if (!mock.active || (requireAdmin && !mock.admin)) throw new Response("Forbidden", { status: 403 });
    return { id: "op-1", is_active: true, is_admin: mock.admin };
  },
}));
vi.mock("@/domain/timetable-sync.server", () => ({ runTimetableSync: async () => { mock.touched.push("sync"); return { ok: false, error: "x" }; } }));
vi.mock("./checklists.server", () => ({ readChecklistConfig: async () => { mock.touched.push("templates"); return {}; } }));
vi.mock("./gcal.server", () => ({
  loadOperatorCalendar: async () => { mock.touched.push("calendar"); return { displayName: "Shad", icsUrl: null, lastSyncAt: null }; },
  setClassStatus: async () => { mock.touched.push("status"); return {}; },
  addClassToShift: async () => { mock.touched.push("add"); return {}; },
  updateShiftClass: async () => { mock.touched.push("update"); return {}; },
  removeShiftClass: async () => { mock.touched.push("remove"); },
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => {
  mock.touched.push(table);
  const rows = table === "class_timecodes"
    ? [{ class_id: "c1", class_name: "Ballet", teacher_name: "B", class_date: null, state: { markers: [] }, updated_at: "t" }]
    : [];
  const result = { data: rows, error: null };
  const q: Record<string, unknown> = {
    select: () => q, order: () => q, limit: () => q, in: () => q,
    eq: (k: string, v: string) => { if (table === "operators") mock.updatedBy = [k, v]; return q; },
    ilike: (k: string, v: string) => { if (table === "calendar_classes") mock.classFilter = [k, v]; if (table === "operators") mock.updatedBy = [k, v]; return q; },
    update: () => q,
    then: (ok: (r: typeof result) => unknown) => Promise.resolve(result).then(ok),
  };
  return q;
} } }));

import { refreshLiveTimetable } from "./timetable.functions";
import { adminGetChecklistTemplates } from "./checklist-templates.functions";
import { addMyShiftClass, removeMyShiftClass, setMyCalendarUrl, setMyClassStatus, updateMyShiftClass } from "./gcal.functions";
import { listPastTimecodes } from "./timecode.functions";

const call = (fn: unknown, data?: unknown) => (fn as (a?: { data: unknown }) => Promise<unknown>)(data === undefined ? undefined : { data });

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "test-only-session-secret");
  mock.active = true; mock.admin = true; mock.touched = []; mock.updatedBy = null; mock.classFilter = null;
  mock.session = { siteUnlocked: true, username: "Boss", isAdmin: true };
});

it("stops a disabled administrator from refreshing the timetable", async () => {
  mock.active = false;
  await expect(call(refreshLiveTimetable)).rejects.toMatchObject({ status: 403 });
  expect(mock.touched).toEqual([]);
});
it("stops a demoted administrator from reading checklist templates", async () => {
  mock.admin = false;
  await expect(call(adminGetChecklistTemplates)).rejects.toThrow("Admin access required");
  expect(mock.touched).toEqual([]);
});
it("still lets an active administrator use both", async () => {
  await call(refreshLiveTimetable);
  await call(adminGetChecklistTemplates);
  expect(mock.touched).toEqual(["sync", "templates"]);
});
it("stops a disabled operator from changing classes or the calendar link", async () => {
  mock.session = { siteUnlocked: true, username: "Shad" };
  mock.active = false;
  const slot = { specificDate: "2026-12-20", startTime: "10:00", endTime: "11:00" };
  await expect(call(setMyClassStatus, { id: "c", status: "cancelled" })).rejects.toMatchObject({ status: 403 });
  await expect(call(addMyShiftClass, { shiftId: "s", dmcClassId: "d", ...slot })).rejects.toMatchObject({ status: 403 });
  await expect(call(updateMyShiftClass, { id: "c", startTime: "10:00" })).rejects.toMatchObject({ status: 403 });
  await expect(call(removeMyShiftClass, { id: "c" })).rejects.toMatchObject({ status: 403 });
  await expect(call(setMyCalendarUrl, { url: "" })).rejects.toMatchObject({ status: 403 });
  expect(mock.touched).toEqual([]);
});
it("saves a calendar link only on the signed-in operator's own record", async () => {
  mock.session = { siteUnlocked: true, username: "a_b" };
  await call(setMyCalendarUrl, { url: "" });
  expect(mock.updatedBy).toEqual(["id", "op-1"]);
});
it("looks up class times only among the operator's own classes", async () => {
  mock.session = { siteUnlocked: true, username: "a_b" };
  await call(listPastTimecodes);
  expect(mock.classFilter).toEqual(["operator", "a\\_b"]);
});
