"use client";
import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import { Portrait } from "@/modules/performance/ceremony";
import type { PersonRecord, Setting } from "../registry";
export function Photo({ person }: { person: PersonRecord }) {
  return person.photo ? (
    <Portrait
      photo={person.photo}
      name={person.displayName || person.name}
      className="size-16 shrink-0 overflow-hidden rounded-2xl aspect-square"
    />
  ) : (
    <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-orange-50 text-xl font-semibold text-orange-700">
      {person.name.slice(0, 1) || "+"}
    </span>
  );
}
export function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid content-start gap-2 text-sm">
      {label}
      {required ? " *" : ""}
      {type === "textarea" ? (
        <Textarea
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          required={required}
        />
      ) : (
        <Input
          className="h-11"
          type={type}
          step={type === "number" ? "any" : undefined}
          min={type === "number" ? 0 : undefined}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          required={required}
        />
      )}
    </label>
  );
}
export function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="grid content-start gap-2 text-sm">
      {label}
      <Select
        aria-label={label}
        className="h-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Selecionar</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </label>
  );
}
export function Options({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: Setting[];
}) {
  return (
    <Choice
      label={label}
      value={value}
      onChange={onChange}
      options={[
        ...items,
        ...(value && !items.some((i) => i.name === value)
          ? [{ id: "previous", name: value, active: false }]
          : []),
      ]
        .filter((x) => x.active || x.name === value)
        .map((x) => ({
          value: x.name,
          label: x.name + (x.active ? "" : " (inativo)"),
        }))}
    />
  );
}
export function Panel({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-white p-5 sm:p-7">
      {children}
    </section>
  );
}
