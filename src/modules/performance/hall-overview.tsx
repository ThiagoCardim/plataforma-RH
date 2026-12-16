"use client";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Medal,
  Pause,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { periodLabel } from "@/components/ui/period-select";
import { Portrait, useReducedMotion } from "./ceremony";
import {
  generalRanking,
  latestPublishedMonth,
  publishedAwards,
  ownPublishedAwards,
} from "./hall-model";
import type { Award, PerformanceState } from "./model";
import type { Contract, Scope } from "../career/model";

export function AchievementTotals({
  awards,
  contract,
}: {
  awards: Award[];
  contract: Contract;
}) {
  const totals =
    contract === "PJ"
      ? [
          [
            "Reconhecimentos por entregas",
            awards.filter((a) => a.category.kind === "Operacional").length,
          ],
        ]
      : [
          ["Conquistas", awards.length],
          [
            "Culturais",
            awards.filter((a) => a.category.kind === "Comportamental").length,
          ],
          [
            "Setoriais",
            awards.filter((a) => a.category.kind === "Operacional").length,
          ],
        ];
  return (
    <div className={`grid gap-3 ${contract === "PJ" ? "" : "sm:grid-cols-3"}`}>
      {totals.map(([label, count]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3 rounded-xl border border-[#C4A064]/25 bg-white px-3 py-2"
        >
          <div>
            <strong className="text-2xl font-semibold text-[#8b632b]">
              {count}
            </strong>
            <p className="text-sm">{label}</p>
          </div>
          <Medal className="text-[#C4A064]" size={27} />
        </div>
      ))}
    </div>
  );
}
function DigitalFrame({
  state,
  awards,
  open,
}: {
  state: PerformanceState;
  awards: Award[];
  open: (a: Award) => void;
}) {
  const [index, setIndex] = useState(0),
    [paused, setPaused] = useState(false),
    [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const active = awards.length > 1 && !paused && !held && !reduced;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible")
        setIndex((i) => (i + 1) % awards.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [active, awards.length]);
  const a = awards[index % Math.max(awards.length, 1)],
    p = state.people.find((p) => p.id === a?.person);
  const move = (direction: number) => {
    setPaused(true);
    setIndex((i) => (i + direction + awards.length) % awards.length);
  };
  return (
    <section
      className="hall-digital-frame relative min-w-0 overflow-hidden rounded-2xl border border-[#C4A064]/40 bg-[#151310] text-white"
      aria-label="Porta-retrato dos destaques publicados"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <Sparkles size={18} className="text-[#C4A064]" />
          Destaques do Mês
        </h3>
        {a && (
          <span className="text-sm text-[#dbc49d]">{periodLabel(a.month)}</span>
        )}
      </div>
      {a && p ? (
        <button
          key={a.id}
          onClick={() => open(a)}
          className="hall-frame-slide relative flex min-h-44 w-full flex-col items-center justify-center gap-3 px-4 py-4 text-center sm:min-h-48 sm:flex-row sm:text-left"
          aria-live={active ? "off" : "polite"}
        >
          <div className="hall-frame-photo shrink-0 rounded-full p-1">
            <Portrait
              photo={p.photo || a.photo}
              name={p.name}
              className="aspect-square size-24 rounded-full ring-1 ring-[#C4A064]/60 sm:size-28"
            />
          </div>
          <div>
            <p className="text-sm font-medium text-[#C4A064]">
              {a.category.name}
            </p>
            <h4 className="mt-1 text-xl font-semibold sm:text-2xl">{p.name}</h4>
            <p className="mt-1 text-sm text-stone-300">
              {state.areas.find((x) => x.id === p.sector)?.name ?? p.sector}
            </p>
          </div>
        </button>
      ) : (
        <div className="flex min-h-48 flex-col items-center justify-center gap-4 p-6 text-center">
          <Trophy size={58} className="text-[#C4A064]" />
          <p>Nenhum reconhecimento publicado.</p>
        </div>
      )}
      {awards.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-3 py-2">
          <span className="text-sm text-stone-300">
            {(index % awards.length) + 1} de {awards.length}
          </span>
          <div className="flex gap-1">
            <Button
              size="icon"
              variant="secondary"
              aria-label="Destaque anterior"
              disabled={awards.length < 2}
              onClick={() => move(-1)}
            >
              <ChevronLeft size={17} />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              aria-label={
                reduced
                  ? "Reprodução automática desativada por movimento reduzido"
                  : paused
                    ? "Retomar destaques"
                    : "Pausar destaques"
              }
              aria-pressed={paused || reduced}
              disabled={awards.length < 2 || reduced}
              onClick={() => {
                setPaused((v) => !v);
                if (paused) setHeld(false);
              }}
            >
              {paused || reduced ? <Play size={16} /> : <Pause size={16} />}
            </Button>
            <Button
              size="icon"
              variant="secondary"
              aria-label="Próximo destaque"
              disabled={awards.length < 2}
              onClick={() => move(1)}
            >
              <ChevronRight size={17} />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
export function HallOverview({
  state,
  scope,
  navigate,
  open,
}: {
  state: PerformanceState;
  scope: Scope;
  navigate: (tab: string) => void;
  open: (a: Award) => void;
}) {
  const latest = latestPublishedMonth(state),
    rows = publishedAwards(state);
  const awards = rows
    .filter((a) => a.month === latest)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const ranking = generalRanking(state).filter((r) => r.count > 0);
  const own = state.people.find((p) => p.user === scope.user),
    mine = ownPublishedAwards(state, scope);
  return (
    <div className="space-y-3">
      <section className="hall-welcome relative isolate flex min-h-28 items-center overflow-hidden rounded-2xl bg-[#151310] px-5 py-4 text-white sm:px-6">
        <div
          className="hall-welcome-light pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div className="relative z-10">
          <p className="mb-2 flex items-center gap-2 text-sm font-medium tracking-wide text-[#C4A064]">
            <Sparkles size={16} />
            HALL DE DESTAQUES
          </p>
          <h2 className="text-2xl font-semibold leading-tight sm:text-3xl">
            Grandes atitudes.
            <br />
            Grandes conquistas.
          </h2>
        </div>
        <div
          className="hall-hero-trophy pointer-events-none relative ml-auto hidden size-20 shrink-0 items-center justify-center sm:flex lg:mr-6"
          aria-hidden="true"
        >
          <div className="absolute inset-0 rounded-full border border-[#C4A064]/25 shadow-[0_0_70px_#C4A06430]" />
          <Trophy size={110} strokeWidth={1.3} className="text-[#C4A064]" />
          {Array.from({ length: 9 }, (_, i) => (
            <span
              key={i}
              className="hall-gold-particle absolute size-1 rounded-full bg-[#C4A064]"
              style={{
                left: `${8 + ((i * 23) % 90)}%`,
                top: `${5 + ((i * 31) % 90)}%`,
                animationDelay: `${i * 0.3}s`,
              }}
            />
          ))}
        </div>
      </section>
      <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(290px,.7fr)]">
        <DigitalFrame key={latest} state={state} awards={awards} open={open} />
        <section className="flex min-w-0 flex-col rounded-2xl border border-[#C4A064]/25 bg-white p-3">
          <header className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-semibold">Ranking Geral</h3>
            <Trophy size={22} className="text-[#C4A064]" />
          </header>
          <ol className="flex-1 space-y-1">
            {ranking.slice(0, 5).map((r) => (
              <li
                key={r.person.id}
                className={`flex items-center gap-2 rounded-xl px-2 py-1 ${r.position === 1 ? "bg-[#C4A064]/15" : "bg-stone-50"}`}
              >
                <strong className="w-6 shrink-0 text-[#936b2e]">
                  {r.position}º
                </strong>
                <Portrait
                  photo={
                    r.person.photo ||
                    rows.find((a) => a.person === r.person.id)?.photo ||
                    ""
                  }
                  name={r.person.name}
                  className="aspect-square size-8 shrink-0 rounded-full"
                />
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                  <strong className="block text-sm">{r.person.name}</strong>
                  <span className="text-xs text-stone-600">
                    {state.areas.find((a) => a.id === r.person.sector)?.name ??
                      r.person.sector}
                  </span>
                </div>
                <span
                  className="text-lg font-semibold"
                  aria-label={`${r.count} reconhecimentos`}
                >
                  {r.count}
                </span>
              </li>
            ))}
          </ol>
          {!ranking.length && (
            <p className="py-8 text-sm">
              O ranking começa com os reconhecimentos publicados.
            </p>
          )}
          <Button
            variant="outline"
            size="sm"
            className="mt-2 w-full"
            onClick={() => navigate("Ranking Geral")}
          >
            Ver ranking completo
            <ArrowUpRight size={17} />
          </Button>
        </section>
      </div>
      <section className="space-y-2">
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Minhas Conquistas</h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => navigate("Minhas Conquistas")}
          >
            Ver coleção
            <ArrowUpRight size={17} />
          </Button>
        </header>
        <AchievementTotals
          awards={mine}
          contract={
            scope.contract === "PJ" ? "PJ" : (own?.contract ?? scope.contract)
          }
        />
      </section>
    </div>
  );
}
