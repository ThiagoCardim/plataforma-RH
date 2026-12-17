import { admin, assert, dateNow, validDate, type Scope } from "../career/model";
import {
  newRecord,
  newQuestion,
  saveRecord,
  type Questionnaire,
  type Question,
  type State,
  type Section,
} from "./model";
import type { Attachment } from "../documents/model";
export const methodology = "favoraveis-4-5-v1";
export const surveyStatuses = [
  "Rascunho",
  "Planejada",
  "Em aplicação",
  "Encerrada",
  "Arquivada",
] as const;
export const initiativeStatuses = [
  "Pendente",
  "Em andamento",
  "Concluída",
] as const;
export type Answer = string | number | string[];
export type Tally = {
  total: number;
  counts: Record<string, number>;
  released: number;
  visible: Record<string, number>;
  comments: string[];
  approved: string[];
};
export type Initiative = {
  id: string;
  title: string;
  description: string;
  survey: string;
  dimension: string;
  question: string;
  owner: string;
  due: string;
  priority: "Baixa" | "Média" | "Alta";
  status: (typeof initiativeStatuses)[number];
  evidence: string;
  files: Attachment[];
  history: {
    date: string;
    text: string;
    note?: string;
    files?: Attachment[];
  }[];
};
export type Improvement = {
  id: string;
  initiative: string;
  title: string;
  description: string;
  category: string;
  date: string;
  status: string;
  image?: Attachment;
};
export type Historical = {
  id: string;
  title: string;
  year: number;
  semester: 1 | 2;
  eligible: number;
  participants: number;
  enps?: number;
  promoters?: number;
  neutrals?: number;
  detractors?: number;
  satisfaction?: number;
  dimensions: { name: string; value?: number }[];
  questions: { name: string; value?: number }[];
  methodology: string;
  notes: string;
};
export type SurveyData = State & {
  format: 2;
  tallies: Record<string, Record<string, Tally>>;
  participation: Record<string, { total: number; released: number }>;
  initiatives: Initiative[];
  improvements: Improvement[];
  historical: Historical[];
};
export type Receipt = {
  org: string;
  participated: string[];
  reminders: Record<string, string>;
};
export const receiptInitial = (c: Scope): Receipt => ({
  org: c.org,
  participated: [],
  reminders: {},
});
export const localSurveyKey = (c: Scope, shared?: string) =>
  shared ?? `internal-surveys-v2:real:${c.key}`;
export const receiptKey = (key: string, c: Scope) =>
  `${key}:participation:${c.user}`;
export const statusOf = (r: Questionnaire) => {
  const status =
    (
      {
        Ativa: "Em aplicação",
        Programada: "Planejada",
        "Em revisão": "Rascunho",
      } as Record<string, string>
    )[r.status] ?? r.status;
  if (r.published && status === "Em aplicação") {
    if (r.opening && r.opening > dateNow()) return "Planejada";
    if (r.deadline < dateNow()) return "Encerrada";
  }
  return status;
};
export const questionsOf = (r: Questionnaire) =>
  (r.published?.sections ?? r.sections).flatMap((s) => s.questions);
export const dimensionsOf = (r: Questionnaire) =>
  r.published?.dimensions ?? r.dimensions;
export const numeric = (q: Question) =>
  ["Escala de avaliação", "Escala de satisfação", "eNPS de 0 a 10"].includes(
    q.type,
  );
export const isEnps = (q: Question) =>
  q.type === "eNPS de 0 a 10" ||
  (q.type === "Escala de avaliação" &&
    q.min === 0 &&
    q.max === 10 &&
    /recomend|enps/i.test(q.title));
export const isSatisfaction = (q: Question) =>
  q.type === "Escala de satisfação" ||
  (q.type === "Escala de avaliação" && q.min === 1 && q.max === 5);
export const limits = (q: Question): [number, number] =>
  q.type === "eNPS de 0 a 10"
    ? [0, 10]
    : q.type === "Escala de satisfação"
      ? [1, 5]
      : [q.min, q.max];
export const optionsOf = (q: Question) =>
  q.type === "Sim ou não" ? ["Sim", "Não"] : q.options;
