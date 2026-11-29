import { describe, expect, it } from "vitest";
import { decemberHandoverRows } from "./december-handover";
import { DEFAULT_ROTATION, resolveClassOperator } from "./shift-rotation";

const adjustments = decemberHandoverRows(["Alex", "Shad", "Victor"]).map((row) => ({
  ...row, created_at: "2026-11-29T15:15:00Z",
}));
const operator = (date: string, startTime: string) => resolveClassOperator({
  date, startTime, rotation: DEFAULT_ROTATION, adjustments,
}).operator;

describe("December handover", () => {
  it("keeps Robert's November 30 class at 19:30 with Victor", () => {
    expect(operator("2026-11-30", "19:30")).toBe("Victor");
  });
  it("keeps Robert's November 30 class at 20:30 with Victor", () => {
    expect(operator("2026-11-30", "20:30")).toBe("Victor");
  });
  it("keeps Alex on the last November Sunday weekend", () => {
    expect(operator("2026-11-29", "11:30")).toBe("Alex");
  });
  it("keeps Shad's Monday night and both December 1 after-midnight classes", () => {
    expect(operator("2026-11-30", "21:30")).toBe("Shad");
    expect(operator("2026-12-01", "00:00")).toBe("Shad");
    expect(operator("2026-12-01", "01:00")).toBe("Shad");
  });
  it("starts Alex's weekday assignment with Anna at 08:00 December 1", () => {
    expect(operator("2026-12-01", "08:00")).toBe("Alex");
  });
  it("starts Victor's night assignment with Isabel at 21:30 December 1", () => {
    expect(operator("2026-12-01", "21:30")).toBe("Victor");
  });
  it("keeps both Isabel Saturday evening classes with Shad", () => {
    expect(operator("2026-12-05", "20:45")).toBe("Shad");
    expect(operator("2026-12-05", "21:45")).toBe("Shad");
  });
  it("keeps both Monica Sunday evening classes with Shad", () => {
    expect(operator("2026-12-06", "20:30")).toBe("Shad");
    expect(operator("2026-12-06", "21:45")).toBe("Shad");
  });
  it("expires December adjustments before the new January shift day", () => {
    expect(operator("2027-01-01", "20:00")).toBe("Alex");
  });
  it("uses five distinct stable identities for repeat-safe application", () => {
    expect(new Set(adjustments.map((a) => a.id)).size).toBe(5);
  });
});