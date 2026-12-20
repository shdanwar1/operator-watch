<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture

- Attendance list reads select attendance, class and checkout fields explicitly; checklist snapshots stay in dedicated authorized reads to avoid repeatedly transferring large unused JSON.

- Checklist opening scrolls only its bounded list to the first unfinished item, with trailing scroll room for final items; preserve original order and avoid page jumps on mobile.

- Checklist device sync uses gate-issued unguessable private Realtime topics and data-free database doorbells; clients refetch through existing operator-authorized reads and replay pending local ticks, so shift tables remain private and concurrent edits are preserved.

- Active dashboard stages are derived in `active-checklist-stage.ts` from saved checklist completion and existing class lifecycle states; stages only highlight/expand checklists, never reorder sections or write status, attendance, or timers. Keep Start Checklist → Shift Timeline → End Checklist → checkout fixed to prevent end-stage jumps.
- The shift HUD uses the dashboard's existing clock and schedule bounds, and class action links continue to open separate Studio Display and Timecode pages so production tools retain their own state.

- Studio Display quick messages derive from the current session in `display-notes.ts` and only fill the local draft; the existing Send action alone publishes them, preventing accidental live messages.

- Automation health stores one sanitized latest result per existing process via an ordered, heartbeat-throttled service-role RPC; admin reads require the signed gate cookie, and telemetry failures never change process outcomes, so observability cannot block studio operations.

- Timecode timeline progress derives from scheduled wall-clock bounds, not recording elapsed time; saved-session deletion uses the existing shared gate-operator boundary and also clears the current device draft.

- Ballet Studio Display guidance is derived only from remaining class time in the pure stage calculation; never persist segment state or add a second timer, so reloads and mid-class launches stay accurate.

- Shift-relative reminder planning uses `src/lib/shift-hour-reminder.ts` and distinct per-shift start-instant keys in `push-keys.ts`; keep the database `push_dispatch_due()` predicate aligned so the timer wakes for every reminder type.

- Server functions authenticate only through the signed gate cookie (`src/lib/gate.functions.ts`); `functionMiddleware` in `src/start.ts` stays empty and no server function may require a Supabase user session, because DMC operators never hold one — a bearer-token middleware would add an async session lookup to every operator action for nothing.

- Operator shifts are generated only from the stored DMC timetable by `src/domain/shift-generation.server.ts` (pure rules in `shift-rotation.ts`, `tt:` identities), run after every timetable sync and admin rotation save; Google Calendar sync is retired so there is one source of truth.
  Resolve dated rotation adjustments and shift-day ownership before grouping by bucket/operator/shift day; exclude worked class identities before replanning so regeneration cannot duplicate frozen work. Expand through the next-day spill for complete month-end night shifts.

- Local inclusive timetable cutoffs are stored on recurring slots and omitted from source upsert payloads, so sync preserves pause configuration; all dated expansion uses the shared operational-slot predicate.
- Explicit slot/date cutoff exceptions live in a separate app setting and are attached only on stored-timetable reads, so source refreshes cannot erase them or reactivate later weeks.

- Rotation adjustments are service-role-only rows reached through admin gate-cookie server functions; shared pure validation and stable one-time seed identities keep operator and validity rules consistent.
  Dated handover seed sets are applied explicitly once using stable IDs, never on page load; regeneration stays in the shared timetable planner to preserve worked shifts.

- Per-date schedule overrides (cancellations, substitutes) are resolved only by `src/domain/schedule-overrides.ts` and stored with the timetable meta in `app_settings`; weekly suspensions always win, so one resolver keeps board and shift planning consistent.

- iOS home-screen install is manifest + Apple meta tags only (no app-shell service worker); push-sw.js stays the sole worker so previews never serve stale caches.

- The active shift shows one "Shift Timeline": only the active class renders its checklist inline, and per-class Studio Display/Timecode/Copy actions stay visible on mobile, so no class is duplicated across cards.

- Manual Start Shift and class progression store advancedAt in their existing checklist snapshot entries; preserve it on reconciliation and enforce item immutability in the database so reloads and other devices cannot unlock advanced work.
