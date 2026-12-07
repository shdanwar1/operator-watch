/**
 * Notes for display lifecycle: a local draft is only published to the shared
 * Studio Display state on Send, and cleared on Cancel. Typing never touches
 * shared state.
 */

/** The active session alone decides whether the notes editor is usable. */
export function notesControlAvailable(state: { active?: boolean }): boolean {
  return state.active === true;
}

/** Returns the patch to publish, or null when the draft is empty. */
export function sendNotePatch(draft: string): { notes: string } | null {
  const text = draft.trim();
  return text ? { notes: text } : null;
}

export function cancelNotePatch(): { notes: string } {
  return { notes: "" };
}

/** Derive the suggestion from this session, never from a previous teacher. */
export function micAdjustmentMessage(teacherName?: string): string {
  const name = teacherName?.trim();
  const firstName = name && name !== "—" && name !== "-" ? name.split(/\s+/)[0] : "";
  return firstName
    ? `Hi ${firstName}, please adjust your mic!`
    : "Please adjust your mic!";
}
