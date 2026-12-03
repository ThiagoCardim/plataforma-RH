import { admin, assert, type Scope } from "../career/model";
import { initialLeaderGoals } from "./leader-goals-model";
import type { MonthlyState } from "./monthly-model";
export function prepareMatrix(
  s: MonthlyState,
  c: Scope,
  person: string,
  month: string,
): MonthlyState {
  const p = s.people.find((p) => p.id === person);
  assert(
    s.org === c.org &&
      p &&
      (admin(c) || (c.leader && c.contract !== "PJ" && p.user === c.user)),
    "Acompanhamento fora do seu escopo.",
  );
  assert(/^\d{4}-(0[1-9]|1[0-2])$/.test(month), "Competência inválida.");
  const end = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(5)),
    0,
  ).getDate();
  const records = [...(s.goalResults ?? [])];
  for (const g of initialLeaderGoals(s).filter(
    (g) =>
      (g.kind === "Geral" || g.leaders.includes(person)) &&
      g.start <= `${month}-${end}` &&
      g.end >= `${month}-01`,
  )) {
    const existing = records.filter(
      (r) =>
        r.matrix &&
        r.goal.id === g.id &&
        r.person === person &&
        r.start.startsWith(month),
    );
    if (existing.length) continue;
    const legacy = records.filter(
      (r) =>
        !r.matrix &&
        r.goal.id === g.id &&
        r.person === person &&
        r.start.startsWith(month),
    );
    // Existing months with recorded results remain readable; never replace their facts.
    if (legacy.some((r) => r.actual !== null)) continue;
    const slots = Array.from({ length: Math.ceil(end / 7) }, (_, i) => ({
      start: `${month}-${String(i * 7 + 1).padStart(2, "0")}`,
      end: `${month}-${String(Math.min(end, i * 7 + 7)).padStart(2, "0")}`,
    })).filter((w) => w.start <= g.end && w.end >= g.start);
    for (const [i, w] of slots.entries())
      records.push({
        id: `matrix:${g.id}:${person}:${w.start}`,
        person,
        goal: structuredClone(g),
        start: w.start < g.start ? g.start : w.start,
        end: w.end > g.end ? g.end : w.end,
        matrix: true,
        expected:
          g.frequency === "Mensal"
            ? i === slots.length - 1
              ? g.quantity
              : 0
            : g.frequency === "Quinzenal"
              ? i % 2 === 1 || i === slots.length - 1
                ? g.quantity
                : 0
              : g.quantity,
        actual: null,
        evidence: "",
        note: "",
      });
  }
  return { ...s, goalResults: records };
}
