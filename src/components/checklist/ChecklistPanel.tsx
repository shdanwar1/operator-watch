import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ListChecks } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { checklistProgress, nextChecklistItemId, type ChecklistSnapshotItem } from "@/domain/checklists";
import { ChecklistItem } from "./ChecklistItem";
import { Button } from "@/components/ui/button";

/**
 * Collapsible checklist. Headings (Ballet / Workout) are display-only labels
 * printed above the first item that carries them — never a nested structure.
 */
export function ChecklistPanel({
  title,
  items,
  readOnly,
  loading,
  variant = "card",
  active,
  onToggleItem,
  onProceed,
  proceedLabel,
  proceeding,
}: {
  onProceed?: () => void;
  proceedLabel?: string;
  proceeding?: boolean;
  title: string;
  items: ChecklistSnapshotItem[];
  readOnly?: boolean;
  loading?: boolean;
  /** "card" = standalone (Start / End), "inline" = inside a class row. */
  variant?: "card" | "inline";
  /** Active stage expands automatically; manual review stays available. */
  active?: boolean;
  onToggleItem: (itemId: string, completed: boolean) => void;
}) {
  const [expansion, setExpansion] = useState({ active, open: active ?? false });
  const open = expansion.active === active ? expansion.open : (active ?? false);
  if (expansion.active !== active) setExpansion({ active, open });
  const { completed, total, complete } = checklistProgress(items);
  const nextId = readOnly ? null : nextChecklistItemId(items);
  const [review, setReview] = useState(false);
  const completionScreen = complete && !!onProceed && !review;
  const expandable = !complete || (review && !!onProceed);
  const isOpen = open && expandable;
  const celebration = useRef<HTMLDivElement>(null);
  const completionMark = useRef<SVGPathElement>(null);
  const completionHalo = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!complete) setReview(false);
  }, [complete]);
  useEffect(() => {
    if (!completionScreen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animations = [
      celebration.current?.animate([
        { opacity: 0, transform: "translateY(6px) scale(.98)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ], { duration: 360, easing: "cubic-bezier(.16,1,.3,1)" }),
      completionMark.current?.animate([
        { strokeDashoffset: 1 }, { strokeDashoffset: 0 },
      ], { duration: 480, delay: 100, fill: "backwards", easing: "ease-out" }),
      completionHalo.current?.animate([
        { opacity: 0, transform: "scale(.7)" },
        { opacity: .6, transform: "scale(1)", offset: .35 },
        { opacity: 0, transform: "scale(1.5)" },
      ], { duration: 850, easing: "ease-out" }),
    ];
    return () => animations.forEach((animation) => animation?.cancel());
  }, [completionScreen]);
  const completion = completionScreen ? (
    <div ref={celebration} className="mt-2 rounded-xl border border-done/30 bg-done/10 p-4">
      <div role="status" className="flex items-center gap-2 text-sm font-medium text-done">
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-done/15" aria-hidden>
          <span ref={completionHalo} className="absolute inset-0 rounded-full border-2 border-done/40 opacity-0" />
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path ref={completionMark} d="m5 12 4 4 10-10" pathLength="1" strokeDasharray="1" strokeDashoffset="0" />
          </svg>
        </span>
        Checklist complete
      </div>
      <Button variant="ghost" disabled={proceeding} className="mt-1 min-h-11 px-0 text-sm" onClick={(e) => {
        e.stopPropagation(); setReview(true); setExpansion({ active, open: true });
      }}>← Back to checklist</Button>
    </div>
  ) : null;
  const proceed = complete && onProceed ? (
    <Button className="mt-3 min-h-11 h-auto w-full whitespace-normal py-3" disabled={proceeding}
      onClick={(e) => { e.stopPropagation(); onProceed(); }}>
      {proceeding ? "Saving…" : proceedLabel ?? "Proceed to next class →"}
    </Button>
  ) : null;
  const listRef = useRef<HTMLDivElement>(null);
  // Align the next unticked item at the list's top without scrolling the page.
  useEffect(() => {
    if (!isOpen || !nextId) return;
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(nextId)}"]`);
    if (!list || !el) return;
    list.style.paddingBottom = "0px";
    const top = el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    // Leave enough scroll room even when the next item is the final item.
    list.style.paddingBottom = `${Math.max(0, list.clientHeight - (list.scrollHeight - top))}px`;
    list.scrollTo({ top, behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // The header already reads "✓ 27 / 27" once everything is ticked, and an
  // untouched list has nothing to show — so the bar only exists mid-progress,
  // as a slim hairline hint rather than a heavy track.
  const showBar = !loading && total > 0 && !complete && completed > 0;
  const progressBar = showBar ? (
    <div
      role="progressbar"
      aria-label={`${title} progress`}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={completed}
      className="mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-200 motion-reduce:transition-none"
        style={{ width: `${(completed / total) * 100}%` }}
      />
    </div>
  ) : null;

  const header = (
    <Button
      variant="ghost"
      type="button"
      disabled={!expandable}
      onClick={(e) => {
        e.stopPropagation();
        setExpansion({ active, open: !open });
      }}
      aria-expanded={expandable ? isOpen : undefined}
      className={cn(
        "flex h-auto w-full justify-start whitespace-normal touch-manipulation items-center gap-2 px-0 text-left hover:bg-transparent disabled:opacity-100 transition-opacity active:opacity-70",
        variant === "inline" ? "min-h-[40px] text-xs max-md:min-h-11" : "min-h-[44px]",
      )}
    >
      {variant === "card" ? (
        <ListChecks className="h-4 w-4 shrink-0 text-muted-foreground" />
      ) : null}
      <span className={cn("min-w-0 flex-1 truncate font-medium", variant === "card" && "text-sm")}>
        {title}
      </span>
      <span
        className={cn(
          "flex shrink-0 items-center gap-1 text-xs tabular-nums",
          complete ? "text-done" : "text-muted-foreground",
        )}
      >
        {complete && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        {loading ? "…" : `${completed} / ${total}`}
      </span>
      {expandable && (
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            isOpen && "rotate-180",
          )}
        />
      )}
    </Button>
  );

  const body = !isOpen ? null : loading ? (
    <p className="px-2 py-3 text-xs text-muted-foreground">Loading checklist…</p>
  ) : total === 0 ? (
    <p className="px-2 py-3 text-xs text-muted-foreground">No checklist items.</p>
  ) : (
    <div ref={listRef} className="max-h-[min(420px,60dvh)] overflow-y-auto overscroll-contain">
      {items.map((item, i) => {
        const heading = item.heading;
        const showHeading = !!heading && heading !== items[i - 1]?.heading;
        return (
          <div key={item.id} data-item-id={item.id} className="scroll-mt-2">
            {showHeading && (
              <div className="mt-3 px-2 pb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground first:mt-0">
                {heading}
              </div>
            )}
            <ChecklistItem
              item={item}
              index={i}
              total={total}
              readOnly={readOnly}
              isNext={item.id === nextId}
              onToggle={(c) => onToggleItem(item.id, c)}
            />
          </div>
        );
      })}
    </div>
  );

  if (variant === "inline") {
    return (
      <div className="w-full" onClick={(e) => e.stopPropagation()} role="presentation">
        {header}
        {progressBar}
        {completion}
        {isOpen && <div className="mt-2 border-t border-border pt-2">{body}</div>}
        {proceed}
      </div>
    );
  }

  return (
    <Card className={cn("rounded-lg", active && "border-live/50")}>
      <CardContent className="p-4 sm:p-5">
        {header}
        {progressBar}
        {completion}
        {isOpen && <div className="mt-3 border-t border-border pt-2">{body}</div>}
        {proceed}
      </CardContent>
    </Card>
  );
}
