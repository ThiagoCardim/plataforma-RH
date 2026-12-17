"use client";
import {
  ArrowUpRight,
  Flag,
  TrendingUp,
  Users,
  Clock3,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import "./pdi.css";
export type SectorProgress = {
  name: string;
  progress: number;
  active: number;
  total: number;
};
export function PdiOverview({
  metrics,
  sectors,
  onMetric,
  onSector,
}: {
  metrics: readonly (readonly [string, string | number, string])[];
  sectors: SectorProgress[];
  onMetric: (id: string) => void;
  onSector: (name: string) => void;
}) {
  const coverage = Number(String(metrics[0][1]).replace("%", ""));
  return (
    <div className="space-y-4">
      <section className="pdi-hero relative isolate flex min-h-28 items-center justify-between gap-4 overflow-hidden rounded-2xl px-5 py-4 text-white sm:px-6">
        <div className="relative z-10">
          <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-orange-200">
            Desenvolvimento contínuo
          </p>
          <h2 className="text-xl font-semibold sm:text-2xl">
            Potencial que se transforma em evolução.
          </h2>
          <p className="mt-1 max-w-xl text-sm text-stone-200">
            Objetivos claros, ações concretas e acompanhamento próximo.
          </p>
        </div>
        <svg
          className="pointer-events-none hidden h-20 w-64 shrink-0 sm:block"
          viewBox="0 0 256 96"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="pdi-path" x1="0" y1="96" x2="256" y2="0">
              <stop stopColor="#C94409" stopOpacity=".1" />
              <stop offset="1" stopColor="#FB923C" />
            </linearGradient>
          </defs>
          <path
            d="M0 90H42V71H89V49H143V30H196V8H250"
            stroke="white"
            strokeOpacity=".1"
            strokeWidth="2"
          />
          <path
            className="pdi-ascent"
            d="M8 85C47 85 55 55 91 55S136 28 167 28 212 5 245 5"
            stroke="url(#pdi-path)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="91" cy="55" r="4" fill="#FDBA74" />
          <circle cx="167" cy="28" r="4" fill="#FB923C" />
          <circle cx="245" cy="5" r="4" fill="#FFEDD5" />
        </svg>
      </section>
      <div className="grid gap-3 lg:grid-cols-[minmax(280px,.8fr)_minmax(0,2fr)]">
        <button
          className="pdi-coverage flex items-center gap-4 rounded-2xl border border-orange-200 p-4 text-left transition hover:shadow-md"
          onClick={() => onMetric("coverage")}
        >
          <div className="relative size-28 shrink-0">
            <svg
              viewBox="0 0 120 120"
              className="size-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="51"
                fill="none"
                stroke="#F5D9C8"
                strokeWidth="8"
              />
              <circle
                cx="60"
                cy="60"
                r="51"
                fill="none"
                stroke="#C94409"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="320.44"
                strokeDashoffset={320.44 * (1 - coverage / 100)}
              />
            </svg>
            <strong className="absolute inset-0 flex items-center justify-center text-2xl">
              {coverage}%
            </strong>
          </div>
          <div>
            <Flag size={20} className="mb-2 text-primary" />
            <h3 className="font-semibold">Cobertura de PDI</h3>
            <p className="mt-1 text-sm">Meta: 100%</p>
            <span className="mt-2 flex items-center gap-1 text-sm font-medium text-primary">
              Ver profissionais <ArrowUpRight size={15} />
            </span>
          </div>
        </button>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {metrics
            .filter((m) => m[2] !== "coverage" && m[2] !== "all")
            .map(([label, value, id], index) => {
              const Icon = [
                CheckCircle2,
                Users,
                Clock3,
                AlertCircle,
                Clock3,
                TrendingUp,
              ][index];
              return (
                <button
                  key={id}
                  onClick={() => onMetric(id)}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition hover:-translate-y-0.5 hover:shadow-sm motion-reduce:transform-none ${id === "missing" ? "border-orange-200 bg-orange-50/70" : "border-border bg-card"}`}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${id === "missing" ? "bg-primary/10 text-primary" : "bg-muted text-stone-600"}`}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <strong className="text-2xl font-semibold leading-none">
                      {value}
                    </strong>
                    <p className="mt-1 text-sm leading-snug">{label}</p>
                  </div>
                </button>
              );
            })}
        </div>
      </div>
      <section className="rounded-2xl border bg-card p-4">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <TrendingUp size={19} className="text-primary" />
            Progresso por setor
          </h2>
          <span className="text-sm">
            {metrics[1][1]} profissionais elegíveis
          </span>
        </header>
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          {sectors.map((s, index) => (
            <button
              key={s.name}
              onClick={() => onSector(s.name)}
              className="group text-left"
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-medium group-hover:text-primary">
                    {s.name}
                  </span>
                </div>
                <strong className="text-lg">{s.progress}%</strong>
              </div>
              <div className="h-2 rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-300 to-primary"
                  style={{ width: `${s.progress}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {s.active} de {s.total} com PDI ativo · progresso das ações
                validadas
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
