"use client";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sun,
  Sunset,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type Occurrence, type State, weekdays, key } from "./model";
import { Avatar, dateLabel } from "./components";
export function HomeCalendar({
  grid,
  month,
  today,
  selectedDay,
  setDay,
  events,
  state,
  moveMonth,
  setMonth,
  open,
}: {
  grid: string[];
  month: string;
  today: string;
  selectedDay: string | null;
  setDay: (d: string) => void;
  events: Occurrence[];
  state: State;
  moveMonth: (n: number) => void;
  setMonth: (m: string) => void;
  open: (o: Occurrence) => void;
}) {
  const selected = events.filter((o) => o.date === selectedDay);
  return (
    <div
      className={`grid items-start gap-3 ${selectedDay ? "xl:grid-cols-[minmax(0,1fr)_280px]" : ""}`}
    >
      <section className="home-calendar overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
          <div className="flex items-center gap-1">
            <CalendarDays size={19} className="mx-2 text-primary" />
            <Input
              type="month"
              value={month}
              aria-label="Mês"
              className="w-44 border-0 bg-transparent font-semibold"
              onChange={(e) => {
                if (/^\d{4}-\d{2}$/.test(e.target.value))
                  setMonth(e.target.value);
              }}
            />
          </div>
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setMonth(today.slice(0, 7));
                setDay(today);
              }}
            >
              Hoje
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Mês anterior"
              onClick={() => moveMonth(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Próximo mês"
              onClick={() => moveMonth(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[620px]">
            <div className="grid grid-cols-7 bg-stone-50">
              {weekdays.map((w) => (
                <span className="p-2 text-center text-xs font-semibold" key={w}>
                  {w}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 auto-rows-[132px]">
              {grid.map((d) => {
                const items = events.filter((o) => o.date === d);
                return (
                  <div
                    key={d}
                    className={`overflow-hidden border-t border-r p-1.5 ${selectedDay === d ? "bg-orange-50/60" : !d.startsWith(month) ? "bg-stone-50" : "bg-white"}`}
                  >
                    <button
                      aria-label={`Selecionar dia ${d}`}
                      aria-pressed={selectedDay === d}
                      onClick={() => setDay(d)}
                      className={`mb-1 flex size-6 items-center justify-center rounded-full text-xs transition-colors hover:ring-2 hover:ring-orange-200 ${d === today ? "bg-primary font-semibold text-white" : ""}`}
                    >
                      {Number(d.slice(-2))}
                    </button>
                    <div className="space-y-1">
                      {items.slice(0, 3).map((o) => (
                        <button
                          key={key(o.person, o.date)}
                          className={`home-calendar-event ${o.period === "Manhã" ? "home-period-morning" : o.period === "Tarde" ? "home-period-afternoon" : ""}`}
                          onClick={() => open(o)}
                          title={`${state.people.find((p) => p.id === o.person)?.name} · ${o.period}`}
                        >
                          <span className="truncate font-medium">
                            {state.people.find((p) => p.id === o.person)?.name}
                          </span>
                          <span className="shrink-0 text-[10px]">
                            {o.period === "Dia completo"
                              ? "Integral"
                              : o.period}
                          </span>
                        </button>
                      ))}
                      {items.length > 3 && (
                        <button
                          className="px-1 text-xs font-semibold text-primary hover:underline"
                          onClick={() => setDay(d)}
                        >
                          + {items.length - 3}{" "}
                          {items.length - 3 === 1 ? "pessoa" : "pessoas"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
      {selectedDay && (
        <aside className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{dateLabel(selectedDay)}</h2>
            <span className="rounded-full bg-orange-50 px-2 py-1 text-xs text-primary">
              {selected.length}
            </span>
          </div>
          <div className="space-y-2">
            {selected.map((o) => {
              const p = state.people.find((p) => p.id === o.person)!;
              const Icon = o.period === "Tarde" ? Sunset : Sun;
              return (
                <button
                  key={key(o.person, o.date)}
                  onClick={() => open(o)}
                  className="flex w-full items-center gap-2 rounded-xl border p-3 text-left transition-colors hover:border-orange-300 hover:bg-orange-50/50"
                >
                  <Avatar name={p.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {p.name}
                    </span>
                    <span className="flex items-center gap-1 text-xs">
                      <Icon size={12} />
                      {o.period === "Dia completo" ? "Integral" : o.period}
                    </span>
                  </span>
                  <ArrowUpRight size={15} />
                </button>
              );
            })}
            {!selected.length && (
              <p className="py-6 text-center text-sm">
                Nenhum Home Office autorizado.
              </p>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
