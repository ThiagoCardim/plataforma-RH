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
}: {
  rows: Evaluation[];
  title?: string;
  compact?: boolean;
}) {
  const months = [...new Set(rows.map((e) => e.cycle.start.slice(0, 7)))]
    .sort()
    .slice(-6);
  return (
    <section className="rounded-2xl border bg-white p-4 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold">{title}</h3>
      {!months.length ? (
        <p className="py-12 text-center text-sm">Nenhum resultado publicado.</p>
      ) : (
        <>
          <svg
            viewBox="0 0 560 170"
            role="img"
            aria-label={title}
            className={compact ? "h-36 w-full" : "w-full min-h-44"}
          >
            <g stroke="#e7e5e4" strokeDasharray="4 5">
              {[15, 75, 135].map((y) => (
                <line key={y} x1="20" y1={y} x2="540" y2={y} />
              ))}
            </g>
            {[0, 5, 10].map((value) => (
              <text
                key={value}
                x="0"
                y={139 - value * 12}
                fill="#78716c"
                fontSize="10"
              >
                {value}
              </text>
            ))}
            {["Operacional", "Comportamental"].map((kind, k) => {
              const points = months
                .map((m, i) => ({
                  x:
                    months.length === 1
                      ? 280
                      : 30 + (i * 500) / (months.length - 1),
                  value: average(
                    rows.filter(
                      (e) =>
                        e.template.kind === kind && e.cycle.start.startsWith(m),
                    ),
                  ),
                }))
                .filter((p) => p.value !== null);
              return (
                <g
                  key={kind}
                  stroke={k ? "#36332f" : "#c94409"}
                  fill="none"
                  strokeWidth="3"
                >
                  {k === 0 && points.length > 1 && (
                    <polygon
                      stroke="none"
                      fill="#c9440910"
                      points={`${points[0].x},135 ${points.map((p) => `${p.x},${135 - p.value! * 12}`).join(" ")} ${points.at(-1)!.x},135`}
                    />
                  )}
                  <polyline
                    points={points
                      .map((p) => `${p.x},${135 - p.value! * 12}`)
                      .join(" ")}
                  />
                  {points.map((p) => (
                    <circle
                      key={p.x}
                      cx={p.x}
                      cy={135 - p.value! * 12}
                      r="5"
                      fill="white"
                    >
                      <title>
                        {kind === "Operacional" ? "Técnica" : "Comportamental"}:{" "}
                        {grade(p.value)}
                      </title>
                    </circle>
                  ))}
                </g>
              );
            })}
            {months.map((m, i) => (
              <text
                key={m}
                x={
                  months.length === 1
                    ? 280
                    : 30 + (i * 500) / (months.length - 1)
                }
                y="162"
                textAnchor="middle"
                fill="#57534e"
                fontSize="12"
              >
                {new Intl.DateTimeFormat("pt-BR", {
                  month: "short",
                  timeZone: "UTC",
                })
                  .format(new Date(m + "-01T12:00:00Z"))
                  .replace(".", "")}
              </text>
            ))}
          </svg>
          <div className="mt-2 flex flex-wrap gap-4 text-xs">
            <span className="text-primary">● Técnica</span>
            {rows.some((e) => e.template.kind === "Comportamental") && (
              <span>● Comportamental</span>
            )}
          </div>
          {!compact && (
            <div
              className="mt-4 grid gap-1.5 border-t pt-3"
              style={{
                gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
              }}
            >
              {months.map((m) => (
                <div
                  key={m}
                  className="min-w-0 rounded-lg bg-stone-50 px-1 py-2 text-center"
                >
                  <p className="text-xs font-medium">
                    {m.slice(5)}/{m.slice(2, 4)}
                  </p>
                  <p
                    className="mt-1 text-base font-semibold text-primary"
                    aria-label="Nota técnica"
                  >
                    {grade(
                      average(
                        rows.filter(
                          (e) =>
                            e.template.kind === "Operacional" &&
                            e.cycle.start.startsWith(m),
                        ),
                      ),
                    )}
                  </p>
                  {rows.some((e) => e.template.kind === "Comportamental") && (
                    <p
                      className="text-sm font-semibold"
                      aria-label="Nota comportamental"
                    >
                      {grade(
                        average(
                          rows.filter(
                            (e) =>
                              e.template.kind === "Comportamental" &&
                              e.cycle.start.startsWith(m),
                          ),
                        ),
                      )}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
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
