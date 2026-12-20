import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getMyShiftChecklists, setMyChecklistItem, getMyChecklistSyncTopic, advanceMyClassChecklist, advanceMyStartChecklist } from "@/lib/checklists.functions";
import { setChecklistItemState, type ShiftChecklists } from "@/domain/checklists";
import { supabase } from "@/integrations/supabase/client";
import { connectChecklistLiveSync } from "@/lib/checklist-live-sync";

export type ChecklistTarget =
  | { section: "start" }
  | { section: "end" }
  | { section: "class"; classId: string };
type Pending = { target: ChecklistTarget; itemId: string; completed: boolean };

/** Ordered optimistic writes, with protected readback when another device changes the shift. */
export function useShiftChecklists(shiftId: string | null) {
  const read = useServerFn(getMyShiftChecklists);
  const write = useServerFn(setMyChecklistItem);
  const advanceWrite = useServerFn(advanceMyClassChecklist);
  const advanceStartWrite = useServerFn(advanceMyStartChecklist);
  const [advancing, setAdvancing] = useState(false);
  const topic = useServerFn(getMyChecklistSyncTopic);
  const [checklists, setChecklists] = useState<ShiftChecklists | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const active = useRef(shiftId);
  active.current = shiftId;
  const confirmed = useRef<ShiftChecklists | null>(null);
  const pending = useRef<Pending[]>([]);
  const queue = useRef(Promise.resolve());
  const loadedFor = useRef<string | null>(null);
  const request = useRef(0);
  const revision = useRef(0);

  const project = useCallback(() => {
    const snapshot = confirmed.current;
    setChecklists(
      snapshot
        ? pending.current.reduce(
            (cur, op) => setChecklistItemState(cur, op.target, op.itemId, op.completed),
            snapshot,
          )
        : null,
    );
  }, []);

  const refresh = useCallback(
    (id: string, silent = false) => {
      const ticket = ++request.current;
      const version = revision.current;
      if (!silent) setLoading(true);
      setLoadError(false);
      read({ data: { shiftId: id } })
        .then((value) => {
          if (active.current !== id || ticket !== request.current || version !== revision.current)
            return;
          confirmed.current = value;
          project();
        })
        .catch(() => {
          if (active.current !== id || ticket !== request.current) return;
          // Keep the last good snapshot; only surface an error when nothing is shown.
          if (!confirmed.current) setLoadError(true);
          else if (!silent) toast.error("Could not refresh checklists");
        })
        .finally(() => {
          if (active.current === id && ticket === request.current) setLoading(false);
        });
    },
    [read, project],
  );

  useEffect(() => {
    if (loadedFor.current === shiftId) return;
    loadedFor.current = shiftId;
    confirmed.current = null;
    pending.current = [];
    setChecklists(null);
    setLoadError(false);
    if (shiftId) refresh(shiftId);
    else setLoading(false);
  }, [shiftId, refresh]);

  useEffect(() => {
    if (!shiftId) return;
    const catchUp = () => { if (!document.hidden) refresh(shiftId, true); };
    const disconnect = connectChecklistLiveSync(
      supabase,
      () => topic({ data: { shiftId } }),
      () => refresh(shiftId, true),
    );
    window.addEventListener("focus", catchUp);
    window.addEventListener("online", catchUp);
    document.addEventListener("visibilitychange", catchUp);
    return () => {
      disconnect();
      window.removeEventListener("focus", catchUp);
      window.removeEventListener("online", catchUp);
      document.removeEventListener("visibilitychange", catchUp);
    };
  }, [shiftId, topic, refresh]);

  const sameTarget = (a: ChecklistTarget, b: ChecklistTarget) =>
    a.section === b.section &&
    (a.section !== "class" || b.section !== "class" || a.classId === b.classId);

  const toggleItem = useCallback(
    (target: ChecklistTarget, itemId: string, completed: boolean) => {
      if (!shiftId || !confirmed.current) return;
      const id = shiftId;
      const operation: Pending = { target, itemId, completed };
      pending.current.push(operation);
      project();
      queue.current = queue.current.then(async () => {
        const superseded = pending.current.some(
          (op) => op !== operation && sameTarget(op.target, target) && op.itemId === itemId,
        );
        // A newer click on the same item is already queued — its final state wins.
        if (!superseded && active.current === id) {
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const saved = await write({
                data: {
                  shiftId: id,
                  section: target.section,
                  classId: target.section === "class" ? target.classId : null,
                  itemId,
                  completed,
                },
              });
              if (active.current === id) {
                confirmed.current = saved;
                revision.current++;
              }
              break;
            } catch (error) {
              if (attempt === 0) continue;
              // Never lock the checklist: reconcile with the server and keep going.
              toast.error("Unable to save checklist change. Retrying…");
              if (active.current === id) refresh(id);
              void error;
            }
          }
        }
        if (active.current === id) {
          pending.current = pending.current.filter((op) => op !== operation);
          project();
          // A remote event read may have raced this local save. Reconcile once the queue drains.
          if (pending.current.length === 0) refresh(id, true);
        }
      });
    },
    [shiftId, write, project, refresh],
  );

  const advance = useCallback((classId: string | null) => {
    if (!shiftId || advancing) return;
    const id = shiftId;
    setAdvancing(true);
    queue.current = queue.current.then(async () => {
      try {
        if (active.current !== id) return;
        const saved = classId
          ? await advanceWrite({ data: { shiftId: id, classId } })
          : await advanceStartWrite({ data: { shiftId: id } });
        if (active.current === id) {
          confirmed.current = saved;
          revision.current++;
          project();
        }
      } catch {
        toast.error("Could not proceed. Check the checklist and try again.");
        if (active.current === id) refresh(id);
      } finally {
        setAdvancing(false);
      }
    });
  }, [shiftId, advancing, advanceWrite, advanceStartWrite, project, refresh]);

  return { advanceClass: (classId: string) => advance(classId), advanceStart: () => advance(null), advancing, checklists, loading, loadError, toggleItem, reload: () => shiftId && refresh(shiftId) };
}
