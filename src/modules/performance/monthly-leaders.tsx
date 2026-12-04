"use client";
import { useState } from "react";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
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
  initialMonth,
  period,
  onPeriodChange,
}: {
  state: MonthlyState;
  scope: Scope;
  person: string;
  act: MonthlyAct;
  initialMonth?: string;
  period?: string;
  onPeriodChange?: (month: string) => void;
}) {
  const [localMonth, setLocalMonth] = useState(
    initialMonth ?? dateNow().slice(0, 7),
  );
  const m = period ?? localMonth,
    setMonth = onPeriodChange ?? setLocalMonth;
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
  const prior = new Date(m + "-01T12:00:00Z");
  prior.setUTCMonth(prior.getUTCMonth() - 1);
  const n = goalScore(records),
    before = goalScore(
      all.filter((r) => r.start.startsWith(prior.toISOString().slice(0, 7))),
    ),
    delta = n !== null && before !== null ? n - before : null;
  const Icon =
    delta === null || Math.abs(delta) < 0.01
      ? Minus
      : delta > 0
        ? ArrowUpRight
        : ArrowDownRight;
  const goals = [
    ...new Map(
      records
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((r) => [r.goal.id, r.goal]),
    ).values(),
  ];
  const points = months
    .filter((month) => month <= m)
    .slice(0, 6)
    .reverse()
    .map((month, i, a) => ({
      month,
      x: a.length === 1 ? 350 : 50 + (i * 602) / (a.length - 1),
      value: goalScore(all.filter((r) => r.start.startsWith(month))),
    }))
    .filter((p) => p.value !== null);
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-4">
        <WallPhoto person={p} className="size-14" />
        <div className="flex-1">
          <h3 className="text-lg font-semibold">{p.name}</h3>
          <p className="text-sm">
            {p.sector} · {p.contract}
          </p>
          {p.functionId && <p className="mt-1 text-xs">{p.functionId}</p>}
        </div>
        <PeriodSelect value={m} onChange={setMonth} label="Competência" />
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-2xl border border-orange-300 bg-orange-50/40 p-3">
          <h4 className="text-sm font-semibold">Desempenho mensal</h4>
          <strong className="my-1 block text-2xl">
            {grade(n)}
            <span className="text-sm font-normal"> %</span>
          </strong>
          <span className="flex items-center gap-2 text-xs">
            <Icon size={15} />
            {delta === null
              ? "Sem comparação disponível"
              : Math.abs(delta) < 0.01
                ? "Mesmo resultado do mês anterior"
                : `${delta > 0 ? "+" : ""}${grade(delta)} pontos percentuais em relação ao mês anterior`}
          </span>
        </section>
        <section className="rounded-2xl border bg-white p-3">
          <h4 className="text-sm font-semibold">Metas acompanhadas</h4>
          <strong className="my-1 block text-2xl">{goals.length}</strong>
          <p className="text-xs">
            {records.filter((r) => r.actual !== null).length} resultados
            registrados · {records.filter((r) => r.validation).length} validados
          </p>
        </section>
      </div>
      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <header className="mb-2 flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">Evolução mensal</h4>
          <span className="text-xs">Desempenho de 0 a 100%</span>
        </header>
        {points.length ? (
          <>
            <svg
              viewBox="0 0 700 210"
              className="h-56 w-full sm:h-60"
              role="img"
              aria-label="Evolução mensal das metas"
            >
              {[0, 50, 100].map((value) => (
                <g key={value}>
                  <line
                    x1="36"
                    x2="672"
                    y1={170 - value * 1.3}
                    y2={170 - value * 1.3}
                    stroke="#e7e5e4"
                    strokeDasharray="4 5"
                  />
                  <text
                    x="0"
                    y={175 - value * 1.3}
                    fontSize="12"
                    fill="#57534e"
                  >
                    {value}%
                  </text>
                </g>
              ))}
              <polyline
                points={points
                  .map((p) => `${p.x},${170 - p.value! * 1.3}`)
                  .join(" ")}
                stroke="#c94409"
                strokeWidth="2.5"
                fill="none"
              />
              {points.map((p) => (
                <g key={p.month}>
                  <circle
                    cx={p.x}
                    cy={170 - p.value! * 1.3}
                    r="4.5"
                    fill="white"
                    stroke="#c94409"
                    strokeWidth="2"
                  />
                  <text
                    x={p.x}
                    y={158 - p.value! * 1.3}
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="600"
                    fill="#c94409"
                  >
                    {grade(p.value)}%
                  </text>
                  <text
                    x={p.x}
                    y="203"
                    textAnchor="middle"
                    fontSize="13"
                    fill="#57534e"
                  >
                    {new Intl.DateTimeFormat("pt-BR", {
                      month: "short",
                      year: "2-digit",
                      timeZone: "UTC",
                    }).format(new Date(p.month + "-01T12:00:00Z"))}
                  </text>
                </g>
              ))}
            </svg>
            <p className="mt-2 text-sm text-primary">● Desempenho das metas</p>
          </>
        ) : (
          <p className="py-8 text-center text-sm">
            Nenhum resultado disponível neste período.
          </p>
        )}
      </section>
      <section className="rounded-xl border bg-white p-4">
        <h4 className="mb-3 font-semibold">Resultados por meta</h4>
        <div className="space-y-3">
          {goals.map((g) => {
            const value = goalScore(records.filter((r) => r.goal.id === g.id));
            return (
              <div key={g.id}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
                  <span>{g.name}</span>
                  <strong>{grade(value)}%</strong>
                </div>
                <div className="h-1.5 rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${value ?? 0}%` }}
                  />
                </div>
              </div>
            );
          })}
          {!goals.length && (
            <p className="text-sm">Nenhuma meta nesta competência.</p>
          )}
        </div>
      </section>
      <details className="rounded-xl border bg-white p-4">
        <summary className="cursor-pointer font-semibold marker:text-primary">
          Acompanhamento semanal
        </summary>
        <div className="mt-3">
          <WeeklyMatrix
            state={state}
            scope={scope}
            person={person}
            month={m}
            act={act}
          />
        </div>
      </details>
      <details className="rounded-xl border bg-white p-4">
        <summary className="cursor-pointer font-semibold marker:text-primary">
          Histórico mensal
        </summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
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
      </details>
    </div>
  );
}
