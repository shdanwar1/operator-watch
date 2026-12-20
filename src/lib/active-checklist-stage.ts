import type { ShiftChecklists } from "@/domain/checklists";

export type ChecklistStage = { section: "start" } | { section: "class"; classId: string } | { section: "end" };
type StageClass = { id: string; startAt: number; status: "live" | "upcoming" | "completed" | "cancelled" };

/**
 * Presentation only: never changes class status or saved checklist completion.
 * A class checklist stays active until every item is ticked, even after the class time ends;
 * completed checklists wait for manual advancement; only cancelled classes are skipped, so the card never jumps ahead of unfinished work.
 */
export function activeChecklistStage(snapshot: ShiftChecklists | null, classes: StageClass[]): ChecklistStage {
  if (!snapshot || (snapshot.start.items.length > 0 && !snapshot.start.advancedAt)) return { section: "start" };
  const candidates = [...classes].sort((a, b) => a.startAt - b.startAt);
  const next = candidates.find((c) => {
    if (c.status === "cancelled") return false;
    const entry = snapshot.classes.find((item) => item.classId === c.id);
    return !!entry && entry.items.length > 0 && !entry.advancedAt;
  });
  return next ? { section: "class", classId: next.id } : { section: "end" };
}