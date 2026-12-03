import type { Registry, Contract, PersonRecord } from "../people/registry";
import { current, today } from "../people/registry";
import type { Scope } from "./model";
import { assert, admin } from "./model";
import { employeePosition } from "./catalog";
export type Level = {
  id: string;
  sectorId: string | null;
  path: "technical" | "leadership";
  name: string;
  order: number;
  intern: boolean;
  description: string;
  responsibilities: string;
  competencies: string;
  autonomy: string;
  complexity: string;
  development: string;
  benefits?: string;
  published: boolean;
  archived?: boolean;
};
export type SalaryRange = {
  id: string;
  sectorId: string;
  positionId: string;
  levelId: string;
  hours?: 4 | 6;
  min: number;
  reference: number;
  max: number;
};
export const evolutionTypes = [
  "Mudança de nível",
  "Promoção",
  "Reajuste salarial",
  "Alteração de bolsa-auxílio",
  "Efetivação",
] as const;
export type Evolution = {
  id: string;
  personId: string;
  personName: string;
  currentAmount: number;
  demo?: boolean;
  kind: (typeof evolutionTypes)[number];
  before: Contract;
  after: {
    sectorId: string;
    sectorName: string;
    positionId: string;
    positionName: string;
    levelId: string;
    levelName: string;
    path: Level["path"];
    intern: boolean;
    hours?: 4 | 6;
    amount: number;
  };
  planned: string;
  reason: string;
  status: "Em análise" | "Aprovado" | "Reprovado" | "Efetivado";
  by: string;
  approvedBy?: string;
  events: { at: string; author: string; text: string }[];
};
export type Plan = {
  version: 3;
  initialized: string[];
  levels: Level[];
  ranges: SalaryRange[];
  evolutions: Evolution[];
};
export const planKey = (scope: Scope) =>
  `career-paths-v3:${admin(scope) ? "admin" : "public"}:${scope.key}`;
