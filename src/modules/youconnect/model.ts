import { type Scope, admin, assert, uid, dateNow } from "../career/model";
export const statuses = [
  "Recebida",
  "Em acompanhamento",
  "Contratação informada",
  "Encerrada",
] as const;
export const rewardStatuses = ["Não definida", "Pendente", "Paga"] as const;
export type Vacancy = {
  id: string;
  title: string;
  sector: string;
  contract: string;
  location: string;
  description: string;
  open: boolean;
  recruitmentVacancyId: string | null;
};
export type Settings = {
  headline: string;
  intro: string;
  reward: number;
  method: string;
  regulation: string;
  eligibility: string;
  paymentConditions: string;
};
export type Referral = {
  id: string;
  org: string;
  owner: string;
  candidate: string;
  email: string;
  phone: string;
  vacancy: string;
  relationship: string;
  message: string;
  status: (typeof statuses)[number];
  publicMessage: string;
  internalNote: string;
  validation: "Pendente" | "Validada" | "Revisar";
  reward: (typeof rewardStatuses)[number];
  amount: number;
  method: string;
  paidAt: string;
  created: string;
  updated: string;
  events: { id: string; at: string; text: string }[];
  integration: {
    version: 1;
    source: "youconnect-local-demo";
    recruitmentReferralId: string | null;
  };
};
export type State = {
  version: 1;
  org: string;
  settings: Settings;
  people: { id: string; name: string }[];
  vacancies: Vacancy[];
  referrals: Referral[];
  audit: { id: string; at: string; actor: string; text: string }[];
};
const now = () => new Date().toISOString();
export const money = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    v / 100,
  );
