import {
  type Scope,
  admin,
  assert,
  uid,
  dateNow,
  validDate,
} from "../career/model";
export const surveyTypes = [
  "Clima Organizacional",
  "eNPS",
  "Pesquisa de Parceria (PJ)",
  "Personalizada",
] as const;
export const questionTypes = [
  "Resposta curta",
  "Resposta longa",
  "Múltipla escolha",
  "Caixas de seleção",
  "Escala de avaliação",
  "Escala de satisfação",
  "eNPS de 0 a 10",
  "Sim ou não",
] as const;
export const statuses = [
  "Rascunho",
  "Planejada",
  "Em aplicação",
  "Em revisão",
  "Programada",
  "Ativa",
  "Encerrada",
  "Arquivada",
] as const;
export type Dimension = { id: string; title: string; description: string };
export type Question = {
  id: string;
  title: string;
  description: string;
  type: (typeof questionTypes)[number];
  required: boolean;
  allowNotApplicable?: boolean;
  dimension: string;
  options: string[];
  min: number;
  max: number;
  lowLabel: string;
  highLabel: string;
};
export type Section = {
  id: string;
  title: string;
  description: string;
  questions: Question[];
};
export type Questionnaire = {
  id: string;
  org: string;
  kind: "Pesquisa" | "Modelo";
  title: string;
  description: string;
  type: (typeof surveyTypes)[number];
  audience: string[];
  audienceNote: string;
  periodicity: string;
  deadline: string;
  status: (typeof statuses)[number];
  anonymous: boolean;
  privacyNote: string;
  dimensions: Dimension[];
  sections: Section[];
  revision: number;
  updatedAt: string;
  updatedBy: string;
  opening?: string;
  reference?: string;
  instructions?: string;
  reminders?: boolean;
  published?: {
    sections: Section[];
    dimensions: Dimension[];
    audience: string[];
    revision: number;
  };
  eligibleCount?: number;
};
export type State = { version: 1; org: string; records: Questionnaire[] };
export const newQuestion = (): Question => ({
  id: uid(),
  title: "Nova pergunta",
  description: "",
  type: "Resposta curta",
  required: false,
  dimension: "",
  options: ["Opção 1", "Opção 2"],
  min: 0,
  max: 10,
  lowLabel: "Nada provável",
  highLabel: "Muito provável",
});
export const newSection = (): Section => ({
  id: uid(),
  title: "Nova seção",
  description: "",
  questions: [],
});
export function newRecord(
  c: Scope,
  kind: Questionnaire["kind"],
): Questionnaire {
  return {
    id: uid(),
    org: c.org,
    kind,
    title: "",
    description: "",
    type: "Clima Organizacional",
    audience: ["CLT", "Estágio"],
    audienceNote: "",
    periodicity: "Única",
    deadline: new Date(Date.parse(dateNow() + "T12:00:00Z") + 30 * 86400000)
      .toISOString()
      .slice(0, 10),
    status: "Rascunho",
    anonymous: true,
    privacyNote:
      "Configuração demonstrativa. A coleta de respostas e a proteção efetiva do anonimato serão definidas na integração futura.",
    dimensions: [],
    sections: [{ ...newSection(), title: "Primeira seção" }],
    revision: 0,
    updatedAt: new Date().toISOString(),
    updatedBy: c.name,
  };
}
export function guard(s: State, c: Scope) {
  assert(
    s.org === c.org && admin(c),
    "Gestão de pesquisas restrita ao RH e Diretoria da organização autorizada.",
  );
}
export function project(s: State, c: Scope): State {
  guard(s, c);
  return { ...s, records: s.records.filter((r) => r.org === c.org) };
}
export function saveRecord(s: State, c: Scope, r: Questionnaire): State {
  guard(s, c);
  assert(r.org === c.org, "Organização inválida.");
  assert(
    r.title.trim() &&
      r.description.trim() &&
      r.audience.length &&
      r.audience.every((a) => ["CLT", "Estágio", "PJ"].includes(a)) &&
      r.periodicity.trim() &&
      validDate(r.deadline),
    "Preencha título, descrição, público, periodicidade e prazo válido.",
  );
  assert(
    surveyTypes.includes(r.type) &&
      statuses.includes(r.status) &&
      ["Pesquisa", "Modelo"].includes(r.kind),
    "Tipo ou status inválido.",
  );
  assert(
    r.sections.length > 0 &&
      new Set(r.sections.map((x) => x.id)).size === r.sections.length,
    "Mantenha ao menos uma seção, com identificadores distintos.",
  );
  const dims = new Set(r.dimensions.map((d) => d.id));
  assert(
    dims.size === r.dimensions.length &&
      r.dimensions.every((d) => d.title.trim()),
    "Preencha os nomes das dimensões e mantenha identificadores únicos.",
  );
  const qs = r.sections.flatMap((x) => x.questions);
  assert(
    new Set(qs.map((q) => q.id)).size === qs.length,
    "Perguntas duplicadas: use a ação Duplicar para criar uma cópia independente.",
  );
  for (const section of r.sections) {
    assert(section.title.trim(), "Preencha o título das seções.");
    for (const q of section.questions) {
      assert(
        q.title.trim() &&
          questionTypes.includes(q.type) &&
          (!q.dimension || dims.has(q.dimension)),
        "Preencha o enunciado e selecione tipo e dimensão válidos.",
      );
      if (["Múltipla escolha", "Caixas de seleção"].includes(q.type))
        assert(
          q.options.length >= 2 &&
            q.options.every((o) => o.trim()) &&
            new Set(q.options.map((o) => o.trim())).size === q.options.length,
          "Informe pelo menos duas opções distintas e preenchidas.",
        );
      if (q.type === "Escala de avaliação")
        assert(
          Number.isInteger(q.min) &&
            Number.isInteger(q.max) &&
            q.min >= 0 &&
            q.max > q.min &&
            q.max - q.min <= 20,
          "Use limites inteiros de escala, começando em zero ou mais, com até 21 valores.",
        );
    }
  }
  const old = s.records.find((x) => x.id === r.id);
  assert(
    !old || old.kind === r.kind,
    "O tipo de registro não pode ser substituído. Crie uma pesquisa a partir do modelo.",
  );
  assert(
    !old?.published ||
      JSON.stringify([
        old.sections,
        old.dimensions,
        old.audience,
        old.deadline,
        old.opening,
        old.reference,
      ]) ===
        JSON.stringify([
          r.sections,
          r.dimensions,
          r.audience,
          r.deadline,
          r.opening,
          r.reference,
        ]),
    "Questionário publicado preservado. Duplique a pesquisa para criar uma nova aplicação.",
  );
  const next = {
    ...structuredClone(r),
    title: r.title.trim(),
    revision: (old?.revision ?? 0) + 1,
    updatedAt: new Date().toISOString(),
    updatedBy: c.name,
  };
  return {
    ...s,
    records: old
      ? s.records.map((x) => (x.id === r.id ? next : x))
      : [next, ...s.records],
  };
}
export function copyRecord(
  r: Questionnaire,
  kind: Questionnaire["kind"] = r.kind,
): Questionnaire {
  const map = new Map(r.dimensions.map((d) => [d.id, uid()]));
  return {
    ...structuredClone(r),
    id: uid(),
    kind,
    title: r.title + (kind !== r.kind ? " · pesquisa" : " · cópia"),
    status: "Rascunho",
    revision: 0,
    published: undefined,
    eligibleCount: undefined,
    dimensions: r.dimensions.map((d) => ({ ...d, id: map.get(d.id)! })),
    sections: r.sections.map((s) => ({
      ...structuredClone(s),
      id: uid(),
      questions: s.questions.map((q) => ({
        ...structuredClone(q),
        id: uid(),
        dimension: map.get(q.dimension) ?? "",
      })),
    })),
  };
}
export function removeRecord(s: State, c: Scope, id: string): State {
  guard(s, c);
  assert(
    !s.records.find((r) => r.id === id)?.published,
    "Pesquisas publicadas devem ser arquivadas, preservando os resultados.",
  );
  return { ...s, records: s.records.filter((r) => r.id !== id) };
}
export function demoSurveys(c: Scope): State {
  const models: Questionnaire[] = surveyTypes.map((type, i) => {
    const base = newRecord(c, "Modelo"),
      d = {
        id: uid(),
        title:
          type === "Pesquisa de Parceria (PJ)"
            ? "Qualidade da parceria"
            : "Comunicação e experiência",
        description: "Dimensão demonstrativa editável.",
      },
      q = {
        ...newQuestion(),
        title:
          type === "eNPS"
            ? "De 0 a 10, quanto você recomendaria a YouCon como lugar para trabalhar?"
            : type === "Pesquisa de Parceria (PJ)"
              ? "Como você avalia a clareza das entregas combinadas?"
              : "Como você avalia a clareza da comunicação no dia a dia?",
        type: "Escala de avaliação" as const,
        required: true,
        dimension: d.id,
        min: type === "eNPS" ? 0 : 1,
        max: type === "eNPS" ? 10 : 5,
        lowLabel: type === "eNPS" ? "Nada provável" : "Muito baixa",
        highLabel: type === "eNPS" ? "Muito provável" : "Muito alta",
      };
    return {
      ...base,
      id: "survey-template-demo-" + i,
      title: [
        "Clima · escuta e experiência",
        "eNPS · recomendação",
        "Parceria PJ · serviços e relacionamento",
        "Questionário personalizado · exemplo",
      ][i],
      description:
        "Modelo fictício para explorar a criação e a personalização de questionários. Perguntas e configurações são demonstrativas, sem coleta de respostas.",
      type,
      audience:
        type === "Pesquisa de Parceria (PJ)" ? ["PJ"] : ["CLT", "Estágio"],
      periodicity: type === "eNPS" ? "Trimestral" : "Semestral",
      dimensions: [d],
      sections: [
        {
          ...newSection(),
          title: "Sua experiência",
          description:
            "Exemplo de seção: adapte os textos ao objetivo da pesquisa.",
          questions: [
            q,
            {
              ...newQuestion(),
              title: "O que podemos melhorar?",
              type: "Resposta longa",
              dimension: d.id,
            },
          ],
        },
        ...(type === "Personalizada"
          ? [
              {
                ...newSection(),
                title: "Outras perspectivas",
                questions: [
                  {
                    ...newQuestion(),
                    title: "Qual tema você gostaria de explorar?",
                    type: "Múltipla escolha" as const,
                    options: ["Comunicação", "Ferramentas", "Processos"],
                  },
                  {
                    ...newQuestion(),
                    title: "Quais formatos você prefere?",
                    type: "Caixas de seleção" as const,
                    options: ["Encontros", "Materiais escritos", "Vídeos"],
                  },
                  {
                    ...newQuestion(),
                    title: "Sugira um assunto em poucas palavras.",
                  },
                ],
              },
            ]
          : []),
      ],
      revision: 1,
    };
  });
  const surveys = models.map((m, i) => ({
    ...copyRecord(m, "Pesquisa"),
    id: "survey-demo-" + i,
    title: [
      "Clima Organizacional · ciclo demonstrativo",
      "eNPS · escuta demonstrativa",
      "Parceria PJ · ciclo demonstrativo",
      "Escuta personalizada · exemplo",
    ][i],
    status: (["Programada", "Rascunho", "Em revisão", "Arquivada"] as const)[i],
    revision: 1,
  }));
  return { version: 1, org: c.org, records: [...surveys, ...models] };
}
