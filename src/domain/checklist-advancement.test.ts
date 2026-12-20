import { describe, expect, it } from "vitest";
import { advanceStartChecklist, advanceClassChecklist, setChecklistItemState, syncClassChecklists, buildShiftChecklists } from "./checklists";
import { DEFAULT_CHECKLISTS } from "./checklist-templates";
import { activeChecklistStage } from "@/lib/active-checklist-stage";
const inputs = ["a", "b"].map((classId) => ({ classId, className: "Class", teacherName: "Teacher", startTime: "12:00", endTime: "13:00", durationMinutes: 60 }));
function ready() {
  const snapshot = buildShiftChecklists(DEFAULT_CHECKLISTS, inputs);
  snapshot.start.items.forEach((i) => { i.completed = true; });
  snapshot.start.advancedAt = "saved";
  snapshot.classes.forEach((c) => c.items.forEach((i) => { i.completed = true; }));
  return snapshot;
}
const classes = [{ id: "a", startAt: 1, status: "completed" as const }, { id: "b", startAt: 2, status: "live" as const }];
describe("manual class progression", () => {
  it("keeps completed class focused indefinitely before Proceed", () => {
    expect(activeChecklistStage(ready(), classes)).toEqual({ section: "class", classId: "a" });
  });
  it("allows final review and correction before Proceed", () => {
    const snapshot = ready();
    const changed = setChecklistItemState(snapshot, { section: "class", classId: "a" }, snapshot.classes[0]!.items[0]!.id, false);
    expect(changed.classes[0]!.items[0]!.completed).toBe(false);
    expect(() => advanceClassChecklist(changed, "a", "saved")).toThrow("Complete the checklist");
  });
  it("advances only when explicitly requested", () => {
    const saved = advanceClassChecklist(ready(), "a", "saved");
    expect(activeChecklistStage(saved, classes)).toEqual({ section: "class", classId: "b" });
  });
  it("locks the previous checklist after Proceed including after reload", () => {
    const saved = JSON.parse(JSON.stringify(advanceClassChecklist(ready(), "a", "saved")));
    const changed = setChecklistItemState(saved, { section: "class", classId: "a" }, saved.classes[0].items[0].id, false);
    expect(changed.classes[0]!.items[0]!.completed).toBe(true);
  });
  it("opens End Shift only after the final manual action", () => {
    const saved = advanceClassChecklist(advanceClassChecklist(ready(), "a", "saved"), "b", "saved");
    expect(activeChecklistStage(saved, classes)).toEqual({ section: "end" });
    expect(saved.end.items.some(i => !i.completed)).toBe(true);
  });
  it("preserves locks when source classes are refreshed", () => {
    const saved = advanceClassChecklist(ready(), "a", "saved");
    const refreshed = syncClassChecklists(saved, DEFAULT_CHECKLISTS, inputs);
    expect(refreshed.classes[0]!.advancedAt).toBe("saved");
    expect(advanceClassChecklist(refreshed, "a", "later")).toBe(refreshed);
  });
});

describe("manual Start Shift progression", () => {
  function completedStart() {
    const snapshot = ready();
    delete snapshot.start.advancedAt;
    return snapshot;
  }
  it("waits on Start indefinitely even after every item is complete", () => {
    expect(activeChecklistStage(completedStart(), classes)).toEqual({ section: "start" });
  });
  it("allows corrections before Proceed and rejects advancement of unfinished items", () => {
    const snapshot = completedStart();
    const changed = setChecklistItemState(snapshot, { section: "start" }, snapshot.start.items[0]!.id, false);
    expect(changed.start.items[0]!.completed).toBe(false);
    expect(() => advanceStartChecklist(changed, "saved")).toThrow("Complete the checklist");
  });
  it("moves to the first class only on manual Proceed", () => {
    expect(activeChecklistStage(advanceStartChecklist(completedStart(), "saved"), classes)).toEqual({ section: "class", classId: "a" });
  });
  it("locks Start after Proceed and survives reload and source refresh", () => {
    const saved = advanceStartChecklist(completedStart(), "saved");
    const refreshed = syncClassChecklists(JSON.parse(JSON.stringify(saved)), DEFAULT_CHECKLISTS, inputs);
    expect(setChecklistItemState(refreshed, { section: "start" }, refreshed.start.items[0]!.id, false)).toBe(refreshed);
    expect(refreshed.start.advancedAt).toBe("saved");
    expect(advanceStartChecklist(refreshed, "later")).toBe(refreshed);
  });
  it("moves directly to End Shift if there are no eligible classes", () => {
    expect(activeChecklistStage(advanceStartChecklist(completedStart(), "saved"), [])).toEqual({ section: "end" });
  });
});
