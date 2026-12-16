import { admin, assert, uid, dateNow, type Scope } from "../career/model";
import { type Registry, current } from "../people/registry";
import {
  type PerformanceState,
  type Member,
  type Template,
  type Evaluation,
  type Answer,
  score,
} from "./model";
import { initialLeaderGoals, type LeaderGoal } from "./leader-goals-model";
export type MonthlyTemplate = Template & {
  monthly: true;
  owner?: string;
  serviceOnly?: boolean;
};
export const serviceDimensions = [
  "Qualidade técnica",
  "Conformidade com o escopo",
  "Prazos acordados",
  "Comunicação sobre as entregas",
] as const;
export function serviceModel(): MonthlyTemplate {
  return {
    ...defaultModels()[0],
    id: "monthly-model-pj",
    name: "Qualidade das Entregas",
    contracts: ["PJ"],
    serviceOnly: true,
    criteria: serviceDimensions.map((name, i) => ({
      id: `monthly-pj-${i}`,
      name,
      dimension: name,
      question: name,
      weight: 1,
      target: 10,
      direction: "Maior é melhor",
      unit: "Nota",
    })),
  };
}
export function serviceCompatible(t: Template) {
  return (
    !!(t as MonthlyTemplate).serviceOnly &&
    t.kind === "Operacional" &&
    t.criteria.every((cr) => serviceDimensions.some((d) => d === cr.dimension))
  );
}
export type MonthlyEvaluation = Evaluation & {
  monthly?: true;
  sectorSnapshot?: string;
  strengths?: string;
  improvements?: string;
  feedback?: string;
  observations?: string;
  priorTemplates?: { at: string; template: Template; answers: Answer[] }[];
  internalNotes?: { at: string; by: string; text: string }[];
};
export type GoalResult = {
  id: string;
  person: string;
  goal: LeaderGoal & {
    measure?: "Quantitativo" | "Qualitativo" | "Percentual";
  };
  start: string;
  end: string;
  actual: number | null;
  evidence: string;
  note: string;
  at?: string;
  by?: string;
  matrix?: boolean;
  removed?: boolean;
  order?: number;
  attachments?: { name: string; type: string; size: number; data: string }[];
  expected?: number;
  validation?: { at: string; by: string };
  changes?: {
    at: string;
    by: string;
    actual: number | null;
    expected: number;
    evidence: string;
    note: string;
    validated?: boolean;
    attachments?: { name: string; type: string; size: number; data: string }[];
  }[];
};
export type MonthlyState = PerformanceState & {
  monthly?: { version: 1; deadline: number; models: MonthlyTemplate[] };
  goalResults?: GoalResult[];
  teamModels?: MonthlyTemplate[];
  monthlySeeded?: boolean;
  participants?: string[];
  leadershipParticipants?: string[];
  publicSectorNames?: string[];
  publicSectorMonths?: Record<string, { sector: string; score: number }[]>;
  importedMonthlyKeys?: string[];
  people: (Member & { archived?: boolean })[];
};
export const month = (offset = 0) => {
  const d = new Date(dateNow() + "T12:00:00Z");
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offset);
  return d.toISOString().slice(0, 7);
};
export const kindLabel = (e: Evaluation) =>
  (e.template as MonthlyTemplate).serviceOnly
    ? "Qualidade das Entregas"
    : e.template.kind === "Comportamental"
      ? "Comportamental"
      : e.template.kind === "Liderança"
        ? "Liderança (histórico)"
        : "Técnica";
