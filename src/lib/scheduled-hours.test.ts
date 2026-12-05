import { describe, expect, it } from "vitest";
import { formatScheduledHours, scheduledMinutesInMonth } from "./attendance";
import type { ScheduledShiftRow } from "./shifts.functions";

const row = (p: Partial<ScheduledShiftRow>) => ({ id: Math.random().toString(), day_of_week: 0, specific_date: null, start_time: "09:00", end_time: "14:00", ...p }) as ScheduledShiftRow;

describe("calendar scheduled hours tag", () => {
  it("formats whole and partial hours", () => {
    expect(formatScheduledHours(0)).toBe("0h");
    expect(formatScheduledHours(42 * 60)).toBe("42h");
    expect(formatScheduledHours(42 * 60 + 30)).toBe("42h 30m");
  });
  it("counts only shifts dated in the viewed month, overnight included", () => {
    const rows = [
      row({ specific_date: "2026-12-14", start_time: "14:30", end_time: "19:30" }),
      row({ specific_date: "2026-12-01", start_time: "21:30", end_time: "02:00" }),
      row({ specific_date: "2027-01-02" }),
    ];
    expect(scheduledMinutesInMonth(rows, new Date(2026, 11, 1))).toBe(5 * 60 + 4.5 * 60);
  });
});
