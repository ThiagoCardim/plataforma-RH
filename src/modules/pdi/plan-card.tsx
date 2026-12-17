"use client";
import { ArrowUpRight, CalendarDays, Plus, Compass } from "lucide-react";
import type { Person } from "../career/model";
import { Portrait } from "../performance/ceremony";
import { Meter } from "../onboarding/components";
import { activePlan, startOf, endOf } from "./planning";
import { progress, type Pdi } from "./model";
const date = (s: string) => s.split("-").reverse().join("/");
export function PlanCard({
  person,
  plan,
  label,
  create,
  open,
}: {
  person: Person & { photo?: string };
  plan?: Pdi;
  label: string;
  create?: () => void;
  open: () => void;
}) {
  const covered = !!plan && activePlan(plan),
    content = plan?.published ?? plan?.draft;
  const validated = plan?.published?.actions.filter((a) => a.done).length ?? 0,
    total = content?.actions.length ?? 0;
  return (
    <button
      type="button"
      disabled={!plan && !create}
      onClick={plan ? open : create}
      className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border text-left shadow-sm transition hover:shadow-md disabled:cursor-default ${covered ? "border-border hover:border-primary/40" : "border-dashed border-orange-300 bg-orange-50/30"}`}
    >
      <header
        className={`relative flex w-full items-center gap-3 px-4 py-4 text-white ${covered ? "bg-gradient-to-br from-[#171918] via-[#292521] to-[#483021]" : "bg-gradient-to-br from-stone-700 to-stone-600"}`}
      >
        <Portrait
          name={person.name}
          photo={person.photo ?? ""}
          className="size-12 shrink-0 rounded-xl ring-2 ring-white/20"
        />
        <div className="min-w-0">
          <h3 className="break-words font-semibold leading-snug">
            {person.name}
          </h3>
          <p className="mt-1 text-xs text-stone-200">
            {person.sector} · {person.contract}
          </p>
        </div>
      </header>
      <div className="flex w-full flex-1 flex-col gap-3 bg-card/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded-full px-2 py-1 text-xs font-semibold ${covered ? "bg-emerald-50 text-emerald-800" : "bg-orange-100 text-orange-900"}`}
          >
            {label}
          </span>
          {plan && <strong className="text-xl">{progress(plan)}%</strong>}
        </div>
        <p className="flex-1 text-sm font-medium leading-relaxed">
          {content?.objective ??
            "O próximo passo começa com um plano de desenvolvimento."}
        </p>
        {plan ? (
          <>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays size={14} />
              {date(startOf(plan))} a {date(endOf(plan))}
            </p>
            <Meter value={progress(plan)} />
            <div className="flex items-center justify-between gap-2 text-xs">
              <span>
                {validated} de {total} ações validadas
              </span>
              <ArrowUpRight
                size={18}
                className="text-primary transition group-hover:-translate-y-0.5 motion-reduce:transform-none"
              />
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between gap-2 text-sm text-orange-900">
            {create ? (
              <>
                <span className="flex items-center gap-1 font-medium">
                  <Plus size={16} />
                  Criar PDI
                </span>
                <ArrowUpRight size={18} />
              </>
            ) : (
              <>
                <span>Aguardando elaboração</span>
                <Compass size={18} />
              </>
            )}
          </div>
        )}
      </div>
    </button>
  );
}
