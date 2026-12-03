"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
import { Button } from "@/components/ui/button";
import { WeeklyMatrix } from "./weekly-matrix";
import { WallPhoto } from "./wall-components";
import { dateNow, type Scope } from "../career/model";
import { goalScore, type MonthlyState } from "./monthly-model";
import { grade } from "./monthly-charts";
import type { MonthlyAct } from "./monthly-forms";
export function LeadershipPanel({
  state,
  scope,
  person,
  act,
}: {
  state: MonthlyState;
  scope: Scope;
  person: string;
  act: MonthlyAct;
  initialMonth?: string;
}) {
  const [m, setMonth] = useState(dateNow().slice(0, 7)),
    [previous, setPrevious] = useState(false);
  const p = state.people.find((p) => p.id === person)!,
    all = (state.goalResults ?? []).filter(
      (r) => r.person === person && !r.removed,
    ),
    records = all.filter((r) => r.start.startsWith(m));
  const months = [
    ...new Set(
      all
        .filter((r) => r.matrix || r.actual !== null)
        .map((r) => r.start.slice(0, 7)),
    ),
  ]
    .sort()
    .reverse();
  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-stone-900 p-4 text-white">
        <div className="flex items-center gap-3">
          <WallPhoto person={p} className="size-14" />
          <div>
            <h3 className="text-xl font-semibold">{p.name}</h3>
            <p className="text-sm">
              {p.sector} · {periodLabel(m)}
            </p>
          </div>
        </div>
        <strong className="text-3xl">{grade(goalScore(records))}%</strong>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{periodLabel(m)}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setMonth(dateNow().slice(0, 7));
            setPrevious(false);
          }}
        >
          Competência atual
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPrevious(!previous)}
        >
          Outra competência
        </Button>
        {previous && <PeriodSelect value={m} onChange={setMonth} />}
      </div>
      <WeeklyMatrix
        state={state}
        scope={scope}
        person={person}
        month={m}
        act={act}
      />
      <section className="rounded-xl border bg-white p-4">
        <h4 className="mb-3 text-sm font-semibold">
          Evolução mensal · Desempenho das metas
        </h4>
        <div
          className={
            months.some(
              (month) =>
                goalScore(all.filter((r) => r.start.startsWith(month))) !==
                null,
            )
              ? "flex min-h-36 items-end gap-3"
              : "flex items-end gap-3"
          }
        >
          {months
            .slice(0, 6)
            .reverse()
            .map((month) => {
              const n = goalScore(all.filter((r) => r.start.startsWith(month)));
              return (
                <div
                  className="flex min-w-0 flex-1 flex-col items-center gap-2"
                  key={month}
                >
                  <strong className="text-base">{grade(n)}%</strong>
                  <div
                    className="w-full max-w-12 rounded-t bg-gradient-to-t from-orange-700 to-orange-300"
                    style={{ height: n === null ? 3 : Math.max(3, n) }}
                  />
                  <span className="text-center text-xs">
                    {periodLabel(month)}
                  </span>
                </div>
              );
            })}
          {!months.length && (
            <p className="text-sm">Nenhum planejamento registrado.</p>
          )}
        </div>
      </section>
      <section>
        <h4 className="mb-3 font-semibold">Histórico mensal</h4>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {months.map((month) => (
            <button
              className="flex items-center justify-between gap-2 rounded-xl border bg-white p-4 text-left hover:border-orange-300"
              key={month}
              onClick={() => setMonth(month)}
            >
              <span>
                <strong className="block text-sm">{periodLabel(month)}</strong>
                <span className="mt-2 block text-2xl font-semibold">
                  {grade(
                    goalScore(all.filter((r) => r.start.startsWith(month))),
                  )}
                  %
                </span>
              </span>
              <ArrowUpRight size={18} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
