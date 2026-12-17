"use client";

import { Select } from "@/components/ui/fields";

/** Keeps the stored YYYY-MM competence unchanged while separating its controls. */
export function HallPeriodSelect({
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
  const currentYear = new Date().getFullYear();
  const year = value.slice(0, 4);
  const month = value.slice(5, 7);
  const years = Array.from(
    { length: Math.max(1, currentYear + 2 - 2026) },
    (_, index) => String(2026 + index),
  );
  // Existing records outside the creation range remain consultable.
  if (/^\d{4}$/.test(year) && !years.includes(year)) years.push(year);
  years.sort();
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex items-end gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-sm">
          Mês
          <Select
            aria-label={`${label}: Mês`}
            required={required}
            value={month}
            onChange={(event) =>
              onChange(`${year || currentYear}-${event.target.value}`)
            }
          >
            {!month && <option value="">Selecionar</option>}
            {Array.from({ length: 12 }, (_, index) => {
              const name = new Intl.DateTimeFormat("pt-BR", {
                month: "long",
                timeZone: "UTC",
              }).format(new Date(Date.UTC(2026, index, 1)));
              const number = String(index + 1).padStart(2, "0");
              return (
                <option key={number} value={number}>
                  {name[0].toUpperCase() + name.slice(1)}
                </option>
              );
            })}
          </Select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm">
          Ano
          <Select
            aria-label={`${label}: Ano`}
            required={required}
            value={year}
            onChange={(event) =>
              onChange(`${event.target.value}-${month || "01"}`)
            }
          >
            {!year && <option value="">Selecionar</option>}
            {years.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </label>
      </div>
    </fieldset>
  );
}
