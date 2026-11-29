import { useEffect, useState } from "react";
import { TimeField } from "@/components/form/TimeField";
import {
  joinLocalDateTime,
  localDatePart,
  localTimePart,
  nudgeLocalDateTime,
} from "@/domain/time-entry";

function currentLocalDateTime(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return joinLocalDateTime(date, `${pad(now.getHours())}:${pad(now.getMinutes())}`);
}

/** Date and native time inputs with quick corrections and a current-time shortcut. */
export function LocalDateTimeField({
  id,
  label,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  // Keep half-entered parts locally so clearing one part doesn't wipe the other
  // and a new date/time can be typed back in; emit only complete values (or "").
  const [date, setDate] = useState(() => localDatePart(value));
  const [time, setTime] = useState(() => localTimePart(value));
  useEffect(() => {
    if (value) {
      setDate(localDatePart(value));
      setTime(localTimePart(value));
    }
  }, [value]);
  const emit = (d: string, t: string) => {
    setDate(d);
    setTime(t);
    if (d && t) onChange(joinLocalDateTime(d, t));
    else if (value) onChange("");
  };

  return (
    <TimeField
      id={id}
      label={label}
      value={time}
      onChange={(nextTime) => emit(date, nextTime)}
      disabled={disabled}
      dateValue={date}
      onDateChange={(nextDate) => emit(nextDate, time)}
      onNudge={(delta) => {
        const next = nudgeLocalDateTime(value, delta);
        if (next) onChange(next);
      }}
      onNow={() => onChange(currentLocalDateTime())}
    />
  );
}
