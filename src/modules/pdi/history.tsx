"use client";
import { ArrowUpRight, ChevronDown, Flag, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Portrait } from "../performance/ceremony";
import type { Person } from "../career/model";
import { progress, type Pdi } from "./model";
import { startOf, endOf } from "./planning";
const date = (s: string) => s.split("-").reverse().join("/");
export function DevelopmentHistory({
  plans,
  people,
  open,
}: {
  plans: Pdi[];
  people: (Person & { photo?: string })[];
  open: (p: Pdi) => void;
}) {
  const closed = plans.filter((p) => p.status === "Concluído");
  if (!closed.length)
    return (
      <p className="rounded-xl border bg-card p-4">Nenhum plano encerrado.</p>
    );
  const ids = [...new Set(closed.map((p) => p.person))].sort((a, b) =>
    (people.find((p) => p.id === a)?.name ?? "").localeCompare(
      people.find((p) => p.id === b)?.name ?? "",
      "pt-BR",
    ),
  );
  return (
    <div className="space-y-3">
      {ids.map((id) => {
        const person = people.find((p) => p.id === id),
          rows = closed
            .filter((p) => p.person === id)
            .sort((a, b) => endOf(b).localeCompare(endOf(a)));
        return (
          <details
            key={id}
            className="group/person overflow-hidden rounded-2xl border bg-card shadow-sm"
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <Portrait
                name={person?.name ?? ""}
                photo={person?.photo ?? ""}
                className="size-11 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{person?.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {person?.sector} · {rows.length}{" "}
                  {rows.length === 1 ? "plano encerrado" : "planos encerrados"}
                </p>
              </div>
              <Flag size={18} className="text-primary" />
              <ChevronDown
                size={18}
                className="transition group-open/person:rotate-180"
              />
            </summary>
            <div className="mx-5 mb-4 ml-9 border-l-2 border-orange-100 pl-5">
              {rows.map((p) => (
                <details
                  key={p.id}
                  className="group/period relative mt-3 rounded-xl border bg-muted/20 p-3 before:absolute before:-left-[29px] before:top-5 before:size-3 before:rounded-full before:border-2 before:border-white before:bg-primary"
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 [&::-webkit-details-marker]:hidden">
                    <span className="flex flex-1 items-center gap-2 text-sm font-medium">
                      <CalendarDays size={15} />
                      {date(startOf(p))} a {date(endOf(p))}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-800">
                      Encerrado
                    </span>
                    <strong>{progress(p)}%</strong>
                    <ChevronDown
                      size={16}
                      className="transition group-open/period:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 text-sm font-medium">
                    {p.published?.objective ?? p.draft?.objective}
                  </p>
                  {p.final && <p className="mt-2 text-sm">{p.final.results}</p>}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="mt-2 text-primary"
                    onClick={() => open(p)}
                  >
                    Ver trajetória completa <ArrowUpRight size={16} />
                  </Button>
                </details>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}
