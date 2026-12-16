"use client";
import { useState, type CSSProperties } from "react";
import { Medal, ArrowUpRight, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
import { Portrait } from "./ceremony";
import {
  generalRanking,
  publishedAwards,
  ownPublishedAwards,
} from "./hall-model";
import { HallOverview, AchievementTotals } from "./hall-overview";
import type { PerformanceState, Award } from "./model";
import type { Scope } from "../career/model";
export function HallViews({
  state,
  scope,
  tab,
  navigate,
  month,
  setMonth,
  open,
}: {
  state: PerformanceState;
  scope: Scope;
  tab: string;
  navigate: (tab: string) => void;
  month: string;
  setMonth: (month: string) => void;
  open: (award: Award) => void;
}) {
  const [filters, setFilters] = useState(false),
    [sector, setSector] = useState(""),
    [category, setCategory] = useState(""),
    [year, setYear] = useState(""),
    [rankMonth, setRankMonth] = useState("");
  const published = publishedAwards(state),
    own = state.people.find((p) => p.user === scope.user),
    mine = ownPublishedAwards(state, scope).sort(
      (a, b) => b.month.localeCompare(a.month) || a.order - b.order,
    );
  const person = (a: Award) => state.people.find((p) => p.id === a.person),
    sectorName = (id: string) =>
      state.areas.find((a) => a.id === id)?.name ?? id;
  const match = (a: Award) =>
    (tab !== "Histórico" || !category || a.category.id === category) &&
    (!sector || person(a)?.sector === sector);
  const monthly = published.filter((a) => a.month === month && match(a)),
    cultural = monthly.filter((a) => a.category.kind === "Comportamental");
  const ranks = generalRanking(state, rankMonth, sector).filter(
      (r) => r.count > 0,
    ),
    history = published.filter(
      (a) => (!year || a.month.startsWith(year)) && match(a),
    ),
    months = [...new Set(history.map((a) => a.month))].sort().reverse();
  function card(a: Award) {
    const p = person(a);
    if (!p) return null;
    return (
      <button
        key={a.id}
        aria-label={`Ver conquista de ${p.name}: ${a.category.name}, ${periodLabel(a.month)}`}
        onClick={() => open(a)}
        className={`hall-compact-card flex min-w-0 flex-col items-center gap-3 rounded-2xl border p-4 text-center shadow-sm ${a.category.kind === "Comportamental" ? "hall-cultural border-[#C4A064]/60 bg-gradient-to-br from-[#151310] to-[#292521] text-white" : "border-stone-200 bg-white"}`}
      >
        <Portrait
          photo={p.photo ?? a.photo}
          name={p.name}
          className="aspect-square size-24 shrink-0 rounded-full ring-2 ring-[#C4A064]/30"
        />
        <span className="min-w-0 flex-1">
          <strong className="block text-base">{p.name}</strong>
          <span
            className={`mt-0.5 block text-sm ${a.category.kind === "Comportamental" ? "text-stone-200" : "text-stone-600"}`}
          >
            {sectorName(p.sector)}
          </span>
          <span
            className={`mt-1 block text-sm ${a.category.kind === "Comportamental" ? "text-[#C4A064]" : "text-[#936b2e]"}`}
          >
            {a.category.name}
          </span>
        </span>
        <ArrowUpRight size={18} className="shrink-0 self-end text-[#C54108]" />
      </button>
    );
  }
  function groups(rows: Award[]) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {rows.map(card)}
      </div>
    );
  }
  function filterPanel() {
    return (
      filters && (
        <div
          id="hall-view-filters"
          className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3"
        >
          {tab === "Histórico" && (
            <Select
              className="w-full sm:w-40"
              aria-label="Ano do histórico"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="">Todos os anos</option>
              {[...new Set(published.map((a) => a.month.slice(0, 4)))]
                .sort()
                .reverse()
                .map((y) => (
                  <option key={y}>{y}</option>
                ))}
            </Select>
          )}
          {tab === "Ranking Geral" && (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!rankMonth}
                  onChange={(e) => setRankMonth(e.target.checked ? month : "")}
                />
                Filtrar período
              </label>
              {rankMonth && (
                <PeriodSelect
                  label="Período do ranking"
                  value={rankMonth}
                  onChange={setRankMonth}
                />
              )}
            </>
          )}
          <Select
            className="w-full sm:w-60"
            aria-label="Setor do Hall"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
          >
            <option value="">Todos os setores</option>
            {[
              ...new Set(
                published
                  .map((a) => person(a)?.sector)
                  .filter((s): s is string => !!s),
              ),
            ]
              .sort((a, b) =>
                sectorName(a).localeCompare(sectorName(b), "pt-BR"),
              )
              .map((s) => (
                <option key={s} value={s}>
                  {sectorName(s)}
                </option>
              ))}
          </Select>
          {tab === "Histórico" && (
            <Select
              className="w-full sm:w-72"
              aria-label="Categoria do Hall"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Todas as categorias</option>
              {[
                ...new Map(
                  published.map((a) => [a.category.id, a.category]),
                ).values(),
              ].map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSector("");
              setCategory("");
              setYear("");
              setRankMonth("");
            }}
          >
            Limpar filtros
          </Button>
        </div>
      )
    );
  }
  const filterButton = (
    <Button
      size="sm"
      variant="outline"
      aria-expanded={filters}
      aria-controls="hall-view-filters"
      onClick={() => setFilters(!filters)}
    >
      <SlidersHorizontal size={16} />
      Filtros
    </Button>
  );
  if (tab === "Visão Geral")
    return (
      <HallOverview
        state={state}
        scope={scope}
        navigate={navigate}
        open={open}
      />
    );
  if (tab === "Destaques do Mês")
    return (
      <div className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Destaques do Mês</h2>
          <div className="flex flex-wrap items-center gap-2">
            <PeriodSelect value={month} onChange={setMonth} label="Período" />
            {filterButton}
          </div>
        </header>
        {filterPanel()}
        {groups([
          ...cultural,
          ...monthly.filter((a) => a.category.kind !== "Comportamental"),
        ])}
        {!monthly.length && (
          <p className="rounded-xl border bg-white p-6 text-center text-sm">
            Nenhum reconhecimento publicado neste período.
          </p>
        )}
      </div>
    );
  if (tab === "Ranking Geral")
    return (
      <div className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold">
              Cada conquista, um novo degrau.
            </h2>
            <p className="mt-1 text-sm">
              {rankMonth ? periodLabel(rankMonth) : "Todos os períodos"}
            </p>
          </div>
          {filterButton}
        </header>
        {filterPanel()}
        {ranks.length ? (
          <section className="rounded-2xl bg-gradient-to-br from-[#151310] via-[#292521] to-[#392418] p-3 sm:p-5">
            <div className="hall-stair-grid hall-stair-refined">
              {ranks.slice(0, 6).map((r) => (
                <button
                  key={r.person.id}
                  style={
                    { "--stair": Math.min(r.position - 1, 5) } as CSSProperties
                  }
                  onClick={() => {
                    const a = published.find(
                      (a) =>
                        a.person === r.person.id &&
                        (!rankMonth || a.month === rankMonth),
                    );
                    if (a) open(a);
                  }}
                  className="hall-stair-person group text-left"
                >
                  <div
                    className={`hall-step-face rounded-2xl border bg-[#F7F5F1] p-3 shadow-lg ${r.position === 1 ? "border-[#C4A064] ring-1 ring-[#C4A064]" : "border-white/20"}`}
                  >
                    <span
                      className={`mb-2 inline-flex rounded-full px-2 py-1 text-sm font-semibold ${r.position === 1 ? "bg-[#C4A064] text-[#151310]" : "bg-stone-200"}`}
                    >
                      {r.position}º
                    </span>
                    <Portrait
                      photo={
                        r.person.photo ??
                        published.find((a) => a.person === r.person.id)
                          ?.photo ??
                        ""
                      }
                      name={r.person.name}
                      className="aspect-square size-16 rounded-full"
                    />
                    <strong className="mt-3 block text-sm">
                      {r.person.name}
                    </strong>
                    <span className="block text-sm">
                      {sectorName(r.person.sector)}
                    </span>
                    <span className="mt-2 block text-xl font-semibold text-[#C54108]">
                      {r.count}
                      <span className="ml-1 text-xs font-normal">
                        {r.count === 1 ? "conquista" : "conquistas"}
                      </span>
                    </span>
                  </div>
                  <div className="hall-step-base" aria-hidden="true" />
                </button>
              ))}
            </div>
            {ranks.length > 6 && (
              <details className="mt-4 rounded-xl border border-white/20 bg-white p-3">
                <summary className="cursor-pointer text-sm font-semibold">
                  Demais classificados ({ranks.length - 6})
                </summary>
                <ol className="mt-2 space-y-2">
                  {ranks.slice(6).map((r) => (
                    <li
                      key={r.person.id}
                      className="flex items-center gap-3 rounded-lg bg-[#F7F5F1] p-3"
                    >
                      <strong className="w-8 shrink-0 text-sm">
                        {r.position}º
                      </strong>
                      <Portrait
                        photo={
                          r.person.photo ??
                          published.find((a) => a.person === r.person.id)
                            ?.photo ??
                          ""
                        }
                        name={r.person.name}
                        className="aspect-square size-10 shrink-0 rounded-full"
                      />
                      <span className="min-w-0 flex-1">
                        <strong className="block text-sm">
                          {r.person.name}
                        </strong>
                        <span className="text-sm">
                          {sectorName(r.person.sector)}
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-[#C54108]">
                        {r.count} {r.count === 1 ? "conquista" : "conquistas"}
                      </span>
                    </li>
                  ))}
                </ol>
              </details>
            )}
            <p className="mt-4 text-xs text-stone-200">
              Classificação por reconhecimentos publicados. Empates compartilham
              a posição.
            </p>
          </section>
        ) : (
          <p className="rounded-xl border bg-white p-6 text-center text-sm">
            Nenhum reconhecimento publicado para este filtro.
          </p>
        )}
      </div>
    );
  if (tab === "Histórico")
    return (
      <div className="space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">
            Histórico de reconhecimentos
          </h2>
          {filterButton}
        </header>
        {filterPanel()}
        {months.map((m) => (
          <details key={m} className="rounded-xl border bg-white p-4">
            <summary className="cursor-pointer font-semibold marker:text-[#C54108]">
              {periodLabel(m)}
              <span className="ml-2 text-sm font-normal text-stone-600">
                {history.filter((a) => a.month === m).length} reconhecimentos
              </span>
            </summary>
            <div className="mt-4 space-y-4">
              {groups(history.filter((a) => a.month === m))}
            </div>
          </details>
        ))}
        {!months.length && (
          <p className="rounded-xl border bg-white p-6 text-center text-sm">
            Nenhum reconhecimento publicado para este filtro.
          </p>
        )}
      </div>
    );
  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3">
        <Portrait
          photo={own?.photo ?? ""}
          name={own?.name ?? "Meu perfil"}
          className="aspect-square size-14 shrink-0 rounded-full"
        />
        <div>
          <h2 className="text-xl font-semibold">
            Sua trajetória de conquistas
          </h2>
          <p className="text-sm">{own?.name ?? "Minhas Conquistas"}</p>
        </div>
      </header>
      <AchievementTotals
        awards={mine}
        contract={
          scope.contract === "PJ" ? "PJ" : (own?.contract ?? scope.contract)
        }
      />
      <h3 className="font-semibold">Minha coleção</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {mine.map((a) => (
          <button
            key={a.id}
            onClick={() => open(a)}
            className="hall-medal-card rounded-2xl border bg-white p-4 text-center"
          >
            <span className="mx-auto mb-3 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-50 to-[#C4A064] shadow-inner">
              <Medal size={46} strokeWidth={1.4} className="text-[#684713]" />
            </span>
            <strong className="block text-sm">{a.category.name}</strong>
            <span className="mt-2 block text-sm text-stone-600">
              {periodLabel(a.month)}
            </span>
          </button>
        ))}
      </div>
      {!mine.length && (
        <p className="rounded-xl border bg-white p-6 text-center text-sm">
          Suas conquistas publicadas aparecerão aqui.
        </p>
      )}
    </div>
  );
}