export function emptyPlan(): Plan {
  return {
    version: 3,
    initialized: [],
    levels: [],
    ranges: [],
    evolutions: [],
  };
}
function demoLevel(
  id: string,
  sectorId: string | null,
  name: string,
  order: number,
  intern = false,
): Level {
  const leadership = sectorId === null;
  return {
    id,
    sectorId,
    path: leadership ? "leadership" : "technical",
    name,
    order,
    intern,
    published: true,
    description: intern
      ? "Início do desenvolvimento profissional com supervisão. Ingresso direto em 4h ou 6h."
      : leadership
        ? "Liderar pessoas, organizar o trabalho e desenvolver o setor."
        : "Aprofundar o conhecimento e ampliar o impacto das entregas.",
    responsibilities: intern
      ? "Participar de atividades acompanhadas e organizar os aprendizados."
      : leadership
        ? "Planejar prioridades, acompanhar entregas e apoiar o desenvolvimento da equipe."
        : "Contribuir com entregas técnicas, revisões e decisões compatíveis com sua atuação.",
    competencies: leadership
      ? "Comunicação, planejamento, escuta e desenvolvimento de pessoas."
      : "Conhecimento técnico, colaboração, análise e qualidade das entregas.",
    autonomy: intern
      ? "Atuação acompanhada pelo supervisor."
      : leadership
        ? "Tomar decisões de gestão e alinhar prioridades com a organização."
        : order < 4
          ? "Ampliar a autonomia com orientação e revisão."
          : order < 7
            ? "Atuar com autonomia e apoiar a resolução de problemas."
            : "Ser referência técnica, apoiar decisões e compartilhar conhecimento.",
    complexity: intern
      ? "Atividades de aprendizagem com escopo acompanhado."
      : leadership
        ? "Demandas operacionais e de gestão do setor."
        : order < 4
          ? "Demandas com escopo definido."
          : order < 7
            ? "Projetos com maior variedade e necessidade de análise."
            : "Desafios complexos, integração de soluções e decisões técnicas.",
    development:
      "Combinar objetivos de desenvolvimento e acompanhar a evolução com feedbacks. Conteúdo demonstrativo, editável pelo RH.",
  };
}
/** Source settings provide all sector identities. Initialization runs once per source sector. */
export function initializePlan(plan: Plan, registry: Registry): Plan {
  const next = {
    ...plan,
    levels: [...plan.levels],
    initialized: [...plan.initialized],
  };
  for (const sector of registry.settings.sectors.filter((s) => s.active)) {
    if (next.initialized.includes(sector.id)) continue;
    const names = [
      "Estágio",
      ...["Júnior", "Pleno", "Sênior"].flatMap((n) =>
        ["I", "II", "III"].map((v) => `${n} ${v}`),
      ),
    ];
    next.levels.push(
      ...names.map((name, i) =>
        demoLevel(`path:${sector.id}:${i}`, sector.id, name, i, i === 0),
      ),
    );
    next.initialized.push(sector.id);
  }
  if (!next.initialized.includes("leadership")) {
    next.levels.push(
      ...["I", "II", "III", "IV", "V"].map((n, i) =>
        demoLevel(`leadership:${i}`, null, `Líder ${n}`, i),
      ),
    );
    next.initialized.push("leadership");
  }
  return next;
}
export function publicPlan(plan: Plan): Plan {
  return {
    ...plan,
    levels: plan.levels.filter((l) => l.published && !l.archived),
    ranges: [],
    evolutions: [],
  };
}
export function eligiblePeople(registry: Registry, org: string) {
  return registry.people.filter(
    (p) => p.organizationId === org && current(p) && current(p)!.type !== "pj",
  );
}
export function activeLevel(plan: Plan, id: string) {
  return plan.levels.find((l) => l.id === id && !l.archived);
}
export function saveLevel(
  plan: Plan,
  registry: Registry,
  scope: Scope,
  value: Level,
): Plan {
  assert(admin(scope), "Somente RH e Diretoria gerenciam as trilhas.");
  assert(
    value.name.trim() &&
      value.description.trim() &&
      value.responsibilities.trim() &&
      value.competencies.trim() &&
      value.autonomy.trim() &&
      value.complexity.trim() &&
      value.development.trim(),
    "Preencha todos os conteúdos do nível.",
  );
  assert(
    value.path === "leadership"
      ? value.sectorId === null
      : registry.settings.sectors.some(
          (s) => s.id === value.sectorId && s.active,
        ),
    "Selecione uma trilha disponível.",
  );
  assert(
    Number.isInteger(value.order) && value.order >= 0 && value.order <= 10000,
    "Informe uma ordem válida para o nível.",
  );
  const old = plan.levels.find((l) => l.id === value.id);
  assert(
    !old || (old.path === value.path && old.sectorId === value.sectorId),
    "A trilha de um nível existente deve ser preservada.",
  );
  assert(
    !value.intern || value.path === "technical",
    "O estágio pertence à carreira técnica.",
  );
  assert(
    !plan.levels.some(
      (l) =>
        !l.archived &&
        l.id !== value.id &&
        l.path === value.path &&
        l.sectorId === value.sectorId &&
        l.name.toLocaleLowerCase("pt-BR") ===
          value.name.trim().toLocaleLowerCase("pt-BR"),
    ),
    "Já existe um nível com este nome na trilha.",
  );
  return {
    ...plan,
    levels: old
      ? plan.levels.map((l) =>
          l.id === value.id ? { ...value, name: value.name.trim() } : l,
        )
      : [...plan.levels, { ...value, name: value.name.trim() }],
  };
}
export function saveRange(
  plan: Plan,
  registry: Registry,
  scope: Scope,
  value: SalaryRange,
): Plan {
  assert(admin(scope), "Dados salariais são exclusivos de RH e Diretoria.");
  const level = activeLevel(plan, value.levelId);
  assert(
    level && (level.path === "leadership" || level.sectorId === value.sectorId),
    "Selecione um nível da trilha escolhida.",
  );
  assert(
    registry.settings.sectors.some((s) => s.active && s.id === value.sectorId),
    "Selecione um setor ativo.",
  );
  assert(
    level.intern
      ? value.positionId === "" && [4, 6].includes(value.hours ?? 0)
      : registry.settings.positions.some(
          (p) => employeePosition(p) && p.id === value.positionId,
        ),
    "Selecione o cargo ou a jornada de estágio.",
  );
  assert(
    [value.min, value.reference, value.max].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) &&
      value.min <= value.reference &&
      value.reference <= value.max,
    "Confira mínimo, referência e máximo.",
  );
  assert(
    !plan.ranges.some(
      (r) =>
        r.id !== value.id &&
        r.levelId === value.levelId &&
        r.positionId === value.positionId &&
        r.sectorId === value.sectorId &&
        r.hours === value.hours,
    ),
    "Esta faixa já está cadastrada. Edite o registro existente.",
  );
  return {
    ...plan,
    ranges: plan.ranges.some((r) => r.id === value.id)
      ? plan.ranges.map((r) => (r.id === value.id ? value : r))
      : [...plan.ranges, value],
  };
}
function activePerson(registry: Registry, org: string, id: string) {
  const p = eligiblePeople(registry, org).find((p) => p.id === id);
  assert(p, "Colaborador ativo não encontrado nesta organização.");
  return { person: p, contract: current(p)! };
}
const dateValid = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !isNaN(Date.parse(s + "T12:00:00Z")) &&
  new Date(s + "T12:00:00Z").toISOString().slice(0, 10) === s;
