import { describe, expect, it } from "vitest";
import { DEFAULT_ROTATION, planTimetableShifts, resolveClassOperator } from "./shift-rotation";
import type { RotationAdjustment } from "./rotation-adjustments";
import type { DmcTimetableSlot } from "./timetable";

const adjustment: RotationAdjustment = {
  id: "de142026-0000-4000-8000-000000000001",
  valid_from: "2026-12-13T23:00:00Z",
  valid_until: "2026-12-14T23:00:00Z",
  bucket: "day",
  weekday: 1,
  start_from: "12:30:00",
  start_to: "13:46:00",
  operator: "Shad",
  note: null,
  created_at: "2026-12-12T20:38:00Z",
};

function operatorAt(date: string, startTime: string) {
  return resolveClassOperator({ date, startTime, rotation: DEFAULT_ROTATION, adjustments: [adjustment] }).operator;
}

describe("December 14 Brigid Boden class reassignment", () => {
  it("combines all six Shad classes into one 12:00–19:30 shift", () => {
    const slots: DmcTimetableSlot[] = [
      ["12:30", 60], ["13:45", 60], ["15:00", 45],
      ["16:00", 45], ["17:00", 60], ["18:15", 60],
    ].map(([start, duration], index) => ({
      sourceSlotId: `class-${index}`, sourceClassId: `c-${index}`, sourceInstructorId: "i",
      dayLocal: 1, scheduleKey: "x", startTimeLocal: String(start),
      durationMinutes: Number(duration), active: true, resumesOn: null,
    }));
    const existingAfternoonSwap: RotationAdjustment = {
      ...adjustment, id: "e32efe93-ca8e-48c1-99e8-d5284b8eb924",
      start_from: "14:30:00", start_to: "19:30:00", created_at: "2026-12-05T16:28:43Z",
    };
    const plans = planTimetableShifts({
      slots, from: "2026-12-14", to: "2026-12-14", rotation: DEFAULT_ROTATION,
      adjustments: [adjustment, existingAfternoonSwap],
    });
    expect(plans).toHaveLength(1);
    expect(plans[0]).toMatchObject({ operator: "Shad", startTime: "12:00:00", endTime: "19:30:00" });
    expect(plans[0]?.classes).toHaveLength(6);
  });
  it("assigns the 12:30 Open Level class to Shad", () => {
    expect(operatorAt("2026-12-14", "12:30")).toBe("Shad");
  });
  it("assigns the 13:45 Beginner–Intermediate class to Shad", () => {
    expect(operatorAt("2026-12-14", "13:45")).toBe("Shad");
  });
  it("does not change assignments outside these class starts or on other dates", () => {
    for (const time of ["12:29", "13:46", "15:00", "16:00", "17:00", "18:15"]) {
      expect(operatorAt("2026-12-14", time)).toBe("Alex");
    }
    expect(operatorAt("2026-12-14", "21:30")).toBe("Victor");
    expect(operatorAt("2026-12-21", "12:30")).toBe("Alex");
    expect(operatorAt("2026-12-21", "13:45")).toBe("Alex");
  });
});