export const dateLabel = (v: string) =>
  validDate(v)
    ? new Date(v + "T12:00:00Z").toLocaleDateString("pt-BR")
    : "Não definida";
export const percent = (n: number, d: number) =>
  d ? Math.round((n / d) * 100) : undefined;
export const numberLabel = (v: number | undefined, suffix = "") =>
  v === undefined
    ? "—"
    : new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(v) +
      suffix;
export function guardData(s: SurveyData, c: Scope, management = false) {
  assert(
    s.org === c.org && (!management || admin(c)),
    "Acesso não autorizado a esta pesquisa.",
  );
}
export function normalize(
  raw: State | SurveyData,
  initial: SurveyData,
): SurveyData {
  assert(raw.org === initial.org, "Organização inválida.");
  if ("format" in raw && raw.format === 2) return raw;
  return {
    ...initial,
    records: [
      ...raw.records.map((r) => ({
        ...r,
        status:
          r.status === "Ativa" || r.status === "Programada"
            ? ("Planejada" as const)
            : r.status === "Em revisão"
              ? ("Rascunho" as const)
              : r.status,
      })),
      ...initial.records.filter((r) => !raw.records.some((x) => x.id === r.id)),
    ],
  };
}
export function eligible(r: Questionnaire, c: Scope) {
  return (
    (r.published?.audience ?? r.audience).includes(c.contract) &&
    (c.contract !== "PJ" ||
      r.type === "Pesquisa de Parceria (PJ)" ||
      r.type === "Personalizada")
  );
}
export function available(r: Questionnaire, c: Scope, today = dateNow()) {
  return (
    r.kind === "Pesquisa" &&
    !!r.published &&
    eligible(r, c) &&
    statusOf(r) === "Em aplicação" &&
    (!r.opening || r.opening <= today) &&
    r.deadline >= today
  );
}
export function safeRecords(s: SurveyData, c: Scope) {
  guardData(s, c);
  return s.records
    .filter(
      (r) =>
        r.org === c.org &&
        (admin(c) ||
          (r.kind === "Pesquisa" &&
            !!r.published &&
            eligible(r, c) &&
            statusOf(r) !== "Arquivada")),
    )
    .map((r) =>
      admin(c)
        ? r
        : {
            ...r,
            sections: r.published!.sections,
            dimensions: r.published!.dimensions,
            updatedBy: "",
            updatedAt: "",
          },
    );
}
const emptyTally = (): Tally => ({
  total: 0,
  counts: {},
  released: 0,
  visible: {},
  comments: [],
  approved: [],
});
function pushTally(t: Tally, q: Question, a: Answer) {
  if (typeof a === "string" && !a.trim()) return;
  if (Array.isArray(a) && !a.length) return;
  if (a === "Não se aplica" && q.allowNotApplicable && numeric(q)) return;
  t.total++;
  if (["Resposta curta", "Resposta longa"].includes(q.type)) {
    t.comments.push(String(a).trim());
    t.comments.sort(); // Discard arrival order; indices cannot join text fragments across questions.
    return;
  }
  for (const v of Array.isArray(a) ? a : [a])
    t.counts[String(v)] = (t.counts[String(v)] ?? 0) + 1;
  // Release only complete, non-overlapping batches. Never flush an undersized tail on closure.
  if (t.total - t.released >= 5) {
    t.released = t.total;
    t.visible = { ...t.counts };
  }
}
export function validateAnswers(
  r: Questionnaire,
  answers: Record<string, Answer>,
) {
  const qs = questionsOf(r);
  assert(
    !Object.keys(answers).some((id) => !qs.some((q) => q.id === id)),
    "Há respostas que não pertencem a esta versão.",
  );
  for (const q of qs) {
    const a = answers[q.id];
    const absent =
      a === undefined || a === "" || (Array.isArray(a) && !a.length);
    assert(!q.required || !absent, `Responda: ${q.title}`);
    if (absent) continue;
    if (a === "Não se aplica" && q.allowNotApplicable && isSatisfaction(q))
      continue;
    if (numeric(q)) {
      const [min, max] = limits(q);
      assert(
        typeof a === "number" && Number.isInteger(a) && a >= min && a <= max,
        "Selecione um valor válido na escala.",
      );
    } else if (
      ["Múltipla escolha", "Sim ou não", "Caixas de seleção"].includes(q.type)
    ) {
      const os = optionsOf(q);
      assert(
        q.type === "Caixas de seleção"
          ? Array.isArray(a) &&
              new Set(a).size === a.length &&
              a.every((x) => os.includes(x))
          : typeof a === "string" && os.includes(a),
        "Selecione uma alternativa válida.",
      );
    } else
      assert(
        typeof a === "string" && a.length <= 5000,
        "Use um texto de até 5.000 caracteres.",
      );
  }
}
export function submit(
  s: SurveyData,
  receipt: Receipt,
  c: Scope,
  id: string,
  answers: Record<string, Answer>,
): [SurveyData, Receipt] {
  guardData(s, c);
  assert(receipt.org === c.org, "Participação inválida.");
  const r = s.records.find((r) => r.id === id);
  assert(
    r && available(r, c),
    "Esta pesquisa não está disponível para o seu vínculo ou período.",
  );
  assert(
    !receipt.participated.includes(id),
    "Sua participação nesta pesquisa já foi registrada.",
  );
  assert(
    (s.participation[id]?.total ?? 0) < (r.eligibleCount ?? 0),
    "A quantidade de participações já atingiu o público elegível desta aplicação.",
  );
  validateAnswers(r, answers);
  const next = structuredClone(s),
    pools = (next.tallies[id] ??= {});
  for (const q of questionsOf(r)) {
    const a = answers[q.id];
    if (a !== undefined) pushTally((pools[q.id] ??= emptyTally()), q, a);
  }
  const p = (next.participation[id] ??= { total: 0, released: 0 });
  p.total++;
  if (p.total - p.released >= 5) p.released = p.total;
  // No actor, submission ID, timestamp, IP or order is stored with answer tallies or text fragments.
  return [next, { ...receipt, participated: [...receipt.participated, id] }];
}
export function save(s: SurveyData, c: Scope, r: Questionnaire): SurveyData {
  guardData(s, c, true);
  const old = s.records.find((x) => x.id === r.id);
  assert(
    !r.published || !!old?.published,
    "Use a publicação manual para criar a versão publicada.",
  );
  if (old?.published)
    assert(
      JSON.stringify(old.published) === JSON.stringify(r.published) &&
        old.status === r.status &&
        old.eligibleCount === r.eligibleCount &&
        old.type === r.type,
      "A versão publicada e sua situação são preservadas. Use as ações da aplicação.",
    );
  assert(
    old?.published || ["Rascunho", "Planejada"].includes(statusOf(r)),
    "Use a ação Publicar para iniciar a coleta.",
  );
  assert(
    !r.opening || (validDate(r.opening) && r.opening <= r.deadline),
    "Confira as datas de abertura e encerramento.",
  );
  assert(
    r.type !== "Pesquisa de Parceria (PJ)" ||
      r.audience.every((x) => x === "PJ"),
    "A pesquisa de parceria é exclusiva para PJ.",
  );
  assert(
    (r.type !== "Clima Organizacional" && r.type !== "eNPS") ||
      !r.audience.includes("PJ"),
    "Clima organizacional e eNPS são destinados a CLT e estágio.",
  );
  return saveRecord(s, c, r) as SurveyData;
}
const identifies = (text: string) =>
  /(?:^\s*(?:nome(?: completo)?|setor|cargo|cpf|e-?mail|liderança responsável)\s*[?:]?\s*$|qual (?:é |o |a )?(?:seu|sua) (?:nome|setor|cargo|liderança)|informe (?:seu|sua) (?:nome|setor|cargo|e-?mail|cpf)|n[oú]mero (?:do |de )?(?:cpf|matr[ií]cula)|seu e-?mail)/i.test(
    text,
  );
