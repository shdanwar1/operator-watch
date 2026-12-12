export function ShiftStatusHUD({ elapsed, started, ends, lateMinutes, progress, remaining }: {
  elapsed: string;
  started: string;
  ends: string | null;
  lateMinutes: number;
  progress: number;
  remaining: string | null;
}) {
  const late = lateMinutes > 0 ? `${lateMinutes}m late` : null;
  return (
    <section aria-label="Current shift" data-testid="shift-status-hud" className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 border-b border-border bg-background/95 backdrop-blur-sm lg:top-16">
      <div className="grid items-center gap-4 px-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="hidden min-w-0 sm:block">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Shift</p>
          <p className="truncate text-sm font-medium tabular-nums">{started}{ends ? ` → ${ends}` : ""}</p>
          {late && <p className="text-[11px] text-muted-foreground">{late}</p>}
        </div>
        <div className="flex flex-col items-center text-center">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-live">
            <span className="status-dot bg-live" />Checked in
          </span>
          <span className="text-3xl font-bold leading-tight tabular-nums">{elapsed}</span>
          <p className="text-[11px] text-muted-foreground tabular-nums sm:hidden">
            Started {started}{ends ? ` · Ends ${ends}` : ""}{remaining ? ` · ${remaining}` : ""}{late ? ` · ${late}` : ""}
          </p>
        </div>
        <div className="hidden min-w-0 text-right sm:block">
          {remaining && <>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Remaining</p>
            <p className="truncate text-sm font-semibold tabular-nums">{remaining}</p>
            <p className="text-[11px] text-muted-foreground tabular-nums">{Math.round(progress)}% done</p>
          </>}
        </div>
      </div>
      {ends && <div role="progressbar" aria-label="Shift progress" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} className="absolute inset-x-0 bottom-0 h-0.5 bg-muted">
        <div className="h-full bg-live transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>}
    </section>
  );
}
