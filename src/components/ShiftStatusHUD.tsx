import type { ReactNode } from "react";

export function ShiftStatusHUD({ elapsed, started, ends, lateMinutes, progress, remaining, children }: {
  elapsed: string;
  started: string;
  ends: string | null;
  lateMinutes: number;
  progress: number;
  remaining: string | null;
  children: ReactNode;
}) {
  return (
    <section aria-label="Current shift" data-testid="shift-status-hud" className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 border-b border-border bg-background/95 py-3 backdrop-blur-sm lg:top-16 lg:py-2">
      <div className="grid items-center gap-x-4 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(100px,1fr)_minmax(0,1.5fr)]">
        <div className="flex items-center gap-4">
          <span className="status-dot shrink-0 bg-live" />
          <div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-2xl font-semibold tabular-nums">{elapsed}</span>
              <span className="text-[10px] font-medium uppercase text-muted-foreground">Checked in</span>
            </div>
            <p className="text-xs text-muted-foreground">Started {started}{ends ? ` · Ends ${ends}` : ""}{lateMinutes > 0 ? ` · ${lateMinutes}m late` : ""}</p>
          </div>
        </div>
        {ends && <div className="min-w-0">
          <div className="mb-1.5 flex justify-between gap-3 text-[11px] text-muted-foreground"><span>Shift progress</span><span className="tabular-nums">{remaining}</span></div>
          <div role="progressbar" aria-label="Shift progress" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} className="h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-live transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
          </div>
        </div>}
        <div className="min-w-0 sm:col-span-2 lg:col-span-1">{children}</div>
      </div>
    </section>
  );
}