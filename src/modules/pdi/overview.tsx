"use client";
import {
  ArrowUpRight,
  Flag,
  TrendingUp,
  ChevronRight,
  Layers3,
  Sparkles,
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
      <section className="pdi-hero relative isolate flex items-center justify-between gap-4 overflow-hidden rounded-2xl px-5 py-5 text-white sm:px-6">
        <div className="relative z-10 max-w-xl">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-orange-200">
            <Sparkles size={14} />
            Desenvolvimento contínuo
          </p>
          <h2 className="text-xl font-semibold leading-tight sm:text-2xl">
            Cada ação constrói
            <br />o próximo degrau.
          </h2>
          <p className="mt-2 max-w-md text-sm text-stone-200">
            Transforme potencial em conquistas, com objetivos claros e
            acompanhamento próximo.
          </p>
        </div>
        <svg
          className="pointer-events-none absolute right-0 h-full w-48 opacity-30 sm:relative sm:h-32 sm:w-80 sm:shrink-0 sm:opacity-100"
          viewBox="0 0 320 170"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="pdi-stairs"
              x1="40"
              y1="140"
              x2="280"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#C94409" stopOpacity=".15" />
              <stop offset="1" stopColor="#FB923C" stopOpacity=".85" />
            </linearGradient>
          </defs>
          <path
            d="M0 145L320 15M40 150L320 55M90 150L320 100"
            stroke="white"
            strokeOpacity=".06"
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <g
              key={i}
              className="pdi-step"
              style={{ animationDelay: `${i * 0.3}s` }}
            >
              <path
                d={`M${25 + i * 48} ${118 - i * 21}l30 -14 35 14 -30 14Z`}
                fill="url(#pdi-stairs)"
                stroke="#FDBA74"
                strokeOpacity=".4"
              />
              <path
                d={`M${25 + i * 48} ${118 - i * 21}v24l35 14v-24Z`}
                fill="#C94409"
                fillOpacity=".22"
              />
              <path
                d={`M${60 + i * 48} ${132 - i * 21}l30 -14v24l-30 14Z`}
                fill="#FB923C"
                fillOpacity=".12"
              />
            </g>
          ))}
          <path
            className="pdi-ascent"
            d="M20 95C80 80 115 55 150 42S230 7 285 4"
            stroke="#FDBA74"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="285" cy="4" r="4" fill="#FFEDD5" />
        </svg>
      </section>
      <div className="grid gap-3 lg:grid-cols-[minmax(310px,.9fr)_minmax(0,1.6fr)]">
        <button
          className="pdi-coverage relative flex items-center gap-5 rounded-2xl border border-orange-200 p-5 text-left shadow-sm transition hover:shadow-md"
          onClick={() => onMetric("coverage")}
        >
          <div className="relative size-32 shrink-0">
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
            <strong className="absolute inset-0 flex items-center justify-center text-3xl">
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
        <section className="overflow-hidden rounded-2xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3">
            <h3 className="flex items-center gap-2 font-semibold">
              <Layers3 size={18} className="text-primary" />
              Prioridades de desenvolvimento
            </h3>
            <span className="text-xs text-muted-foreground">
              Acompanhamento gerencial
            </span>
          </header>
          <div className="grid divide-y sm:grid-cols-2 sm:divide-y-0">
            {metrics
              .filter((m) =>
                ["missing", "pending", "late", "monthly", "soon"].includes(
                  m[2],
                ),
              )
              .map(([label, value, id]) => (
                <button
                  key={id}
                  onClick={() => onMetric(id)}
                  className="group flex items-center gap-3 border-b border-border/60 px-4 py-2.5 text-left transition hover:bg-orange-50/70"
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-lg font-semibold ${Number(value) > 0 ? "bg-orange-100 text-orange-900" : "bg-muted text-muted-foreground"}`}
                  >
                    {value}
                  </span>
                  <span className="flex-1 text-sm">{label}</span>
                  <ChevronRight
                    size={15}
                    className="text-muted-foreground group-hover:text-primary"
                  />
                </button>
              ))}
            <button
              onClick={() => onMetric("active")}
              className="flex items-center gap-3 px-4 py-2.5 text-left transition hover:bg-muted"
            >
              <strong className="text-lg">
                {metrics.find((m) => m[2] === "active")?.[1]}
              </strong>
              <span className="text-sm">com PDI ativo</span>
              <span className="ml-auto text-xs text-muted-foreground">
                de {metrics[1][1]} elegíveis
              </span>
            </button>
          </div>
        </section>
      </div>
      <section>
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <TrendingUp size={19} className="text-primary" />
            Progresso por setor
          </h2>
          <span className="text-sm">
            {metrics[1][1]} profissionais elegíveis
          </span>
        </header>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sectors.map((s, index) => (
            <button
              key={s.name}
              onClick={() => onSector(s.name)}
              className="group rounded-2xl border bg-card p-4 text-left shadow-sm transition hover:border-primary/30 hover:shadow-md"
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
                <strong
                  className={
                    s.active
                      ? "text-lg"
                      : "text-xs font-medium text-muted-foreground"
                  }
                >
                  {s.active ? (
                    <>
                      <span className="mr-1 text-xs font-normal text-muted-foreground">
                        Ações
                      </span>
                      {s.progress}%
                    </>
                  ) : (
                    "Sem PDI ativo"
                  )}
                </strong>
              </div>
              <div
                className={`h-2 rounded-full ${s.active ? "bg-muted" : "border border-dashed border-stone-300 bg-transparent"}`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-300 to-primary"
                  style={{ width: `${s.progress}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Cobertura de PDI</span>
                <strong>
                  {s.total ? Math.round((s.active / s.total) * 100) : 0}%
                </strong>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs">
                <span>
                  <strong className="text-base">{s.total}</strong> elegíveis
                </span>
                <span
                  className={
                    s.active ? "text-emerald-800" : "text-muted-foreground"
                  }
                >
                  <strong className="text-base">{s.active}</strong> com PDI
                  ativo
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