export function transition(
  s: SurveyData,
  c: Scope,
  id: string,
  status: (typeof surveyStatuses)[number],
  eligibleCount?: number,
): SurveyData {
  guardData(s, c, true);
  const r = s.records.find((x) => x.id === id);
  assert(r && r.kind === "Pesquisa", "Pesquisa não encontrada.");
  if (status === "Em aplicação") {
    assert(!r.published, "A publicação desta aplicação já foi registrada.");
    assert(
      ["Rascunho", "Planejada"].includes(statusOf(r)),
      "Somente rascunhos e pesquisas planejadas podem ser publicados.",
    );
    assert(
      r.anonymous &&
        r.opening &&
        validDate(r.opening) &&
        r.deadline >= dateNow() &&
        r.opening <= r.deadline,
      "Informe um período válido, ainda não encerrado, para publicar.",
    );
    assert(questionsOf(r).length > 0, "Adicione perguntas antes de publicar.");
    assert(
      !questionsOf(r).some((q) => identifies(q.title + " " + q.description)),
      "Remova perguntas que solicitam identificação pessoal.",
    );
    assert(
      Number.isInteger(eligibleCount) && eligibleCount! > 0,
      "Defina a quantidade consolidada de elegíveis da base demonstrativa.",
    );
    s = save(s, c, r);
  } else if (status === "Encerrada")
    assert(
      !!r.published && statusOf(r) === "Em aplicação",
      "Somente pesquisas em aplicação podem ser encerradas.",
    );
  else if (status === "Arquivada")
    assert(
      statusOf(r) !== "Em aplicação",
      "Encerre a coleta antes de arquivar.",
    );
  else
    assert(!r.published, "A versão publicada não pode retornar para rascunho.");
  return {
    ...s,
    records: s.records.map((x) =>
      x.id === id
        ? {
            ...x,
            status,
            eligibleCount: eligibleCount ?? x.eligibleCount,
            published:
              status === "Em aplicação"
                ? {
                    sections: structuredClone(x.sections),
                    dimensions: structuredClone(x.dimensions),
                    audience: [...x.audience],
                    revision: x.revision,
                  }
                : x.published,
          }
        : x,
    ),
  };
}
export function tallyOf(s: SurveyData, id: string, qid: string) {
  const t = s.tallies[id]?.[qid];
  return t && t.released >= 5
    ? { count: t.released, counts: { ...t.visible } }
    : undefined;
}
export function metrics(s: SurveyData, r: Questionnaire, dim = "") {
  let promoters = 0,
    neutrals = 0,
    detractors = 0,
    favorable = 0,
    satisfiedTotal = 0;
  for (const q of questionsOf(r).filter((q) => !dim || q.dimension === dim)) {
    const t = tallyOf(s, r.id, q.id);
    if (!t) continue;
    if (isEnps(q))
      for (const [v, n] of Object.entries(t.counts)) {
        if (+v >= 9) promoters += n;
        else if (+v >= 7) neutrals += n;
        else detractors += n;
      }
    if (isSatisfaction(q))
      for (const [v, n] of Object.entries(t.counts)) {
        if (+v >= 1 && +v <= 5) {
          satisfiedTotal += n;
          if (+v >= 4) favorable += n;
        }
      }
  }
  const total = promoters + neutrals + detractors,
    p = s.participation[r.id]?.released ?? 0;
  return {
    enps:
      total >= 5
        ? Math.round(((promoters - detractors) / total) * 100)
        : undefined,
    promoters,
    neutrals,
    detractors,
    enpsTotal: total,
    satisfaction:
      satisfiedTotal >= 5 ? percent(favorable, satisfiedTotal) : undefined,
    participation: r.eligibleCount ? percent(p, r.eligibleCount) : undefined,
    participants: p,
    eligible: r.eligibleCount,
  };
}
export function dimensionsMetrics(s: SurveyData, r: Questionnaire) {
  return dimensionsOf(r).map((d) => ({
    ...d,
    value: metrics(s, r, d.id).satisfaction,
  }));
}
export function comparable(
  s: SurveyData,
  type: Questionnaire["type"] = "Clima Organizacional",
) {
  const live = s.records
    .filter(
      (r) =>
        r.kind === "Pesquisa" &&
        r.type === type &&
        r.published &&
        statusOf(r) !== "Arquivada",
    )
    .map((r) => ({
      id: r.id,
      label: r.reference || r.title,
      date: r.opening || r.deadline,
      value: metrics(s, r).satisfaction,
      enps: metrics(s, r).enps,
      manual: false,
    }));
  return [
    ...live,
    ...s.historical
      .filter(
        (h) => type === "Clima Organizacional" && h.methodology === methodology,
      )
      .map((h) => ({
        id: h.id,
        label: `${h.semester}º sem. ${h.year}`,
        date: `${h.year}-${h.semester === 1 ? "01" : "07"}-01`,
        value: h.satisfaction,
        enps: h.enps,
        manual: true,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));
}
export function saveHistorical(s: SurveyData, c: Scope, h: Historical) {
  guardData(s, c, true);
  assert(
    h.title.trim() &&
      h.methodology.trim() &&
      Number.isInteger(h.year) &&
      h.year >= 2000 &&
      h.year <= new Date().getFullYear() + 1 &&
      [1, 2].includes(h.semester),
    "Preencha nome, ano, semestre e metodologia.",
  );
  assert(
    Number.isInteger(h.eligible) &&
      h.eligible >= 0 &&
      Number.isInteger(h.participants) &&
      h.participants >= 0 &&
      h.participants <= h.eligible,
    "Confira as quantidades de elegíveis e participantes.",
  );
  assert(
    h.enps === undefined ||
      (Number.isFinite(h.enps) && h.enps >= -100 && h.enps <= 100),
    "O eNPS deve estar entre -100 e +100.",
  );
  for (const v of [
    h.satisfaction,
    h.promoters,
    h.neutrals,
    h.detractors,
    ...h.dimensions.map((d) => d.value),
    ...h.questions.map((q) => q.value),
  ])
    assert(
      v === undefined || (Number.isFinite(v) && v >= 0 && v <= 100),
      "Use percentuais de 0 a 100.",
    );
  assert(
    [...h.dimensions, ...h.questions].every((x) => x.name.trim()),
    "Preencha o nome de cada dimensão e pergunta registrada.",
  );
  const dist = [h.promoters, h.neutrals, h.detractors];
  assert(
    dist.every((v) => v === undefined) ||
      (dist.every((v) => v !== undefined) &&
        Math.abs(dist.reduce<number>((a, v) => a + (v ?? 0), 0) - 100) < 0.11),
    "Preencha os três grupos somando 100%, ou deixe os três vazios.",
  );
  assert(
    h.participants >= 5 ||
      [
        h.enps,
        h.satisfaction,
        ...h.dimensions.map((d) => d.value),
        ...h.questions.map((q) => q.value),
        ...dist,
      ].every((v) => v === undefined),
    "Resultados com menos de cinco participantes devem permanecer protegidos.",
  );
  return {
    ...s,
    historical: [
      ...s.historical.filter((x) => x.id !== h.id),
      structuredClone(h),
    ],
  };
}
export function saveInitiative(
  s: SurveyData,
  c: Scope,
  i: Initiative,
): SurveyData {
  guardData(s, c, true);
  assert(
    i.title.trim() &&
      i.description.trim() &&
      i.owner.trim() &&
      validDate(i.due),
    "Preencha título, descrição, responsável e prazo.",
  );
  assert(initiativeStatuses.includes(i.status), "Situação inválida.");
  const r = s.records.find((r) => r.id === i.survey);
  assert(
    !i.survey || (r && r.kind === "Pesquisa"),
    "Selecione uma pesquisa existente.",
  );
  assert(
    !i.dimension || (r && dimensionsOf(r).some((d) => d.id === i.dimension)),
    "Dimensão inválida.",
  );
  assert(
    !i.question || (r && questionsOf(r).some((q) => q.id === i.question)),
    "Pergunta inválida.",
  );
  const next = {
    ...structuredClone(i),
    history: [
      ...(s.initiatives.find((x) => x.id === i.id)?.history ?? []),
      {
        date: dateNow(),
        text: `${c.name} · ${i.status}`,
        note: i.evidence,
        files: structuredClone(i.files),
      },
    ],
  };
  return {
    ...s,
    initiatives: s.initiatives.some((x) => x.id === i.id)
      ? s.initiatives.map((x) => (x.id === i.id ? next : x))
      : [next, ...s.initiatives],
  };
}
export function publishImprovement(
  s: SurveyData,
  c: Scope,
  p: Improvement,
): SurveyData {
  guardData(s, c, true);
  assert(
    p.title.trim() &&
      p.description.trim() &&
      p.category.trim() &&
      validDate(p.date) &&
      s.initiatives.some((i) => i.id === p.initiative),
    "Preencha a publicação e selecione uma iniciativa.",
  );
  assert(
    !p.image || p.image.type.startsWith("image/"),
    "Selecione uma imagem válida.",
  );
  return {
    ...s,
    improvements: [
      ...s.improvements.filter((x) => x.id !== p.id),
      structuredClone(p),
    ],
  };
}
export function potentiallyIdentifying(text: string) {
  return /@|\b(?:\d[\s.()-]*){8,}\b|\b(?:meu nome|sou (?:o|a)|me chamo|matr[ií]cula)\b/i.test(
    text,
  );
}
export function moderate(
  s: SurveyData,
  c: Scope,
  survey: string,
  question: string,
  index: number,
  allow: boolean,
  text: string,
): SurveyData {
  guardData(s, c, true);
  const r = s.records.find((r) => r.id === survey),
    t = s.tallies[survey]?.[question];
  assert(
    r &&
      statusOf(r) === "Encerrada" &&
      t &&
      t.total >= 5 &&
      index >= 0 &&
      index < t.comments.length,
    "Comentários só podem ser revisados após o encerramento e com pelo menos cinco respostas à pergunta.",
  );
  assert(
    !allow || (text.trim() && !potentiallyIdentifying(text)),
    "Remova informações que possam identificar pessoas.",
  );
  const next = structuredClone(s),
    a = next.tallies[survey][question];
  a.comments.splice(index, 1);
  if (allow) a.approved.push(text.trim());
  return next;
}
// Fixtures contain only unrelated, synthetic aggregate buckets; never seeded into Supabase.
export function initialSurveys(c: Scope): SurveyData {
  const today = dateNow(),
    year = +today.slice(0, 4),
    month = +today.slice(5, 7),
    semester = month <= 6 ? 1 : 2;
  const make = (
    id: string,
    type: Questionnaire["type"],
    blank = false,
  ): Questionnaire => {
    const b = newRecord(c, "Modelo");
    const names =
      type === "Pesquisa de Parceria (PJ)"
        ? ["Escopo e entregas", "Comunicação da parceria"]
        : [
            "Ambiente de trabalho",
            "Liderança",
            "Comunicação",
            "Reconhecimento",
            "Desenvolvimento",
          ];
    const dimensions = names.map((title, i) => ({
      id: `${id}-d${i}`,
      title,
      description: "",
    }));
    const sections: Section[] = blank
      ? [
          {
            id: id + "-s",
            title: "Primeira seção",
            description: "",
            questions: [],
          },
        ]
      : type === "eNPS"
        ? [
            {
              id: id + "-s",
              title: "Recomendação",
              description: "",
              questions: [
                {
                  ...newQuestion(),
                  id: id + "-enps",
                  title:
                    "De 0 a 10, quanto você recomendaria a YouCon como lugar para trabalhar?",
                  type: "eNPS de 0 a 10" as const,
                  required: true,
                },
              ],
            },
          ]
        : dimensions.map((d, i) => ({
            id: `${id}-s${i}`,
            title: d.title,
            description: "",
            questions: [
              {
                ...newQuestion(),
                id: `${id}-q${i}`,
                title: (type === "Pesquisa de Parceria (PJ)"
                  ? [
                      "O escopo e as entregas são definidos com clareza.",
                      "A comunicação contribui para os prazos acordados.",
                    ]
                  : [
                      "O ambiente de trabalho favorece meu bem-estar.",
                      "Recebo apoio e orientações para realizar meu trabalho.",
                      "As informações importantes são comunicadas com clareza.",
                      "Minhas contribuições são reconhecidas.",
                      "Encontro oportunidades para me desenvolver.",
                    ])[i],
                type: "Escala de satisfação" as const,
                min: 1,
                max: 5,
                required: true,
                dimension: d.id,
                lowLabel: "Discordo totalmente",
                highLabel: "Concordo totalmente",
              },
              ...(i === 0
                ? [
                    {
                      ...newQuestion(),
                      id: id + "-text",
                      title: "O que podemos melhorar?",
                      type: "Resposta longa" as const,
                      dimension: d.id,
                    },
                  ]
                : []),
            ],
          }));
    if (type === "Clima Organizacional" && !blank)
      sections.push({
        id: id + "-senps",
        title: "Recomendação",
        description: "",
        questions: [
          {
            ...newQuestion(),
            id: id + "-enps",
            title:
              "De 0 a 10, quanto você recomendaria a YouCon como lugar para trabalhar?",
            type: "eNPS de 0 a 10",
            required: true,
          },
        ],
      });
    return {
      ...b,
      id,
      title: blank
        ? "Questionário em branco"
        : type === "Clima Organizacional"
          ? "Pesquisa Interna de Satisfação"
          : type === "eNPS"
            ? "Pesquisa eNPS"
            : "Pesquisa de Parceria PJ",
      description: blank
        ? "Crie sua própria experiência de escuta."
        : type === "Pesquisa de Parceria (PJ)"
          ? "Serviços, escopo e relacionamento de parceria."
          : "Uma escuta para transformar percepções em melhorias.",
      type,
      audience:
        type === "Pesquisa de Parceria (PJ)" ? ["PJ"] : ["CLT", "Estágio"],
      periodicity:
        type === "Clima Organizacional" ? "Semestral" : "Sob demanda",
      opening: today,
      reference: `${semester}º semestre de ${year}`,
      instructions:
        "Responda com sinceridade. Não inclua nomes ou informações que identifiquem pessoas.",
      reminders: true,
      dimensions: blank ? [] : dimensions,
      sections,
      updatedAt: today + "T12:00:00Z",
      updatedBy: "Demonstração",
      revision: 1,
    };
  };
  const models = [
    make("listen-template-climate", "Clima Organizacional"),
    make("listen-template-enps", "eNPS"),
    make("listen-template-pj", "Pesquisa de Parceria (PJ)"),
    make("listen-template-blank", "Personalizada", true),
  ];
  const application = (
    m: Questionnaire,
    id: string,
    status: Questionnaire["status"],
    opening: string,
    deadline: string,
  ): Questionnaire => ({
    ...structuredClone(m),
    id,
    kind: "Pesquisa",
    title: m.title,
    opening,
    deadline,
    status,
    eligibleCount: m.audience.includes("PJ") ? 12 : 30,
    published: ["Em aplicação", "Encerrada"].includes(status)
      ? {
          sections: structuredClone(m.sections),
          dimensions: structuredClone(m.dimensions),
          audience: [...m.audience],
          revision: 1,
        }
      : undefined,
  });
  const active = application(
    models[0],
    "listen-current",
    "Em aplicação",
    today.slice(0, 8) + "01",
    today.slice(0, 8) + new Date(year, month, 0).getDate(),
  );
  const previous = application(
    models[0],
    "listen-previous",
    "Encerrada",
    `${year - 1}-07-01`,
    `${year - 1}-12-31`,
  );
  previous.reference = `2º semestre de ${year - 1}`;
  const planned = application(
    models[0],
    "listen-planned",
    "Planejada",
    `${year + 1}-06-01`,
    `${year + 1}-06-30`,
  );
  planned.reference = `1º semestre de ${year + 1}`;
  const pj = application(
    models[2],
    "listen-pj",
    "Em aplicação",
    active.opening!,
    active.deadline,
  );
  const custom = application(
    models[3],
    "listen-custom",
    "Rascunho",
    today,
    active.deadline,
  );
  custom.title = "Novos formatos de aprendizagem";
  const sq = custom.sections[0];
  sq.questions = [
    {
      ...newQuestion(),
      id: "custom-choice",
      title: "Qual formato você prefere?",
      type: "Múltipla escolha",
      options: ["Encontros", "Vídeos", "Leituras"],
    },
    {
      ...newQuestion(),
      id: "custom-check",
      title: "Quais temas você gostaria de explorar?",
      type: "Caixas de seleção",
      options: ["Projetos", "Ferramentas", "Comunicação"],
    },
    {
      ...newQuestion(),
      id: "custom-yes",
      title: "Você gostaria de encontros práticos?",
      type: "Sim ou não",
    },
    {
      ...newQuestion(),
      id: "custom-short",
      title: "Sugira um tema em poucas palavras.",
    },
  ];
  const s: SurveyData = {
    version: 1,
    format: 2,
    org: c.org,
    records: [active, planned, pj, custom, previous, ...models],
    tallies: {},
    participation: {},
    initiatives: [],
    improvements: [],
    historical: [
      {
        id: "listen-history-1",
        title: "Satisfação organizacional",
        year: year - 2,
        semester: 2,
        eligible: 28,
        participants: 25,
        enps: 44,
        promoters: 64,
        neutrals: 16,
        detractors: 20,
        satisfaction: 76,
        dimensions: [
          { name: "Comunicação", value: 68 },
          { name: "Liderança", value: 82 },
        ],
        questions: [],
        methodology,
        notes: "Exemplo fictício de resultado externo consolidado.",
      },
      {
        id: "listen-history-2",
        title: "Satisfação organizacional",
        year: year - 1,
        semester: 1,
        eligible: 30,
        participants: 25,
        enps: 52,
        satisfaction: 80,
        dimensions: [
          { name: "Comunicação", value: 72 },
          { name: "Liderança", value: 88 },
        ],
        questions: [],
        methodology,
        notes: "Registro histórico demonstrativo.",
      },
    ],
  };
  for (const [r, n, shift] of [
    [active, 20, 0],
    [previous, 25, 1],
    [pj, 10, 0],
  ] as const) {
    s.tallies[r.id] = {};
    s.participation[r.id] = { total: n, released: n };
    for (const [qi, q] of questionsOf(r).entries()) {
      const t = emptyTally();
      for (let i = 0; i < n; i++) {
        const a =
          q.type === "Resposta longa"
            ? [
                "Podemos melhorar a integração entre os setores.",
                "Mais clareza sobre mudanças internas.",
                "As ferramentas facilitaram as entregas.",
                "Gostaria de mais momentos de aprendizagem.",
                "As conversas de acompanhamento ajudam.",
              ][i % 5]
            : isEnps(q)
              ? [10, 9, 9, 8, 5][(i + shift) % 5]
              : [5, 4, 4, 3, 5, 4, 2][(i + qi + shift) % 7];
        pushTally(t, q, a);
      }
      if (r.id === "listen-previous" && q.type === "Resposta longa") {
        t.approved = [...new Set(t.comments)];
        t.comments = [];
      }
      s.tallies[r.id][q.id] = t;
    }
  }
  s.initiatives = [
    {
      id: "listen-action-1",
      title: "Calendário de comunicação",
      description:
        "Reunir as comunicações importantes em uma agenda acessível.",
      survey: previous.id,
      dimension: previous.dimensions[2].id,
      question: "",
      owner: "RH",
      due: today,
      priority: "Alta",
      status: "Pendente",
      evidence: "",
      files: [],
      history: [],
    },
    {
      id: "listen-action-2",
      title: "Encontros de integração",
      description: "Criar momentos de troca entre áreas e projetos.",
      survey: previous.id,
      dimension: "",
      question: "",
      owner: "Lideranças",
      due: active.deadline,
      priority: "Média",
      status: "Em andamento",
      evidence: "Planejamento do primeiro encontro concluído.",
      files: [],
      history: [],
    },
    {
      id: "listen-action-3",
      title: "Novas oportunidades de aprendizagem",
      description: "Ampliar os conteúdos práticos e as trocas de conhecimento.",
      survey: previous.id,
      dimension: "",
      question: "",
      owner: "RH",
      due: today,
      priority: "Média",
      status: "Concluída",
      evidence: "Conteúdos disponibilizados na Academy.",
      files: [],
      history: [],
    },
  ];
  s.improvements = [
    {
      id: "listen-wall-1",
      initiative: "listen-action-3",
      title: "Conhecimento que circula",
      description:
        "Novos conteúdos práticos e encontros de troca para ampliar o desenvolvimento.",
      category: "Desenvolvimento",
      date: today,
      status: "Concluída",
    },
    {
      id: "listen-wall-2",
      initiative: "listen-action-2",
      title: "Mais integração entre os setores",
      description:
        "Estamos criando novos momentos de conexão entre pessoas e projetos.",
      category: "Comunicação",
      date: today,
      status: "Em andamento",
    },
  ];
  return s;
}
