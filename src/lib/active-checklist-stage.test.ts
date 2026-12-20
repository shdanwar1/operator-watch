import { describe, expect, it } from "vitest";
import { activeChecklistStage } from "./active-checklist-stage";
import type { ShiftChecklists } from "@/domain/checklists";

const item = (completed: boolean) => ({ id: "check", text: "Check microphone", completed });
function snapshot(startDone: boolean, firstDone: boolean, secondDone: boolean): ShiftChecklists {
  return {
    start: { items: [item(startDone)], ...(startDone ? { advancedAt: "saved" } : {}) }, end: { items: [item(false)] },
    classes: [
      { classId: "class1", type: "workout", className: "Stretch", teacherName: "Isabel", startTime: "14:00", endTime: "14:45", items: [item(firstDone)] },
      { classId: "class2", type: "ballet", className: "Ballet", teacherName: "Ulian", startTime: "15:00", endTime: "16:00", items: [item(secondDone)] },
    ],
  };
}
const classes = [
  { id: "class1", startAt: 1, status: "live" as const },
  { id: "class2", startAt: 2, status: "upcoming" as const },
];
describe("active checklist stage (presentation only)", () => {
  it("starts with Start Shift while any start item is unfinished", () => {
    expect(activeChecklistStage(snapshot(false, false, false), classes)).toEqual({ section: "start" });
  });
  it("opens the running class once Start Shift is complete", () => {
    expect(activeChecklistStage(snapshot(true, false, false), classes)).toEqual({ section: "class", classId: "class1" });
  });
  it("waits on a completed class until manual progression", () => {
    expect(activeChecklistStage(snapshot(true, true, false), classes)).toEqual({ section: "class", classId: "class1" });
    expect(classes[0]?.status).toBe("live");
  });
  it("does not open End Shift just because all classes are complete", () => {
    expect(activeChecklistStage(snapshot(true, true, true), classes)).toEqual({ section: "class", classId: "class1" });
  });
  it("skips cancelled classes", () => {
    expect(activeChecklistStage({ ...snapshot(true, false, true), classes: snapshot(true, false, true).classes.map(c => ({ ...c, advancedAt: "saved" })) }, [
      { id: "class1", startAt: 1, status: "cancelled" },
      { id: "class2", startAt: 2, status: "live" },
    ])).toEqual({ section: "end" });
  });
  it("keeps an ended class active until its checklist is finished, even when the next class is live", () => {
    expect(activeChecklistStage(snapshot(true, false, false), [
      { id: "class1", startAt: 1, status: "completed" },
      { id: "class2", startAt: 2, status: "live" },
    ])).toEqual({ section: "class", classId: "class1" });
  });
  it("orders the next checklist chronologically rather than by input order", () => {
    expect(activeChecklistStage(snapshot(true, false, false), [...classes].reverse())).toEqual({ section: "class", classId: "class1" });
  });
  it("reopens Start Shift if a previously completed item is unticked", () => {
    const saved = snapshot(true, true, false);
    saved.start = { items: [item(false)] };
    expect(activeChecklistStage(saved, classes)).toEqual({ section: "start" });
  });
  it("does not mutate snapshots and tolerates loading, empty and unsupported checklists", () => {
    const saved = snapshot(true, false, false);
    const before = JSON.stringify(saved);
    activeChecklistStage(saved, classes);
    expect(JSON.stringify(saved)).toBe(before);
    expect(activeChecklistStage(null, classes)).toEqual({ section: "start" });
    expect(activeChecklistStage({ start: { items: [] }, classes: [], end: { items: [] } }, classes)).toEqual({ section: "end" });
  });
});