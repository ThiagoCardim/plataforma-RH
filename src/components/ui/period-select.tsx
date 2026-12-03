"use client";
import { CalendarDays } from "lucide-react";
export function periodLabel(value: string) {
  if (!/^\d{4}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(value + "-01T12:00:00Z"))
    .replace(/^./, (c) => c.toUpperCase());
}
export function PeriodSelect({
  value,
  onChange,
  label = "Competência",
  required = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  required?: boolean;
}) {
  const year = Number(value.slice(0, 4)) || new Date().getFullYear();
  return (
    <label className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <span className="relative min-w-0">
        <CalendarDays
          size={17}
          className="pointer-events-none absolute left-3 top-3 text-primary"
        />
        <select
          required={required}
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-60 max-w-full rounded-lg border bg-white pl-9 pr-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {Array.from(
            { length: 120 },
            (_, i) =>
              `${year - 5 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`,
          ).map((m) => (
            <option value={m} key={m}>
              {periodLabel(m)}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
