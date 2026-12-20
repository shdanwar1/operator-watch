import { describe, expect, it } from "vitest";
import { withDateActivations } from "./schedule-overrides";
import { isTimetableSlotOperationalOnDate } from "./timetable-resolver";
import { DEFAULT_ROTATION, planTimetableShifts } from "./shift-rotation";
import { buildOperatorBoard } from "./timetable-week";
import type { DmcTimetableSlot } from "./timetable";

const slots: DmcTimetableSlot[] = ["16:00", "17:15"].map((startTimeLocal) => ({
  sourceSlotId: `sun${startTimeLocal.replace(":", "")}`,
  sourceClassId: `class-${startTimeLocal}`,
  sourceInstructorId: "brigid",
  dayLocal: 0,
  scheduleKey: `sun${startTimeLocal.replace(":", "")}`,
  startTimeLocal,
  durationMinutes: 60,
  active: true,
  activeUntil: "2026-11-01",
  resumesOn: null,
}));
const activations = slots.map((s) => ({ slotId: s.sourceSlotId, date: "2026-12-20" }));

describe("December 20 date-only cutoff exceptions", () => {
  it("activates only the two selected classes today and preserves all recurring fields", () => {
    const before = structuredClone(slots);
    const other = { ...slots[0]!, sourceSlotId: "other" };
    const result = withDateActivations([...slots, other], activations);
    for (const s of result.slice(0, 2)) {
      expect(isTimetableSlotOperationalOnDate(s, "2026-12-20")).toBe(true);
      expect(isTimetableSlotOperationalOnDate(s, "2026-12-13")).toBe(false);
      expect(isTimetableSlotOperationalOnDate(s, "2026-12-27")).toBe(false);
      expect(s.activeUntil).toBe("2026-11-01");
    }
    expect(isTimetableSlotOperationalOnDate(result[2]!, "2026-12-20")).toBe(false);
    expect(slots).toEqual(before);
  });

  it("plans one Shad shift for the two classes and no later Sunday occurrences after fresh source reads", () => {
    const plan = () => planTimetableShifts({
      slots: withDateActivations(structuredClone(slots), activations),
      from: "2026-12-20", to: "2027-01-31", rotation: DEFAULT_ROTATION,
    });
    expect(planTimetableShifts({ slots: structuredClone(slots), from: "2026-12-20", to: "2027-01-31", rotation: DEFAULT_ROTATION })).toEqual([]);
    expect(plan()).toHaveLength(1);
    expect(plan()[0]).toMatchObject({ date: "2026-12-20", operator: "Shad", startTime: "15:30:00", endTime: "18:30:00" });
    expect(plan()[0]?.classes.map((c) => c.startTime)).toEqual(["16:00:00", "17:15:00"]);
  });

  it("shows both classes as active on the operator board", () => {
    const board = buildOperatorBoard({ weekDates: ["2026-12-20", "2026-12-27"],
      slots: withDateActivations(slots, activations), classes: [], instructors: [],
      occurrences: slots.map((s) => ({ id: s.sourceSlotId, specificDate: "2026-12-20",
        startTime: s.startTimeLocal, endTime: "18:15", dmcClassId: s.sourceClassId,
        dmcInstructorId: "brigid", status: "scheduled", scheduledShiftId: "worked", operator: "Shad" })),
      shifts: [{ id: "worked", assignedOperator: "Shad" }],
      classIdBySource: Object.fromEntries(slots.map((s) => [s.sourceClassId, s.sourceClassId])),
    });
    expect(board[0]?.cards.map((c) => c.active)).toEqual([true, true]);
    expect(board[0]?.cards.map((c) => c.operatorName)).toEqual(["Shad", "Shad"]);
    expect(board[1]?.cards.map((c) => c.active)).toEqual([false, false]);
  });

  it("does not replan the restored classes already attached to a protected worked shift", () => {
    expect(planTimetableShifts({ slots: withDateActivations(slots, activations),
      from: "2026-12-20", to: "2027-01-31", rotation: DEFAULT_ROTATION,
      excludedClassUids: new Set(slots.map((s) => `tt:${s.sourceSlotId}:2026-12-20`)),
    })).toEqual([]);
  });

  it("ignores invalid exceptions and does not override source-level suspension", () => {
    expect(withDateActivations(slots, [{ slotId: "sun1600", date: "2026-02-30" }])).toEqual(slots);
    expect(withDateActivations(slots, [{ slotId: "sun1600", date: "2026-12-20", cancelled: true }])).toEqual(slots);
    const suspended = withDateActivations([{ ...slots[0]!, active: false }], activations)[0]!;
    expect(isTimetableSlotOperationalOnDate(suspended, "2026-12-20")).toBe(false);
  });
});