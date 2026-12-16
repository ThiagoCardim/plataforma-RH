import { admin, assert, uid, type Scope } from "../career/model";
import type { LeaderGoal } from "./leader-goals-model";
import type { MonthlyState, MonthlyTemplate } from "./monthly-model";
import { monthlyMayEdit, serviceCompatible } from "./monthly-model";
export function saveTeamTemplate(
  s: MonthlyState,
  c: Scope,
  t: MonthlyTemplate,
) {
  const old = s.teamModels?.find((x) => x.id === t.id);
  assert(
    s.org === c.org &&
      (admin(c) || (c.leader && c.contract !== "PJ")) &&
      (!old || admin(c) || old.owner === c.user),
    "Template fora do seu escopo.",
  );
  assert(
    ["Operacional", "Comportamental"].includes(t.kind) &&
      t.name.trim() &&
      t.criteria.length > 0 &&
      new Set(t.criteria.map((x) => x.id)).size === t.criteria.length &&
      Number.isFinite(t.criteria.reduce((sum, x) => sum + x.weight, 0)) &&
      t.criteria.every(
        (x) => x.name.trim() && Number.isFinite(x.weight) && x.weight > 0,
      ),
    "Informe critérios e pesos válidos.",
  );
  assert(
    !t.serviceOnly || serviceCompatible(t),
    "Use critérios dos serviços contratados para PJ.",
  );
  const model: MonthlyTemplate = {
    ...structuredClone(t),
    owner: old?.owner ?? c.user,
    min: 0,
    max: 10,
    version: (old?.version ?? 0) + 1,
    periodicity: "Mensal",
    contracts: t.serviceOnly ? ["PJ"] : ["CLT", "Estágio"],
  };
  return {
    ...s,
    teamModels: [...(s.teamModels ?? []).filter((x) => x.id !== t.id), model],
  };
}
export function applyTeamTemplate(
  s: MonthlyState,
  c: Scope,
  id: string,
  template: string,
) {
  const e = s.evaluations.find((x) => x.id === id),
    p = s.people.find((x) => x.id === e?.person),
    t =
      s.teamModels?.find((x) => x.id === template) ??
      s.monthly?.models.find((x) => x.id === template);
  assert(
    e &&
      p &&
      monthlyMayEdit(s, c, p) &&
      e.status !== "Publicada" &&
      t &&
      t.kind === e.template.kind &&
      t.contracts.includes(p.contract) &&
      (p.contract !== "PJ" || serviceCompatible(t)) &&
      (!t.owner || t.owner === p.leader),
    "Modelo não autorizado para esta avaliação.",
  );
  return {
    ...s,
    evaluations: s.evaluations.map((x) =>
      x.id !== id
        ? x
        : {
            ...x,
            template: structuredClone(t),
            answers: t.criteria.map((cr) => ({
              criterion: cr.id,
              value: null,
              justification: "",
              evidence: "",
            })),
          },
    ),
  };
}
function guard(s: MonthlyState, c: Scope, person: string, month: string) {
  assert(
    s.org === c.org &&
      admin(c) &&
      s.people.some(
        (p) => p.id === person && p.isLeader && p.contract !== "PJ",
      ),
    "Planejamento restrito ao RH e Diretoria.",
  );
  assert(/^\d{4}-(0[1-9]|1[0-2])$/.test(month), "Competência inválida.");
}
export function savePlannedGoal(
  s: MonthlyState,
  c: Scope,
  person: string,
  month: string,
  g: LeaderGoal,
  weeks: number[],
  editId?: string,
) {
  guard(s, c, person, month);
  const days = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(5)),
    0,
  ).getDate();
  assert(
    g.name.trim() &&
      Number.isFinite(g.weight) &&
      g.weight > 0 &&
      Number.isFinite(g.quantity) &&
      g.quantity > 0 &&
      ["Semanal", "Quinzenal", "Mensal"].includes(g.frequency) &&
      ["Quantitativo", "Qualitativo", "Percentual"].includes(
        g.measure ?? "Quantitativo",
      ),
    "Preencha nome, quantidade, frequência e peso válidos.",
  );
  assert(
    (g.measure !== "Percentual" || g.quantity <= 100) &&
      (g.measure !== "Qualitativo" || g.quantity <= 10),
    "Quantidade fora da escala do indicador.",
  );
  assert(
    weeks.length > 0 &&
      new Set(weeks).size === weeks.length &&
      weeks.every(
        (w) => Number.isInteger(w) && w >= 1 && w <= Math.ceil(days / 7),
      ),
    "Selecione as semanas de execução.",
  );
  const all = s.goalResults ?? [],
    old = all.filter(
      (r) =>
        r.person === person &&
        r.start.startsWith(month) &&
        r.goal.id === editId &&
        !r.removed,
    );
  assert(!editId || old.length > 0, "Meta não encontrada nesta competência.");
  // A new immutable plan revision preserves results and validations from the previous revision.
  const id = uid(),
    order =
      old[0]?.order ??
      all.filter((r) => r.person === person && r.start.startsWith(month))
        .length;
  const records = weeks
    .sort((a, b) => a - b)
    .map((w) => ({
      id: `plan:${id}:${w}`,
      person,
      goal: {
        ...structuredClone(g),
        id,
        kind: "Individual" as const,
        leaders: [person],
      },
      matrix: true,
      order,
      start: `${month}-${String((w - 1) * 7 + 1).padStart(2, "0")}`,
      end: `${month}-${String(Math.min(w * 7, days)).padStart(2, "0")}`,
      expected:
        g.frequency === "Mensal" &&
        g.measure !== "Percentual" &&
        g.measure !== "Qualitativo"
          ? g.quantity / weeks.length
          : g.quantity,
      actual: null,
      evidence: "",
      note: "",
    }));
  return {
    ...s,
    goalResults: [
      ...all.map((r) =>
        old.some((o) => o.id === r.id) ? { ...r, removed: true } : r,
      ),
      ...records,
    ],
  };
}
export function changePlannedGoal(
  s: MonthlyState,
  c: Scope,
  person: string,
  month: string,
  id: string,
  action: "remove" | "up" | "down" | "duplicate",
) {
  guard(s, c, person, month);
  const rows = (s.goalResults ?? []).filter(
    (r) => r.person === person && r.start.startsWith(month) && !r.removed,
  );
  const goals = [
    ...new Map(
      rows
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((r) => [r.goal.id, r]),
    ).values(),
  ];
  const index = goals.findIndex((r) => r.goal.id === id);
  assert(index >= 0, "Meta não encontrada.");
  const source = rows.filter((r) => r.goal.id === id);
  if (action === "duplicate")
    return savePlannedGoal(
      s,
      c,
      person,
      month,
      { ...source[0].goal, name: source[0].goal.name + " · cópia" },
      source.map((r) => Math.floor((Number(r.start.slice(-2)) - 1) / 7) + 1),
    );
  if (action === "remove")
    return {
      ...s,
      goalResults: s.goalResults?.map((r) =>
        source.some((x) => x.id === r.id) ? { ...r, removed: true } : r,
      ),
    };
  const target = index + (action === "up" ? -1 : 1);
  if (target < 0 || target >= goals.length) return s;
  [goals[index], goals[target]] = [goals[target], goals[index]];
  return {
    ...s,
    goalResults: s.goalResults?.map((r) =>
      rows.some((x) => x.id === r.id)
        ? { ...r, order: goals.findIndex((g) => g.goal.id === r.goal.id) }
        : r,
    ),
  };
}
export function reusePlanning(
  s: MonthlyState,
  c: Scope,
  person: string,
  from: string,
  to: string,
) {
  guard(s, c, person, to);
  assert(from !== to, "Selecione outra competência.");
  const source = (s.goalResults ?? []).filter(
    (r) => r.person === person && r.start.startsWith(from) && !r.removed,
  );
  assert(source.length, "Não há planejamento nesta competência.");
  const days = new Date(
    Number(to.slice(0, 4)),
    Number(to.slice(5)),
    0,
  ).getDate();
  assert(
    source.every((r) => Number(r.start.slice(-2)) <= days),
    "O planejamento contém uma quinta semana que não existe no mês de destino. Adicione essas metas manualmente nas semanas desejadas.",
  );
  let next = s;
  for (const id of new Set(source.map((r) => r.goal.id))) {
    const group = source.filter((r) => r.goal.id === id),
      newId = uid();
    next = {
      ...next,
      goalResults: [
        ...(next.goalResults ?? []),
        ...group
          .filter((r) => Number(r.start.slice(-2)) <= days)
          .map((r) => ({
            ...structuredClone(r),
            id: uid(),
            goal: { ...structuredClone(r.goal), id: newId },
            start: to + r.start.slice(7),
            end:
              to +
              "-" +
              String(Math.min(Number(r.end.slice(-2)), days)).padStart(2, "0"),
            actual: null,
            evidence: "",
            note: "",
            attachments: [],
            changes: [],
            validation: undefined,
            at: undefined,
            by: undefined,
          })),
      ],
    };
  }
  return next;
}