export function monthlyScore(e: Evaluation): number | null {
  if (!(e as MonthlyEvaluation).monthly)
    return score(e) === null ? null : score(e)! / 10;
  const rows = e.template.criteria
    .map((c) => ({ c, a: e.answers.find((a) => a.criterion === c.id) }))
    .filter((x) => x.a?.value !== null && x.a?.value !== undefined);
  const weights = rows.reduce((n, x) => n + x.c.weight, 0);
  return weights
    ? rows.reduce((n, x) => n + x.a!.value! * x.c.weight, 0) / weights
    : null;
}
export function monthlyMayEdit(s: MonthlyState, c: Scope, p: Member) {
  return (
    s.org === c.org &&
    p.org === c.org &&
    p.user !== c.user &&
    (admin(c) || (c.leader && c.contract !== "PJ" && p.leader === c.user))
  );
}
export function monthlyProjection(s: MonthlyState, c: Scope): MonthlyState {
  assert(s.org === c.org, "Organização não autorizada.");
  s = {
    ...s,
    evaluations: s.evaluations.filter(
      (e) =>
        !s.people.some(
          (p) =>
            p.id === e.person &&
            p.contract === "PJ" &&
            e.template.kind !== "Operacional",
        ),
    ),
  };
  if (admin(c)) return s;
  const people = s.people.filter(
    (p) =>
      p.org === c.org &&
      (p.user === c.user ||
        (c.leader && c.contract !== "PJ" && p.leader === c.user)),
  );
  const own = people.find((p) => p.user === c.user);
  return {
    ...s,
    people,
    teamModels:
      c.leader && c.contract !== "PJ"
        ? s.teamModels?.filter((t) => t.owner === c.user)
        : [],
    participants: s.participants?.filter((id) =>
      people.some((p) => p.id === id),
    ),
    leadershipParticipants: s.leadershipParticipants?.filter((id) =>
      people.some((p) => p.id === id),
    ),
    areas: s.areas.filter((a) => people.some((p) => p.sector === a.id)),
    evaluations: s.evaluations
      .filter((e) => {
        const p = people.find((p) => p.id === e.person);
        return (
          p &&
          (p.user !== c.user || e.status === "Publicada") &&
          (p.contract !== "PJ" || e.template.kind === "Operacional")
        );
      })
      .map((e) => ({
        ...e,
        internalNotes: undefined,
        reviewComment: undefined,
        consolidation: undefined,
        events:
          e.person === own?.id
            ? e.events.filter((v) => v.text.startsWith("Publicação"))
            : e.events,
      })),
    templates:
      c.leader && c.contract !== "PJ"
        ? s.templates.filter((t) => t.kind !== "Liderança")
        : [],
    monthly: s.monthly
      ? {
          ...s.monthly,
          models: c.leader && c.contract !== "PJ" ? s.monthly.models : [],
        }
      : undefined,
    leaderGoals:
      c.contract === "PJ"
        ? []
        : initialLeaderGoals(s)
            .filter(
              (g) =>
                !!own &&
                (g.leaders.includes(own.id) ||
                  (g.kind === "Geral" &&
                    s.leadershipParticipants?.includes(own.id))),
            )
            .map((g) => ({
              ...g,
              leaders: own ? [own.id] : [],
            })),
    goalResults:
      c.contract === "PJ"
        ? []
        : s.goalResults
            ?.filter((r) => r.person === own?.id)
            .map((r) => ({
              ...r,
              goal: {
                ...r.goal,
                leaders: r.goal.leaders.filter((id) => id === own?.id),
              },
            })),
    leaderPhotos:
      own && s.leaderPhotos?.[own.id]
        ? { [own.id]: s.leaderPhotos[own.id] }
        : {},
    responsibilities: s.responsibilities.filter((r) => r.person === own?.id),
    occurrences: s.occurrences.filter((r) => r.person === own?.id),
    diary: [],
    awards: [],
    categories: [],
    campaigns: [],
    regulations: [],
  };
}
function defaultModels(): MonthlyTemplate[] {
  return ["Operacional", "Comportamental"].map((kind, i) => ({
    id: "monthly-model-" + i,
    name: i ? "Avaliação comportamental" : "Avaliação técnica",
    monthly: true,
    kind: kind as Template["kind"],
    sector: "",
    functionId: "",
    contracts: ["CLT", "Estágio"],
    leaderPerson: "",
    version: 1,
    min: 0,
    max: 10,
    periodicity: "Mensal",
    updatedAt: new Date().toISOString(),
    criteria: (i
      ? [
          "Postura de dono",
          "Sede de crescimento",
          "Melhoria contínua",
          "Lealdade",
          "Atitude",
          "Comprometimento",
        ]
      : [
          "Qualidade das entregas",
          "Cumprimento de prazos",
          "Comunicação",
          "Assertividade",
        ]
    ).map((name, j) => ({
      id: `monthly-${i}-${j}`,
      name,
      dimension: name,
      question: name,
      weight: 1,
      target: 10,
      direction: "Maior é melhor",
      unit: "Nota",
    })),
  }));
}
function cycleFor(m: string, deadline: number) {
  const d = new Date(m + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 1);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const due =
    d.toISOString().slice(0, 7) +
    "-" +
    String(Math.min(deadline, last)).padStart(2, "0");
  d.setUTCDate(0);
  return {
    id: "monthly:" + m,
    name: m,
    start: m + "-01",
    end: d.toISOString().slice(0, 10),
    state: "Aberto" as const,
    due,
  };
}
export function prepareMonthly(
  old: MonthlyState,
  registry: Registry,
  c: Scope,
  synthetic = false,
): MonthlyState {
  assert(old.org === c.org, "Organização não autorizada.");
  const own =
    registry.people.find(
      (p) =>
        current(p)?.type ===
          ({ CLT: "clt", Estágio: "intern", PJ: "pj" } as const)[c.contract] &&
        (admin(c) ||
          !c.leader ||
          registry.people.some((x) => current(x)?.leaderId === p.id)),
    ) ??
    registry.people.find(
      (p) =>
        current(p)?.type ===
        ({ CLT: "clt", Estágio: "intern", PJ: "pj" } as const)[c.contract],
    );
  const canonical = registry.people
    .filter((p) => p.organizationId === c.org)
    .flatMap((p) => {
      const e = current(p);
      if (!e) return [];
      return [
        {
          id: p.id,
          user: synthetic
            ? `demo-account:${p.id}`
            : p.id === own?.id
              ? c.user
              : `demo-account:${p.id}`,
          org: c.org,
          name: p.name,
          photo: p.photo,
          sector: e.department,
          functionId: e.position,
          contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
            e.type
          ],
          leader: synthetic
            ? e.leaderId
              ? `demo-account:${e.leaderId}`
              : ""
            : e.leaderId === own?.id
              ? c.user
              : e.leaderId
                ? `demo-account:${e.leaderId}`
                : "",
          isLeader: registry.people.some((x) => current(x)?.leaderId === p.id),
        },
      ];
    });
  let s: MonthlyState = {
    ...old,
    monthly: old.monthly ?? {
      version: 1,
      deadline: 10,
      models: defaultModels(),
    },
    people: [
      ...canonical,
      ...old.people
        .filter((p) => !canonical.some((x) => x.id === p.id))
        .map((p) => ({ ...p, archived: true })),
    ],
    areas: [
      ...registry.settings.sectors
        .filter((x) => x.active)
        .map((x) => ({
          id: x.name,
          name: x.name,
          functions: registry.settings.positions
            .filter((p) => p.active)
            .map((p) => ({ id: p.name, name: p.name })),
        })),
      ...old.areas.filter(
        (a) => !registry.settings.sectors.some((x) => x.name === a.id),
      ),
    ],
  };
  const models = s.monthly!.models;
  s.monthly = {
    ...s.monthly!,
    models: [
      ...models.map((t) =>
        t.serviceOnly
          ? t
          : { ...t, contracts: t.contracts.filter((x) => x !== "PJ") },
      ),
      ...(models.some((t) => t.serviceOnly && t.contracts.includes("PJ"))
        ? []
        : [serviceModel()]),
    ],
  };
  s.evaluations = s.evaluations.map((e) => {
    const p = canonical.find((p) => p.id === e.person);
    if (
      p?.contract !== "PJ" ||
      e.status === "Publicada" ||
      !(e as MonthlyEvaluation).monthly ||
      serviceCompatible(e.template)
    )
      return e;
    if (e.template.kind !== "Operacional") return e;
    const t = s.monthly!.models.find((t) => t.serviceOnly)!;
    return {
      ...e,
      template: structuredClone(t),
      answers: t.criteria.map((cr) => ({
        criterion: cr.id,
        value: null,
        justification: "",
        evidence: "",
      })),
      priorTemplates: [
        ...((e as MonthlyEvaluation).priorTemplates ?? []),
        {
          at: new Date().toISOString(),
          template: structuredClone(e.template),
          answers: structuredClone(e.answers),
        },
      ],
    };
  });
  s.participants ??= [
    ...new Set(
      old.evaluations
        .filter((e) => (e as MonthlyEvaluation).monthly)
        .map((e) => e.person)
        .filter((id) => canonical.some((p) => p.id === id)),
    ),
  ];
  if (!old.participants && !s.participants.length)
    s.participants = canonical.slice(0, 6).map((p) => p.id);
  s.leadershipParticipants ??= canonical
    .filter((p) => p.isLeader && p.contract !== "PJ")
    .map((p) => p.id);
  s.publicSectorNames = registry.settings.sectors
    .filter((x) => x.active)
    .map((x) => x.name);
  const evaluations = [...s.evaluations],
    cycles = [...s.cycles];
  for (const m of s.monthlySeeded
    ? [month()]
    : [month(-3), month(-2), month(-1), month()]) {
    const proposed = cycleFor(m, s.monthly!.deadline);
    const cy = cycles.find((x) => x.id === proposed.id) ?? proposed;
    if (!cycles.some((x) => x.id === cy.id)) cycles.push(cy);
    const models = s.monthly!.models.map(
      (t) =>
        evaluations.find(
          (e) =>
            (e as MonthlyEvaluation).monthly &&
            e.cycle.id === cy.id &&
            e.template.id === t.id,
        )?.template ?? t,
    );
    for (const p of canonical.filter((p) => s.participants!.includes(p.id))) {
      const record = registry.people.find((x) => x.id === p.id)!,
        contract = current(record)!;
      if (contract.start > cy.end) continue;
      for (const t of models.filter(
        (t) =>
          t.contracts.includes(p.contract) &&
          (p.contract !== "PJ" || serviceCompatible(t)),
      )) {
        if (
          evaluations.some(
            (e) =>
              e.person === p.id &&
              e.cycle.id === cy.id &&
              e.template.kind === t.kind,
          )
        )
          continue;
        const past = m < month(),
          id = `monthly:${p.id}:${m}:${t.kind}`;
        evaluations.push({
          id,
          monthly: true,
          sectorSnapshot: p.sector,
          person: p.id,
          cycle: structuredClone(cy),
          template: structuredClone(t),
          answers: t.criteria.map((cr, j) => ({
            criterion: cr.id,
            value: past
              ? Number(
                  (
                    6.5 +
                    (j % 3) * 0.6 +
                    (Number(m.slice(-2)) % 3) * 0.3
                  ).toFixed(1),
                )
              : null,
            justification: "",
            evidence: "",
          })),
          status: past ? "Publicada" : "Rascunho",
          author: p.leader || "RH demonstrativo",
          releasedAt: past ? cy.end + "T18:00:00-03:00" : undefined,
          feedback: past
            ? "Feedback demonstrativo: manter a qualidade e aprimorar a comunicação das entregas."
            : "",
          events: past
            ? [
                {
                  id: uid(),
                  at: cy.end + "T18:00:00-03:00",
                  by: "Liderança demonstrativa",
                  text: "Publicação de exemplo fictício.",
                },
              ]
            : [],
        } as MonthlyEvaluation);
      }
    }
  }
  s = {
    ...s,
    evaluations,
    cycles,
    monthlySeeded: true,
    leaderGoals:
      old.leaderGoals ?? initialLeaderGoals({ ...s, people: canonical }),
  };
  return releaseSectorRanking(materializeGoals(s), registry);
}
export function saveMonthlyModel(
  s: MonthlyState,
  c: Scope,
  t: MonthlyTemplate,
) {
  assert(
    s.org === c.org && admin(c),
    "Configuração exclusiva de RH e Diretoria.",
  );
  assert(
    t.name.trim() && t.criteria.length,
    "Informe o modelo e seus critérios.",
  );
  assert(
    new Set(t.criteria.map((x) => x.id)).size === t.criteria.length,
    "Critérios duplicados.",
  );
  assert(
    Number.isFinite(t.criteria.reduce((sum, c) => sum + c.weight, 0)),
    "A soma dos pesos deve ser finita.",
  );
  for (const cr of t.criteria)
    assert(
      cr.name.trim() && Number.isFinite(cr.weight) && cr.weight > 0,
      "Informe nome e peso positivo para cada critério.",
    );
  assert(
    t.kind === "Operacional" || t.kind === "Comportamental",
    "Tipo inválido.",
  );
  assert(
    !t.serviceOnly || serviceCompatible(t),
    "Use dimensões relacionadas aos serviços contratados.",
  );
  const models = s.monthly!.models,
    old = models.find((x) => x.id === t.id);
  return {
    ...s,
    monthly: {
      ...s.monthly!,
      models: models.map((x) =>
        x.id === t.id
          ? {
              ...structuredClone(t),
              min: 0,
              max: 10,
              periodicity: "Mensal",
              version: (old?.version ?? 0) + 1,
              contracts: t.serviceOnly ? ["PJ"] : ["CLT", "Estágio"],
              updatedAt: new Date().toISOString(),
            }
          : x,
      ),
    },
  } as MonthlyState;
}
export function createMonthlyEvaluation(
  s: MonthlyState,
  c: Scope,
  person: string,
  reference: string,
  kind: string,
): MonthlyState {
  const p = s.people.find((p) => p.id === person);
  assert(p && monthlyMayEdit(s, c, p), "Avaliação fora do seu escopo.");
  assert(
    /^\d{4}-(0[1-9]|1[0-2])$/.test(reference),
    "Informe mês e ano de referência.",
  );
  assert(
    !s.evaluations.some(
      (e) =>
        e.person === person &&
        e.template.kind === kind &&
        e.cycle.start.startsWith(reference),
    ),
    "Já existe uma avaliação deste tipo para este profissional e competência.",
  );
  const template = s.monthly?.models.find(
    (t) => t.kind === kind && t.contracts.includes(p.contract),
  );
  assert(
    template && (p.contract !== "PJ" || serviceCompatible(template)),
    "Modelo não aplicável ao vínculo.",
  );
  const cycle = cycleFor(reference, s.monthly?.deadline ?? 10);
  const evaluation: MonthlyEvaluation = {
    id: `monthly:${person}:${reference}:${kind}`,
    monthly: true,
    person,
    sectorSnapshot: p.sector,
    cycle,
    template: structuredClone(template),
    answers: template.criteria.map((cr) => ({
      criterion: cr.id,
      value: null,
      justification: "",
      evidence: "",
    })),
    status: "Rascunho",
    author: c.user,
    events: [
      {
        id: uid(),
        at: new Date().toISOString(),
        by: c.name,
        text: "Avaliação criada para a competência selecionada.",
      },
    ],
  };
  return { ...s, evaluations: [...s.evaluations, evaluation] };
}
export function saveMonthlyEvaluation(
  s: MonthlyState,
  c: Scope,
  id: string,
  answers: Answer[],
  text: {
    observations: string;
    strengths: string;
    improvements: string;
    feedback: string;
  },
  publish: boolean,
  reference?: string,
): MonthlyState {
  const e = s.evaluations.find((e) => e.id === id) as
      MonthlyEvaluation | undefined,
    p = s.people.find((p) => p.id === e?.person);
  assert(
    e?.monthly && p && monthlyMayEdit(s, c, p) && e.status !== "Publicada",
    "Avaliação não editável neste perfil.",
  );
  assert(
    p.contract !== "PJ" || serviceCompatible(e.template),
    "PJ utiliza exclusivamente critérios dos serviços contratados.",
  );
  const competence = reference ?? e.cycle.start.slice(0, 7);
  assert(
    /^\d{4}-(0[1-9]|1[0-2])$/.test(competence),
    "Informe mês e ano de referência.",
  );
  assert(
    !s.evaluations.some(
      (x) =>
        x.id !== id &&
        x.person === e.person &&
        x.template.kind === e.template.kind &&
        x.cycle.start.startsWith(competence),
    ),
    "Já existe uma avaliação deste tipo para este profissional e competência. Abra o registro existente no histórico.",
  );
  assert(
    answers.length === e.template.criteria.length &&
      new Set(answers.map((a) => a.criterion)).size === answers.length,
    "Responda aos critérios originais.",
  );
  for (const cr of e.template.criteria) {
    const a = answers.find((a) => a.criterion === cr.id);
    assert(
      a &&
        (a.value === null ||
          (Number.isFinite(a.value) && a.value >= 0 && a.value <= 10)),
      "Use notas de 0 a 10.",
    );
    if (publish)
      assert(
        a.value !== null,
        "Preencha todas as notas antes de disponibilizar.",
      );
  }
  const next = {
    ...e,
    ...text,
    cycle: { ...e.cycle, ...cycleFor(competence, s.monthly?.deadline ?? 10) },
    id:
      competence === e.cycle.start.slice(0, 7)
        ? e.id
        : `monthly:${e.person}:${competence}:${e.template.kind}`,
    answers: structuredClone(answers),
    author: c.user,
    status: publish ? "Publicada" : "Rascunho",
    releasedAt: publish ? new Date().toISOString() : undefined,
    events: [
      ...e.events,
      {
        id: uid(),
        at: new Date().toISOString(),
        by: c.name,
        text: publish
          ? "Publicação disponibilizada ao profissional pelo responsável."
          : "Rascunho atualizado.",
      },
    ],
  } as MonthlyEvaluation;
  return {
    ...s,
    evaluations: s.evaluations.map((x) => (x.id === id ? next : x)),
  };
}
export function addInternalNote(
  s: MonthlyState,
  c: Scope,
  id: string,
  text: string,
) {
  assert(
    s.org === c.org && admin(c),
    "Observações internas restritas ao RH e Diretoria.",
  );
  assert(text.trim(), "Informe a observação.");
  return {
    ...s,
    evaluations: s.evaluations.map((e) =>
      e.id === id
        ? {
            ...e,
            internalNotes: [
              ...((e as MonthlyEvaluation).internalNotes ?? []),
              { by: c.name, at: new Date().toISOString(), text: text.trim() },
            ],
          }
        : e,
    ),
  };
}
export function materializeGoals(s: MonthlyState): MonthlyState {
  return s;
}
export function saveGoalResult(
  s: MonthlyState,
  c: Scope,
  id: string,
  actual: number | null,
  evidence: string,
  note: string,
  expected?: number,
  validate = false,
  attachments?: GoalResult["attachments"],
) {
  const r = s.goalResults?.find((r) => r.id === id),
    p = s.people.find((p) => p.id === r?.person);
  assert(
    r &&
      p &&
      s.org === c.org &&
      (admin(c) || (c.leader && c.contract !== "PJ" && p.user === c.user)),
    "Resultado fora do seu escopo.",
  );
  assert(
    !validate || (admin(c) && actual !== null),
    "Somente RH e Diretoria validam resultados.",
  );
  assert(
    expected === undefined ||
      (admin(c) && Number.isFinite(expected) && expected >= 0),
    "Distribuição de metas restrita ao RH e Diretoria.",
  );
  assert(
    (actual === null && admin(c) && expected !== undefined) ||
      (actual !== null &&
        Number.isFinite(actual) &&
        actual >= 0 &&
        (r.goal.measure !== "Qualitativo" || actual <= 10) &&
        (r.goal.measure !== "Percentual" || actual <= 100)),
    "Informe um resultado válido.",
  );
  const files = attachments ?? r.attachments ?? [];
  assert(
    files.length <= 3 &&
      files.every(
        (f) =>
          f.name.trim() &&
          f.size > 0 &&
          f.size <= 5 * 1024 * 1024 &&
          /^(application\/(pdf|msword|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet)|vnd\.ms-excel)|image\/(png|jpeg|webp)|text\/plain)$/.test(
            f.type,
          ) &&
          f.data.startsWith(`data:${f.type};base64,`) &&
          f.data.length <= 7 * 1024 * 1024,
      ),
    "Use arquivos PDF, Word, Excel, texto ou imagens de até 5 MB.",
  );
  assert(
    actual === null ||
      !r.goal.evidence ||
      evidence.trim() ||
      (attachments ?? r.attachments ?? []).length > 0,
    "Inclua a evidência exigida por esta meta.",
  );
  return {
    ...s,
    goalResults: s.goalResults?.map((x) =>
      x.id === id
        ? {
            ...x,
            attachments: attachments ?? x.attachments,
            changes: [
              ...(x.changes ?? []),
              {
                at: new Date().toISOString(),
                by: c.name,
                actual: x.actual,
                attachments: x.attachments,
                expected: x.expected ?? x.goal.quantity,
                evidence: x.evidence,
                note: x.note,
                validated: !!x.validation,
              },
            ],
            expected: expected ?? x.expected,
            validation: validate
              ? { at: new Date().toISOString(), by: c.name }
              : undefined,
            actual,
            evidence,
            note,
            by: c.name,
            at: new Date().toISOString(),
          }
        : x,
    ),
  };
}
export function goalScore(records: GoalResult[]) {
  const groups = new Map<string, GoalResult[]>();
  records = records.filter((r) => !r.removed);
  const matrix = records.filter((r) => r.matrix);
  const selected = records.filter(
    (r) =>
      r.matrix ||
      !matrix.some(
        (x) =>
          x.goal.id === r.goal.id &&
          x.person === r.person &&
          x.start.slice(0, 7) === r.start.slice(0, 7),
      ),
  );
  for (const r of selected.filter(
    (r) =>
      (r.expected ?? r.goal.quantity) > 0 &&
      (r.matrix
        ? r.end < dateNow() ||
          (r.start <= dateNow() &&
            r.actual !== null &&
            r.actual >= (r.expected ?? r.goal.quantity))
        : r.actual !== null),
  ))
    groups.set(r.goal.id, [...(groups.get(r.goal.id) ?? []), r]);
  const scores = [...groups.values()].map((rows) => ({
    weight: rows.reduce((n, r) => n + r.goal.weight, 0) / rows.length,
    value: Math.min(
      100,
      (rows.reduce((n, r) => n + (r.actual ?? 0), 0) /
        rows.reduce((n, r) => n + (r.expected ?? r.goal.quantity), 0)) *
        100,
    ),
  }));
  const weight = scores.reduce((n, x) => n + x.weight, 0);
  return weight
    ? scores.reduce((n, x) => n + x.value * x.weight, 0) / weight
    : null;
}

