import { describe, expect, it } from "vitest";
import { DEFAULT_ROTATION, resolveClassOperator } from "./shift-rotation";
import type { RotationAdjustment } from "./rotation-adjustments";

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