function guard(s: State, c: Scope, manage = false) {
  assert(s.org === c.org, "Organização não autorizada.");
  assert(!manage || admin(c), "Gestão exclusiva do RH e Diretoria.");
}
function audit(s: State, c: Scope, text: string): State {
  return {
    ...s,
    audit: [...s.audit, { id: uid(), at: now(), actor: c.user, text }],
  };
}
export function project(s: State, c: Scope): State {
  guard(s, c);
  if (admin(c)) return s;
  return {
    ...s,
    people: s.people.filter((p) => p.id === c.user),
    referrals: s.referrals
      .filter((r) => r.owner === c.user && r.org === c.org)
      .map((r) => ({ ...r, internalNote: "", validation: "Pendente" })),
    audit: [],
  };
}
export function newReferral(s: State, c: Scope, vacancy = ""): Referral {
  return {
    id: uid(),
    org: c.org,
    owner: c.user,
    candidate: "",
    email: "",
    phone: "",
    vacancy: vacancy || s.vacancies.find((v) => v.open)?.id || "",
    relationship: "",
    message: "",
    status: "Recebida",
    publicMessage: "Indicação recebida para análise demonstrativa.",
    internalNote: "",
    validation: "Pendente",
    reward: "Não definida",
    amount: s.settings.reward,
    method: s.settings.method,
    paidAt: "",
    created: now(),
    updated: now(),
    events: [],
    integration: {
      version: 1,
      source: "youconnect-local-demo",
      recruitmentReferralId: null,
    },
  };
}
export function submitReferral(s: State, c: Scope, r: Referral): State {
  guard(s, c);
  assert(!s.referrals.some((x) => x.id === r.id), "Indicação já registrada.");
  const vacancy = s.vacancies.find((v) => v.id === r.vacancy);
  assert(vacancy?.open, "Escolha uma vaga demonstrativa disponível.");
  assert(
    r.candidate.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim()),
    "Informe nome e e-mail válidos do candidato fictício.",
  );
  const owner = admin(c) ? r.owner : c.user;
  assert(
    s.people.some((p) => p.id === owner),
    "Selecione um responsável válido.",
  );
  // Identidade, organização, estados e recompensa vêm do contexto/configuração; nunca do formulário do participante.
  const next = {
    ...newReferral(s, c, r.vacancy),
    id: r.id,
    owner,
    candidate: r.candidate.trim(),
    email: r.email.trim(),
    phone: r.phone.trim(),
    relationship: r.relationship.trim(),
    message: r.message.trim(),
  };
  next.events = [
    {
      id: uid(),
      at: next.created,
      text: "Indicação demonstrativa registrada.",
    },
  ];
  return audit(
    { ...s, referrals: [next, ...s.referrals] },
    c,
    "Indicação local criada: " + next.id,
  );
}
export function saveReferral(s: State, c: Scope, r: Referral): State {
  guard(s, c, true);
  const old = s.referrals.find((x) => x.id === r.id && x.org === c.org);
  assert(old, "Indicação indisponível.");
  assert(
    r.candidate.trim() &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim()) &&
      s.people.some((p) => p.id === r.owner) &&
      s.vacancies.some((v) => v.id === r.vacancy),
    "Preencha candidato, e-mail, responsável e vaga válidos.",
  );
  assert(
    statuses.includes(r.status) &&
      rewardStatuses.includes(r.reward) &&
      ["Pendente", "Validada", "Revisar"].includes(r.validation),
    "Estado inválido.",
  );
  assert(
    Number.isSafeInteger(r.amount) && r.amount >= 0,
    "Informe um valor de recompensa válido.",
  );
  assert(r.method.trim(), "Informe o meio de pagamento demonstrativo.");
  const at = now(),
    events = [...old.events];
  if (r.status !== old.status)
    events.push({
      id: uid(),
      at,
      text: "Status atualizado: " + r.status + ".",
    });
  if (r.amount !== old.amount)
    events.push({
      id: uid(),
      at,
      text: `Valor demonstrativo atualizado: ${money(old.amount)} → ${money(r.amount)}. Sem pagamento automático.`,
    });
  if (r.reward !== old.reward)
    events.push({
      id: uid(),
      at,
      text: "Recompensa: " + r.reward + " (simulação local).",
    });
  if (r.publicMessage.trim() && r.publicMessage !== old.publicMessage)
    events.push({ id: uid(), at, text: r.publicMessage.trim() });
  const next = {
    ...structuredClone(r),
    org: old.org,
    created: old.created,
    updated: at,
    integration: old.integration,
    events,
    paidAt:
      r.reward === "Paga" ? (old.reward === "Paga" ? old.paidAt : at) : "",
  };
  return audit(
    { ...s, referrals: s.referrals.map((x) => (x.id === r.id ? next : x)) },
    c,
    "Indicação local revisada: " +
      r.id +
      ". Validação: " +
      r.validation +
      "; recompensa: " +
      r.reward,
  );
}
export function deleteReferral(s: State, c: Scope, id: string): State {
  guard(s, c, true);
  return audit(
    { ...s, referrals: s.referrals.filter((x) => x.id !== id) },
    c,
    "Registro demonstrativo excluído: " + id,
  );
}
export function saveSettings(s: State, c: Scope, settings: Settings): State {
  guard(s, c, true);
  assert(
    settings.headline.trim() &&
      settings.intro.trim() &&
      settings.regulation.trim() &&
      settings.eligibility.trim() &&
      settings.paymentConditions.trim() &&
      settings.method.trim(),
    "Preencha os textos do programa.",
  );
  assert(
    Number.isSafeInteger(settings.reward) && settings.reward >= 0,
    "Premiação inválida.",
  );
  return audit(
    { ...s, settings: structuredClone(settings) },
    c,
    "Configuração do programa atualizada. Valores e meios de pagamento já registrados nas indicações foram preservados.",
  );
}
export function saveVacancy(s: State, c: Scope, v: Vacancy): State {
  guard(s, c, true);
  assert(
    v.title.trim() &&
      v.sector.trim() &&
      v.contract.trim() &&
      v.location.trim() &&
      v.description.trim(),
    "Preencha os dados da vaga demonstrativa.",
  );
  return audit(
    {
      ...s,
      vacancies: [
        ...s.vacancies.filter((x) => x.id !== v.id),
        { ...v, recruitmentVacancyId: null },
      ],
    },
    c,
    "Vaga demonstrativa atualizada: " + v.id,
  );
}
export function demoYouConnect(c: Scope): State {
  const s: State = {
    version: 1,
    org: c.org,
    settings: {
      headline: "Talentos se conectam. Histórias começam.",
      intro:
        "Conhece alguém que pode construir o próximo capítulo com a YouCon? Apresente um talento e acompanhe sua indicação pelo YouConnect.",
      reward: 10000,
      method: "Pix",
      regulation:
        "Regulamento demonstrativo, sujeito à definição e publicação pelo RH. O registro de uma indicação não garante contratação ou premiação. As regras serão definidas e comunicadas antes da operação real do programa.",
      eligibility:
        "Critérios de elegibilidade e tratamento de indicações repetidas ainda não definidos. A análise é manual, sem exclusões automáticas por perfil, vínculo ou duplicidade.",
      paymentConditions:
        "Exemplo: recompensa de R$ 100,00 via Pix. Condições, prazos e responsáveis por pagamentos reais ainda serão definidos pelo RH. Nesta demonstração, marcar como paga apenas atualiza um registro local; nenhum pagamento é realizado.",
    },
    people: [
      { id: c.user, name: c.name + " · você" },
      ...(admin(c)
        ? [
            { id: "youconnect-demo-ana", name: "Ana · exemplo fictício" },
            { id: "youconnect-demo-lucas", name: "Lucas · exemplo fictício" },
          ]
        : []),
    ],
    vacancies: [
      {
        id: "yc-vac-architecture",
        title: "Analista de Arquitetura",
        sector: "Arquitetura",
        contract: "CLT",
        location: "São Paulo · híbrido",
        description:
          "Vaga fictícia para demonstrar a indicação de talentos em projetos de arquitetura e compatibilização.",
        open: true,
        recruitmentVacancyId: null,
      },
      {
        id: "yc-vac-engineering",
        title: "Estágio em Engenharia",
        sector: "Engenharia",
        contract: "Estágio",
        location: "São Paulo · presencial",
        description:
          "Exemplo demonstrativo de oportunidade para desenvolvimento em projetos de engenharia.",
        open: true,
        recruitmentVacancyId: null,
      },
      {
        id: "yc-vac-revenue",
        title: "Especialista Comercial",
        sector: "Revenue",
        contract: "PJ",
        location: "Remoto · exemplo",
        description:
          "Oportunidade fictícia de prestação de serviços comerciais. Condições contratuais serão definidas na operação real.",
        open: true,
        recruitmentVacancyId: null,
      },
    ],
    referrals: [],
    audit: [],
  };
  const names = [
    "Marina Demo",
    "Rafael Demo",
    "Camila Demo",
    "Bruno Demo",
    "Helena Demo",
  ];
  s.referrals = names.slice(0, admin(c) ? 5 : 3).map((name, i) => {
    const r = newReferral(s, c, s.vacancies[i % 3].id),
      at = new Date(
        Date.parse(dateNow() + "T12:00:00Z") - (i + 1) * 86400000,
      ).toISOString();
    return {
      ...r,
      id: "yc-ref-demo-" + i,
      owner: i < 3 ? c.user : s.people[(i % 2) + 1].id,
      candidate: name,
      email: name.split(" ")[0].toLowerCase() + "@exemplo.invalid",
      relationship: "Contato profissional · exemplo",
      message: "Indicação fictícia para explorar a experiência do programa.",
      created: at,
      updated: at,
      status: (
        [
          "Recebida",
          "Contratação informada",
          "Contratação informada",
          "Em acompanhamento",
          "Encerrada",
        ] as const
      )[i],
      reward: (
        [
          "Não definida",
          "Pendente",
          "Paga",
          "Não definida",
          "Não definida",
        ] as const
      )[i],
      validation:
        i === 1 || i === 2 ? ("Validada" as const) : ("Pendente" as const),
      paidAt: i === 2 ? at : "",
      publicMessage:
        "Atualização demonstrativa do programa. Sem informações internas do processo seletivo.",
      internalNote: admin(c)
        ? "Exemplo de anotação interna, restrita ao RH e Diretoria."
        : "",
      events: [
        {
          id: "yc-event-demo-" + i,
          at,
          text: "Indicação demonstrativa registrada.",
        },
      ],
    };
  });
  return project(s, c);
}