export function registerEvolution(
  plan: Plan,
  registry: Registry,
  scope: Scope,
  input: Pick<
    Evolution,
    "id" | "personId" | "kind" | "after" | "planned" | "reason"
  > & { currentAmount?: number },
): Plan {
  assert(scope.director, "Somente a Diretoria conduz as evoluções.");
  assert(evolutionTypes.includes(input.kind), "Selecione o tipo de evolução.");
  const { person, contract } = activePerson(
    registry,
    scope.org,
    input.personId,
  );
  const level = activeLevel(plan, input.after.levelId);
  assert(level?.published, "Selecione um nível publicado.");
  assert(
    input.reason.trim() && dateValid(input.planned),
    "Informe justificativa e data válida.",
  );
  assert(
    contract.type === "intern"
      ? ["Alteração de bolsa-auxílio", "Efetivação"].includes(input.kind)
      : !["Alteração de bolsa-auxílio", "Efetivação"].includes(input.kind),
    "Tipo de evolução incompatível com o vínculo.",
  );
  assert(
    input.kind === "Alteração de bolsa-auxílio" ? level.intern : !level.intern,
    "Confira o nível de destino e o tipo de evolução.",
  );
  assert(
    registry.settings.sectors.some(
      (s) => s.id === input.after.sectorId && s.active,
    ),
    "Selecione um setor ativo.",
  );
  assert(
    level.path === "leadership" || level.sectorId === input.after.sectorId,
    "O nível deve pertencer ao setor de destino.",
  );
  const position = registry.settings.positions.find(
    (p) => p.id === input.after.positionId && employeePosition(p),
  );
  assert(
    level.intern ? [4, 6].includes(input.after.hours ?? 0) : position,
    "Selecione cargo ou jornada de destino.",
  );
  assert(
    Number.isSafeInteger(input.after.amount) && input.after.amount >= 0,
    "Informe uma remuneração válida.",
  );
  if (input.kind === "Reajuste salarial")
    assert(
      input.after.positionId ===
        registry.settings.positions.find((p) => p.name === contract.position)
          ?.id &&
        input.after.sectorId ===
          registry.settings.sectors.find((s) => s.name === contract.department)
            ?.id &&
        input.after.levelId ===
          (contract.terms.careerLevelId || input.after.levelId),
      "Para reajuste, preserve a posição atual.",
    );
  if (input.kind === "Mudança de nível")
    assert(
      input.after.levelId !== contract.terms.careerLevelId,
      "Selecione um nível diferente do atual.",
    );
  const previous = plan.evolutions.find((e) => e.id === input.id);
  assert(
    !previous ||
      (previous.by === scope.user && previous.status === "Em análise"),
    "Somente a análise em aberto do próprio RH pode ser editada.",
  );
  assert(
    !plan.evolutions.some(
      (e) =>
        e.id !== input.id &&
        e.personId === person.id &&
        ["Em análise", "Aprovado"].includes(e.status),
    ),
    "Este colaborador já possui uma evolução em aberto.",
  );
  const sector = registry.settings.sectors.find(
    (s) => s.id === input.after.sectorId,
  )!;
  const after = {
    ...input.after,
    sectorName: sector.name,
    positionName: level.intern ? "Estágio" : position!.name,
    levelName: level.name,
    path: level.path,
    intern: level.intern,
  };
  const fromRegistry = contract.terms.amount?.trim()
    ? Math.round(Number(contract.terms.amount) * 100)
    : undefined;
  const currentAmount = fromRegistry ?? input.currentAmount;
  assert(
    Number.isSafeInteger(currentAmount) && currentAmount! >= 0,
    "Informe a remuneração atual.",
  );
  return {
    ...plan,
    evolutions: [
      {
        ...input,
        currentAmount: currentAmount!,
        before: structuredClone(contract),
        after,
        personName: person.name,
        reason: input.reason.trim(),
        status: "Em análise",
        by: scope.user,
        events: [
          ...(previous?.events ?? []),
          {
            at: new Date().toISOString(),
            author: scope.name,
            text: previous
              ? "Análise revisada pelo RH."
              : "Análise registrada pelo RH.",
          },
        ],
      },
      ...plan.evolutions.filter((e) => e.id !== input.id),
    ],
  };
}
export function decideEvolution(
  plan: Plan,
  registry: Registry,
  scope: Scope,
  id: string,
  approve: boolean,
): Plan {
  assert(scope.director, "A Diretoria aprova ou reprova as análises.");
  const e = plan.evolutions.find((e) => e.id === id);
  assert(
    e?.status === "Em análise",
    "Esta análise não está aguardando decisão.",
  );
  assert(
    e.by !== scope.user,
    "Não é permitido aprovar ou reprovar a própria análise.",
  );
  activePerson(registry, scope.org, e.personId);
  return {
    ...plan,
    evolutions: plan.evolutions.map((x) =>
      x.id === id
        ? {
            ...x,
            status: approve ? "Aprovado" : "Reprovado",
            approvedBy: approve ? scope.user : undefined,
            events: [
              ...x.events,
              {
                at: new Date().toISOString(),
                author: scope.name,
                text: approve
                  ? "Aprovado pela Diretoria."
                  : "Reprovado pela Diretoria.",
              },
            ],
          }
        : x,
    ),
  };
}
/** Pure, explicit application. The repository commits both outputs in one local transaction. */
export function implementEvolution(
  plan: Plan,
  registry: Registry,
  scope: Scope,
  id: string,
): { plan: Plan; registry: Registry } {
  assert(scope.director, "Somente a Diretoria efetiva a demonstração.");
  const e = plan.evolutions.find((e) => e.id === id);
  assert(
    e?.status === "Aprovado" && e.approvedBy && e.approvedBy !== e.by,
    "É necessária aprovação independente da Diretoria.",
  );
  assert(e.planned <= today(), "A data prevista ainda não chegou.");
  const { person, contract } = activePerson(registry, scope.org, e.personId);
  assert(
    JSON.stringify(contract) === JSON.stringify(e.before),
    "O cadastro mudou após a análise. Revise a proposta antes de efetivar.",
  );
  const level = activeLevel(plan, e.after.levelId);
  assert(level?.published, "O nível de destino está indisponível.");
  const sector = registry.settings.sectors.find(
    (s) => s.id === e.after.sectorId && s.active,
  );
  const position = registry.settings.positions.find(
    (p) => p.id === e.after.positionId && employeePosition(p),
  );
  assert(
    sector &&
      (level.path === "leadership" || level.sectorId === sector.id) &&
      (level.intern || position),
    "O setor ou cargo de destino está indisponível.",
  );
  const next = structuredClone(registry);
  const p = next.people.find((p) => p.id === person.id)!;
  p.snapshots.unshift({
    at: new Date().toISOString(),
    author: scope.name,
    contracts: structuredClone(p.engagements),
    personal: structuredClone(p.personal),
    custom: structuredClone(p.custom),
    fields: structuredClone(next.settings.fields),
  });
  const changedTerms = {
    ...contract.terms,
    amount: String(e.after.amount / 100),
    careerLevelId: level.id,
    careerLevel: level.name,
    careerPath: level.path,
  };
  if (e.kind === "Efetivação") {
    const dayBefore = new Date(e.planned + "T12:00:00Z");
    dayBefore.setUTCDate(dayBefore.getUTCDate() - 1);
    assert(
      e.planned > contract.start,
      "A efetivação deve ocorrer após o início do estágio.",
    );
    p.engagements = p.engagements.map((c) =>
      c.id === contract.id
        ? { ...c, end: dayBefore.toISOString().slice(0, 10) }
        : c,
    );
    assert(
      !p.engagements.some(
        (c) => c.id !== contract.id && (!c.end || c.end >= e.planned),
      ),
      "Há outro contrato com vigência incompatível.",
    );
    p.engagements.push({
      ...contract,
      id: crypto.randomUUID(),
      type: "clt",
      start: e.planned,
      end: undefined,
      department: sector!.name,
      position: position!.name,
      terms: {
        amount: changedTerms.amount,
        careerLevelId: level.id,
        careerLevel: level.name,
        careerPath: level.path,
      },
      detail: "Efetivação demonstrativa registrada pelo RH.",
    });
  } else
    p.engagements = p.engagements.map((c) =>
      c.id === contract.id
        ? {
            ...c,
            department: sector!.name,
            position: level.intern ? "Estágio" : position!.name,
            terms: {
              ...changedTerms,
              ...(level.intern
                ? { hours: String((e.after.hours ?? 6) * 5) }
                : {}),
            },
          }
        : c,
    );
  p.history.push({
    id: crypto.randomUUID(),
    date: e.planned,
    title: e.kind,
    description: `${e.after.levelName} · ${scope.name} · efetivação apenas demonstrativa.`,
    origin: "simulation",
  });
  const updated = {
    ...plan,
    evolutions: plan.evolutions.map((x) =>
      x.id === id
        ? {
            ...x,
            status: "Efetivado" as const,
            events: [
              ...x.events,
              {
                at: new Date().toISOString(),
                author: scope.name,
                text: "Efetivado no cadastro local do colaborador.",
              },
            ],
          }
        : x,
    ),
  };
  return { plan: updated, registry: next };
}
export function monthlyDifference(
  e: Pick<Evolution, "before" | "after" | "currentAmount">,
) {
  const before = Number.isSafeInteger(e.currentAmount) ? e.currentAmount : null;
  return {
    before,
    amount: before === null ? null : e.after.amount - before,
    percent:
      before === null || before === 0
        ? null
        : ((e.after.amount - before) / before) * 100,
  };
}
export function personPosition(p: PersonRecord) {
  const c = current(p);
  return c?.type === "intern"
    ? "Estágio"
    : c?.position || "Cargo não informado";
}