/** Public DTOs never contain identities, counts, hidden scores or draft results. */
export function releaseSectorRanking(
  s: MonthlyState,
  registry: Registry,
): MonthlyState {
  const released = structuredClone(s.publicSectorMonths ?? {});
  const months = [
    ...new Set(
      s.evaluations
        .filter(
          (e) =>
            (e as MonthlyEvaluation).monthly &&
            e.template.kind === "Operacional" &&
            e.cycle.start.slice(0, 7) < month(),
        )
        .map((e) => e.cycle.start.slice(0, 7)),
    ),
  ];
  for (const m of months) {
    const rows = [...(released[m] ?? [])];
    const end = cycleFor(m, 1).end;
    for (const sector of s.publicSectorNames ?? []) {
      if (rows.some((r) => r.sector === sector)) continue;
      const expected = registry.people.filter(
        (p) =>
          p.organizationId === s.org &&
          p.engagements.some(
            (c) =>
              c.department === sector &&
              c.start <= end &&
              (!c.end || c.end >= m + "-01"),
          ),
      );
      if (new Set(expected.map((p) => p.id)).size < 5) continue;
      const values = expected.map((p) =>
        s.evaluations.find(
          (e) =>
            e.person === p.id &&
            (e as MonthlyEvaluation).monthly &&
            e.cycle.start.startsWith(m) &&
            e.template.kind === "Operacional" &&
            e.status === "Publicada" &&
            ((e as MonthlyEvaluation).sectorSnapshot ??
              s.people.find((x) => x.id === p.id)?.sector) === sector,
        ),
      );
      if (values.some((e) => !e || monthlyScore(e) === null)) continue;
      const mean =
        values.reduce((n, e) => n + monthlyScore(e!)!, 0) / values.length;
      const rounded = Math.round(mean * 2) / 2;
      if (rounded <= 0.5 || rounded >= 9.5) continue;
      rows.push({ sector, score: rounded });
    }
    released[m] = rows;
  }
  return { ...s, publicSectorMonths: released };
}
export function publicRanking(s: MonthlyState, m: string) {
  const released = m < month() ? (s.publicSectorMonths?.[m] ?? []) : [];
  const names = [
    ...new Set([
      ...(s.publicSectorNames ?? []),
      ...released.map((r) => r.sector),
    ]),
  ];
  return names
    .map((sector) => ({
      sector,
      score: released.find((r) => r.sector === sector)?.score ?? null,
      status: m >= month() ? "Em apuração" : "Resultado protegido",
    }))
    .sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) || a.sector.localeCompare(b.sector),
    );
}
export function linkParticipant(
  s: MonthlyState,
  c: Scope,
  id: string,
  leadership = false,
): MonthlyState {
  assert(s.org === c.org && admin(c), "Gestão restrita ao RH e Diretoria.");
  const p = s.people.find((p) => p.id === id && p.org === c.org && !p.archived);
  assert(p, "Selecione um cadastro ativo da Base Central.");
  if (leadership)
    assert(
      p.isLeader && p.contract !== "PJ",
      "Selecione uma liderança elegível cadastrada na Base Central.",
    );
  const field = leadership ? "leadershipParticipants" : "participants";
  assert(!s[field]?.includes(id), "Este profissional já está no mural.");
  return { ...s, [field]: [...(s[field] ?? []), id] };
}
