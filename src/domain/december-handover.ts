import { validateAdjustment, type AdjustmentInput } from "./rotation-adjustments";

/** One-time, explicitly applied handover rows; never seed on page load. */
export const DECEMBER_HANDOVER: { id: string; input: AdjustmentInput }[] = [
  { id: "dec20260-0000-4000-8000-000000000001", input: {
    operator: "Alex", validFrom: "2026-11-29T00:00", validUntil: "2026-11-30T03:00",
    bucket: "weekend", weekday: null, startFrom: null, startTo: null,
    note: "December handover: Alex's last November weekend shift is Sunday 29 November.",
  } },
  { id: "dec20260-0000-4000-8000-000000000002", input: {
    operator: "Shad", validFrom: "2026-11-30T21:00", validUntil: "2026-12-01T03:00",
    bucket: "night", weekday: null, startFrom: null, startTo: null,
    note: "November–December handover: Shad retains Monday night, including Tuesday 1 December 00:00 and 01:00. Missing Annalisa timetable classes still need confirmation.",
  } },
  { id: "dec20260-0000-4000-8000-000000000003", input: {
    operator: "Alex", validFrom: "2026-12-01T03:00", validUntil: "2027-01-01T03:00",
    bucket: "day", weekday: null, startFrom: null, startTo: null,
    note: "December weekday shifts (Monday–Thursday): Alex, starting with Anna on 1 December at 08:00.",
  } },
  { id: "dec20260-0000-4000-8000-000000000004", input: {
    operator: "Victor", validFrom: "2026-12-01T03:00", validUntil: "2027-01-01T03:00",
    bucket: "night", weekday: null, startFrom: null, startTo: null,
    note: "December night shifts: Victor, starting with Isabel on 1 December at 21:30. November 30 night remains Shad's.",
  } },
  { id: "dec20260-0000-4000-8000-000000000005", input: {
    operator: "Shad", validFrom: "2026-12-01T03:00", validUntil: "2027-01-01T03:00",
    bucket: "weekend", weekday: null, startFrom: null, startTo: null,
    note: "December weekends: Shad, including Isabel Saturday 20:45/21:45 and Monica Sunday 20:30/21:45. Dec 5–6 Christmas special: keep both days flexible; details pending.",
  } },
];

export function decemberHandoverRows(operators: string[]) {
  return DECEMBER_HANDOVER.map(({ id, input }) => ({ id, ...validateAdjustment(input, operators) }));
}