export function demoPlan(
  registry: Registry,
  org: string,
  management: boolean,
): Plan {
  const plan = initializePlan(emptyPlan(), registry);
  if (!management) return publicPlan(plan);
  const sector = registry.settings.sectors.find((s) => s.active),
    position = registry.settings.positions.find(employeePosition);
  if (sector && position) {
    const technical = plan.levels.find(
        (l) => l.sectorId === sector.id && !l.intern,
      )!,
      intern = plan.levels.find((l) => l.sectorId === sector.id && l.intern)!,
      leader = plan.levels.find((l) => l.path === "leadership")!;
    plan.ranges = [
      {
        id: "demo-range-technical",
        sectorId: sector.id,
        positionId: position.id,
        levelId: technical.id,
        min: 350000,
        reference: 450000,
        max: 600000,
      },
      {
        id: "demo-range-leadership",
        sectorId: sector.id,
        positionId: position.id,
        levelId: leader.id,
        min: 330000,
        reference: 420000,
        max: 580000,
      },
      ...[4, 6].map((hours) => ({
        id: `demo-range-intern-${hours}`,
        sectorId: sector.id,
        positionId: "",
        levelId: intern.id,
        hours: hours as 4 | 6,
        min: hours === 4 ? 90000 : 120000,
        reference: hours === 4 ? 110000 : 150000,
        max: hours === 4 ? 140000 : 180000,
      })),
    ];
  }
  const candidates = eligiblePeople(registry, org)
    .filter(
      (p) =>
        current(p)?.type === "clt" &&
        registry.settings.sectors.some(
          (s) => s.active && s.name === current(p)?.department,
        ) &&
        registry.settings.positions.some(
          (pos) => employeePosition(pos) && pos.name === current(p)?.position,
        ),
    )
    .slice(0, 2);
  plan.evolutions = candidates.map((p, i) => {
    const c = current(p)!,
      sector = registry.settings.sectors.find(
        (s) => s.name === c.department && s.active,
      )!,
      position = registry.settings.positions.find(
        (pos) => pos.name === c.position && employeePosition(pos),
      )!,
      level = plan.levels.find((l) => l.sectorId === sector.id && !l.intern)!;
    const amount = Math.round(Number(c.terms.amount || 0) * 100);
    return {
      id: `demo-evolution-${p.id}`,
      personId: p.id,
      personName: p.name,
      currentAmount: amount,
      demo: true,
      kind: "Reajuste salarial",
      before: structuredClone(c),
      after: {
        sectorId: sector.id,
        sectorName: sector.name,
        positionId: position.id,
        positionName: position.name,
        levelId: level.id,
        levelName: level.name,
        path: "technical",
        intern: false,
        amount: amount + 30000,
      },
      planned: today(),
      reason:
        "Exemplo demonstrativo para conhecer a análise e a efetivação local.",
      status: i === 0 ? "Aprovado" : "Em análise",
      by: "career-demo-rh",
      approvedBy: i === 0 ? "career-demo-director" : undefined,
      events: [
        {
          at: new Date().toISOString(),
          author: "RH demonstrativo",
          text: "Exemplo fictício de evolução.",
        },
        ...(i === 0
          ? [
              {
                at: new Date().toISOString(),
                author: "Diretoria demonstrativa",
                text: "Aprovação fictícia para testar a efetivação local.",
              },
            ]
          : []),
      ],
    };
  });
  return plan;
}

export function reopenEvolution(
  plan: Plan,
  registry: Registry,
  scope: Scope,
  id: string,
): Plan {
  assert(scope.director, "Somente a Diretoria conduz as revisões.");
  const e = plan.evolutions.find((e) => e.id === id);
  assert(
    e?.status === "Aprovado",
    "Somente uma análise aprovada pode ser reaberta.",
  );
  activePerson(registry, scope.org, e.personId);
  return {
    ...plan,
    evolutions: plan.evolutions.map((x) =>
      x.id === id
        ? {
            ...x,
            status: "Em análise",
            by: scope.user,
            approvedBy: undefined,
            events: [
              ...x.events,
              {
                at: new Date().toISOString(),
                author: scope.name,
                text: "Reaberta pelo RH para revisão. A aprovação anterior foi retirada.",
              },
            ],
          }
        : x,
    ),
  };
}
