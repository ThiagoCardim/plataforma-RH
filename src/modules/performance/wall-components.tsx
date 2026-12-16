"use client";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  LockKeyhole,
  Medal,
  Minus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Portrait } from "./ceremony";
import { EvolutionChart, grade } from "./monthly-charts";
import {
  monthlyScore,
  publicRanking,
  kindLabel,
  type MonthlyState,
} from "./monthly-model";
import { monthlyMayEdit } from "./monthly-model";
import type { Scope } from "../career/model";
import type { Member, Evaluation } from "./model";
export function WallPhoto({
  person,
  photo,
  className = "size-20",
}: {
  person: Member;
  photo?: string;
  className?: string;
}) {
  return (
    <Portrait
      photo={photo ?? person.photo ?? ""}
      name={person.name}
      className={`${className} aspect-square shrink-0 overflow-hidden rounded-2xl`}
    />
  );
}
export function SectorRanking({
  state,
  period,
}: {
  state: MonthlyState;
  period: string;
}) {
  const rows = publicRanking(state, period),
    published = rows.filter((r) => r.score !== null);
  return (
    <section className="flex h-full min-w-0 flex-col rounded-2xl border bg-white p-4 shadow-sm">
      <header className="mb-3 flex items-center gap-2">
        <Medal className="text-primary" size={22} />
        <div>
          <h3 className="font-semibold">Ranking dos setores</h3>
          <p className="text-xs">Média técnica publicada</p>
        </div>
      </header>
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div
            key={r.sector}
            className={`flex items-center gap-3 rounded-xl border px-3 py-1.5 ${r.score === null ? "border-stone-100 bg-stone-50/70" : "border-orange-100 bg-gradient-to-r from-orange-50/70 to-white"}`}
          >
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${r.score === null ? "bg-stone-100 text-stone-500" : published.filter((p) => p.score! > r.score!).length < 3 ? "bg-orange-100 text-orange-900 ring-1 ring-orange-200" : "bg-stone-100 text-stone-700"}`}
            >
              {r.score === null ? (
                <LockKeyhole size={15} />
              ) : (
                1 + published.filter((p) => p.score! > r.score!).length + "º"
              )}
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-sm">{r.sector}</strong>
              {r.score !== null && (
                <div className="mt-1.5 h-1.5 rounded-full bg-orange-100">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${r.score * 10}%` }}
                  />
                </div>
              )}
            </span>
            {r.score === null ? (
              <span className="text-xs text-stone-500">{r.status}</span>
            ) : (
              <strong className="whitespace-nowrap text-lg">
                {grade(r.score)}
                <span className="text-xs font-normal"> / 10</span>
              </strong>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-xs text-stone-600">
        <LockKeyhole size={13} className="mt-0.5 shrink-0" />
        Grupos pequenos e resultados parciais ficam protegidos.
      </p>
    </section>
  );
}
export function ProfessionalWallCard({
  person: p,
  rows,
  open,
}: {
  person: Member;
  rows: Evaluation[];
  open: () => void;
}) {
  const published =
    rows.length > 0 && rows.every((e) => e.status === "Publicada");
  return (
    <button
      onClick={open}
      aria-label={`Abrir ficha de ${p.name}`}
      className="group overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="flex items-center gap-4 p-4">
        <WallPhoto person={p} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold">{p.name}</h3>
          <p className="mt-1 text-sm">{p.sector}</p>
          <span className="mt-2 inline-flex rounded-full bg-stone-100 px-2 py-0.5 text-xs">
            {p.contract}
          </span>
        </div>
        <ArrowUpRight
          size={17}
          className="shrink-0 text-stone-400 group-hover:text-primary"
        />
      </div>
      <div
        className={`grid ${p.contract === "PJ" ? "grid-cols-1" : "grid-cols-2"} gap-px border-t bg-stone-100`}
      >
        {[
          "Operacional",
          ...(p.contract !== "PJ" ? ["Comportamental"] : []),
        ].map((kind) => {
          const e = rows.find((e) => e.template.kind === kind),
            n = e ? monthlyScore(e) : null;
          return (
            <div className="bg-stone-50/90 px-4 py-3" key={kind}>
              <p className="text-xs">
                {p.contract === "PJ"
                  ? "Qualidade das Entregas"
                  : kind === "Operacional"
                    ? "Técnica"
                    : "Comportamental"}
              </p>
              <strong
                className={`mt-1 block text-3xl tracking-tight ${kind === "Operacional" ? "text-primary" : "text-stone-800"}`}
              >
                {grade(n)}
                <span className="ml-1 text-xs font-normal text-stone-500">
                  / 10
                </span>
              </strong>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between px-4 py-2.5">
        <span
          className={`rounded-full px-2 py-1 text-xs ${published ? "bg-emerald-50 text-emerald-800" : rows.length ? "bg-orange-50 text-orange-800" : "bg-stone-100 text-stone-600"}`}
        >
          {published
            ? "Publicada"
            : rows.length
              ? "Em preenchimento"
              : "Sem resultado disponível"}
        </span>
        <span className="text-xs font-medium text-primary">Ver ficha</span>
      </div>
    </button>
  );
}
function previousMonth(value: string) {
  const d = new Date(value + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
}
export function ProfessionalDossier({
  person: p,
  state,
  initialMonth,
  scope,
  open,
  create,
  period,
  onPeriodChange,
  inlineDetails = false,
}: {
  person: Member;
  state: MonthlyState;
  initialMonth: string;
  period?: string;
  onPeriodChange?: (month: string) => void;
  inlineDetails?: boolean;
  scope: Scope;
  open: (id: string) => void;
  create?: (kind: string, reference: string) => void;
}) {
  const [localMonth, setLocalMonth] = useState(initialMonth),
    [kind, setKind] = useState("Operacional");
  const m = period ?? localMonth,
    setMonth = onPeriodChange ?? setLocalMonth;
  const all = state.evaluations.filter(
      (e) =>
        e.person === p.id &&
        (p.contract !== "PJ" || e.template.kind === "Operacional"),
    ),
    rows = all.filter((e) => e.cycle.start.startsWith(m)),
    prior = all.filter((e) => e.cycle.start.startsWith(previousMonth(m)));
  const selected = rows.find((e) => e.template.kind === kind);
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
      <div
        className={`grid gap-3 ${p.contract === "PJ" ? "" : "sm:grid-cols-2"}`}
      >
        {[
          "Operacional",
          ...(p.contract !== "PJ" ? ["Comportamental"] : []),
        ].map((k) => {
          const e = rows.find((e) => e.template.kind === k),
            before = prior.find((e) => e.template.kind === k),
            n = e ? monthlyScore(e) : null,
            last = before ? monthlyScore(before) : null,
            delta = n !== null && last !== null ? n - last : null;
          const Icon =
            delta === null || Math.abs(delta) < 0.01
              ? Minus
              : delta > 0
                ? ArrowUpRight
                : ArrowDownRight;
          return (
            <button
              key={k}
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`rounded-2xl border p-3 text-left ${kind === k ? "border-orange-300 bg-orange-50/40" : "bg-white"}`}
            >
              <p className="text-sm font-semibold">
                {k === "Operacional"
                  ? p.contract === "PJ"
                    ? "Qualidade das Entregas"
                    : "Avaliação técnica"
                  : "Avaliação comportamental"}
              </p>
              <strong className="my-1 block text-2xl tracking-tight">
                {grade(n)}
                <span className="text-sm font-normal"> / 10</span>
              </strong>
              <span className="flex flex-wrap items-center gap-2 text-xs">
                <Icon size={15} />
                {delta === null
                  ? "Sem comparação disponível"
                  : Math.abs(delta) < 0.01
                    ? "Mesmo resultado do mês anterior"
                    : `${delta > 0 ? "+" : ""}${grade(delta)} ponto(s) em relação ao mês anterior`}
                <span className="ml-auto">
                  {e?.status ?? "Resultado não disponibilizado"}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <EvolutionChart
        serviceOnly={p.contract === "PJ"}
        compact
        rows={all.filter(
          (e) => e.status === "Publicada" && e.cycle.start.slice(0, 7) <= m,
        )}
      />
      <details className="rounded-xl border bg-white p-4">
        <summary className="cursor-pointer font-semibold marker:text-primary">
          Resultados por critério
        </summary>
        <div className="mt-3">
          <header className="mb-4 flex flex-wrap items-center justify-end gap-2">
            {selected && !inlineDetails && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => open(selected.id)}
              >
                {selected.status === "Publicada"
                  ? "Ver avaliação"
                  : monthlyMayEdit(state, scope, p)
                    ? "Preencher ou editar avaliação"
                    : "Acompanhar avaliação"}
              </Button>
            )}
          </header>
          {selected ? (
            <>
              <div className="space-y-3">
                {selected.template.criteria.map((c) => {
                  const n = selected.answers.find(
                    (a) => a.criterion === c.id,
                  )?.value;
                  return (
                    <div key={c.id}>
                      <p className="mb-1 flex justify-between gap-2 text-sm">
                        <span>{c.name}</span>
                        <strong>{grade(n ?? null)}</strong>
                      </p>
                      <div className="h-1.5 rounded bg-stone-100">
                        <div
                          className="h-full rounded bg-primary"
                          style={{
                            width: `${Math.max(0, Math.min(100, (n ?? 0) * 10))}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 grid gap-3 border-t pt-3 sm:grid-cols-2">
                {[
                  [
                    "Pontos fortes",
                    (selected as { strengths?: string }).strengths,
                  ],
                  [
                    "Oportunidades de melhoria",
                    (selected as { improvements?: string }).improvements,
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <h5 className="text-sm font-semibold">{label}</h5>
                    <p className="mt-1 whitespace-pre-wrap text-sm">
                      {value || "Não informado."}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <p className="text-sm">
                Nenhum resultado disponível neste período.
              </p>
              {create && monthlyMayEdit(state, scope, p) && (
                <Button size="sm" onClick={() => create(kind, m)}>
                  Criar avaliação nesta competência
                </Button>
              )}
            </div>
          )}
        </div>
      </details>
      <details className="rounded-xl border bg-white p-4">
        <summary className="cursor-pointer font-semibold marker:text-primary">
          Histórico mensal
        </summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[...new Set(all.map((e) => e.cycle.start.slice(0, 7)))]
            .sort()
            .reverse()
            .map((reference) => {
              const monthly = all.filter((e) =>
                e.cycle.start.startsWith(reference),
              );
              return (
                <article
                  key={reference}
                  className="rounded-xl border bg-white p-3"
                >
                  <h5 className="mb-2 text-sm font-semibold">
                    {periodLabel(reference)}
                  </h5>
                  {monthly.map((e) => (
                    <button
                      key={e.id}
                      onClick={() => {
                        if (inlineDetails) {
                          setMonth(reference);
                          setKind(e.template.kind);
                        } else open(e.id);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg py-2 text-left hover:bg-orange-50"
                    >
                      <span className="text-xs">
                        {p.contract === "PJ"
                          ? "Qualidade das Entregas"
                          : kindLabel(e)}
                        <span className="block text-stone-500">{e.status}</span>
                      </span>
                      <strong>{grade(monthlyScore(e))}</strong>
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                </article>
              );
            })}
        </div>
      </details>
    </div>
  );
}
export function LinkWallMember({
  state,
  leadership,
  save,
}: {
  state: MonthlyState;
  leadership: boolean;
  save: (id: string) => Promise<boolean>;
}) {
  const ids = leadership ? state.leadershipParticipants : state.participants;
  const candidates = state.people.filter(
      (p) =>
        !p.archived &&
        !ids?.includes(p.id) &&
        (!leadership || (p.isLeader && p.contract !== "PJ")),
    ),
    [query, setQuery] = useState("");
  return (
    <div className="space-y-3">
      <Input
        type="search"
        aria-label="Buscar na Base Central"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar na Base Central"
      />
      <div className="max-h-96 space-y-2 overflow-y-auto">
        {candidates
          .filter((p) =>
            (p.name + " " + p.sector)
              .toLocaleLowerCase("pt-BR")
              .includes(query.toLocaleLowerCase("pt-BR")),
          )
          .map((p) => (
            <button
              key={p.id}
              onClick={() => void save(p.id)}
              className="flex w-full items-center gap-3 rounded-xl border p-3 text-left hover:border-orange-300"
            >
              <WallPhoto person={p} className="size-12" />
              <span className="flex-1">
                <strong className="block text-sm">{p.name}</strong>
                <span className="text-xs">
                  {p.sector} · {p.contract}
                </span>
              </span>
              <Users size={17} className="text-primary" />
            </button>
          ))}
      </div>
      {!candidates.length && (
        <p className="rounded-xl bg-stone-50 p-4 text-sm">
          {leadership
            ? "Todas as lideranças elegíveis da Base Central já estão no mural."
            : "Todos os profissionais ativos da Base Central já estão no mural."}
        </p>
      )}
    </div>
  );
}
