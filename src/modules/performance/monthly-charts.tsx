import { monthlyScore, type MonthlyState } from "./monthly-model";
import type { Evaluation } from "./model";
export const grade = (n: number | null) =>
  n === null ? "—" : n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
export const average = (rows: Evaluation[]) => {
  const values = rows.map(monthlyScore).filter((n): n is number => n !== null);
  return values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : null;
};
export function EvolutionChart({
  rows,
  title = "Evolução mensal",
  compact = false,
  serviceOnly = false,
}: {
  rows: Evaluation[];
  title?: string;
  compact?: boolean;
  serviceOnly?: boolean;
}) {
  const months = [...new Set(rows.map((e) => e.cycle.start.slice(0, 7)))]
    .sort()
    .slice(-6);
  return (
    <section className="flex h-full min-w-0 flex-col rounded-2xl border bg-white p-4 shadow-sm">
      <header className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs">Notas de 0 a 10</span>
      </header>
      {!months.length ? (
        <p className="py-12 text-center text-sm">Nenhum resultado publicado.</p>
      ) : (
        <>
          <svg
            viewBox="0 0 700 210"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={title}
            className={compact ? "h-56 w-full sm:h-60" : "h-72 w-full"}
          >
            {[0, 5, 10].map((n) => (
              <g key={n}>
                <line
                  x1="36"
                  x2="672"
                  y1={170 - n * 13}
                  y2={170 - n * 13}
                  stroke="#e7e5e4"
                  strokeDasharray="4 5"
                />
                <text x="8" y={175 - n * 13} fontSize="14" fill="#57534e">
                  {n}
                </text>
              </g>
            ))}
            {(serviceOnly
              ? ["Operacional"]
              : ["Operacional", "Comportamental"]
            ).map((kind, k) => {
              const points = months
                  .map((m, i) => ({
                    month: m,
                    x:
                      months.length === 1
                        ? 350
                        : 50 + (i * 602) / (months.length - 1),
                    value: average(
                      rows.filter(
                        (e) =>
                          e.template.kind === kind &&
                          e.cycle.start.startsWith(m),
                      ),
                    ),
                  }))
                  .filter((p) => p.value !== null),
                color = k ? "#36332f" : "#c94409";
              return (
                <g key={kind}>
                  <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2.5"
                    points={points
                      .map((p) => `${p.x},${170 - p.value! * 13}`)
                      .join(" ")}
                  />
                  {points.map((p) => (
                    <g key={p.month}>
                      <circle
                        cx={p.x}
                        cy={170 - p.value! * 13}
                        r="4.5"
                        fill="white"
                        stroke={color}
                        strokeWidth="2"
                      >
                        <title>
                          {p.month} ·{" "}
                          {kind === "Operacional"
                            ? serviceOnly
                              ? "Qualidade das Entregas"
                              : "Técnica"
                            : "Comportamental"}
                          : {grade(p.value)}
                        </title>
                      </circle>
                      <text
                        x={p.x}
                        y={Math.min(185, 170 - p.value! * 13 + (k ? 23 : -12))}
                        textAnchor="middle"
                        fontSize="15"
                        fontWeight="600"
                        fill={color}
                        stroke="white"
                        strokeWidth="4"
                        paintOrder="stroke"
                      >
                        {grade(p.value)}
                      </text>
                    </g>
                  ))}
                </g>
              );
            })}
            {months.map((m, i) => (
              <text
                key={m}
                x={
                  months.length === 1
                    ? 350
                    : 50 + (i * 602) / (months.length - 1)
                }
                y="203"
                textAnchor="middle"
                fontSize="14"
                fill="#57534e"
              >
                {new Intl.DateTimeFormat("pt-BR", {
                  month: "short",
                  year: "2-digit",
                  timeZone: "UTC",
                }).format(new Date(m + "-01T12:00:00Z"))}
              </text>
            ))}
          </svg>
          <div className="mt-2 flex flex-wrap gap-4 text-sm">
            <span className="text-primary">
              ● {serviceOnly ? "Qualidade das Entregas" : "Técnica"}
            </span>
            {!serviceOnly &&
              rows.some((e) => e.template.kind === "Comportamental") && (
                <span>● Comportamental</span>
              )}
          </div>
        </>
      )}
    </section>
  );
}
export function SectorComparison({ state }: { state: MonthlyState }) {
  return (
    <section className="rounded-2xl border bg-white p-4 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold">Resultados por setor</h3>
      <div className="space-y-4">
        {state.areas
          .filter((a) =>
            state.people.some((p) => !p.archived && p.sector === a.id),
          )
          .map((a) => {
            const ids = new Set(
              state.people
                .filter((p) => p.sector === a.id && !p.archived)
                .map((p) => p.id),
            );
            const n = average(
              state.evaluations.filter(
                (e) =>
                  ids.has(e.person) &&
                  e.status === "Publicada" &&
                  e.template.kind === "Operacional",
              ),
            );
            return (
              <div key={a.id}>
                <p className="mb-1 flex justify-between text-xs">
                  <span>{a.name}</span>
                  <strong>{grade(n)} / 10</strong>
                </p>
                <div className="h-2 rounded-full bg-stone-100">
                  <div
                    style={{ width: `${(n ?? 0) * 10}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-orange-300 to-orange-700"
                  />
                </div>
              </div>
            );
          })}
      </div>
    </section>
  );
}
