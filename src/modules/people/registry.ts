import { createDemoPeople } from "./demo-data";
import {
  type Person,
  type Engagement,
  type ContractType,
  departments,
  units,
  hasOverlap,
} from "./model";
import { documentCategories, type PersonnelDocument } from "./document-model";
export const types: Record<ContractType, string> = {
  clt: "CLT",
  intern: "Estágio",
  pj: "PJ",
};
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export type Setting = {
  id: string;
  name: string;
  active: boolean;
  type?: string;
  required?: boolean;
  contracts: ContractType[];
  section?: string;
  options?: string;
  restricted?: boolean;
  categoryId?: string;
  professionalVisible?: boolean;
  admissionRequired?: boolean;
  validityDays?: number;
  reminderDays?: number;
};
export type Settings = Record<
  "sectors" | "positions" | "units" | "fields" | "documents" | "categories",
  Setting[]
>;
export type Contract = Engagement & {
  terms: Record<string, string>;
  leaderId: string;
};
export type PersonRecord = Omit<Person, "engagements"> & {
  photo: string;
  personal: Record<string, string>;
  contact: Record<string, string>;
  bank: Record<string, string>;
  custom: Record<string, string>;
  documents: PersonnelDocument[];
  invoiceConfig: {
    day: number;
    offset: number;
    deadlines: Record<string, string>;
  };
  engagements: Contract[];
  snapshots: {
    at: string;
    author: string;
    contracts: Contract[];
    personal: Record<string, string>;
    custom: Record<string, string>;
    fields: Setting[];
  }[];
  source: {
    professionalId: string;
    admissionId?: string;
    onboardingId?: string;
  };
};
export type Registry = {
  people: PersonRecord[];
  settings: Settings;
  settingsHistory: { at: string; author: string; settings: Settings }[];
};
export const current = (p: PersonRecord) =>
  p.engagements.find((e) => e.start <= today() && (!e.end || e.end >= today()));
export const latest = (p: PersonRecord) =>
  current(p) ??
  [...p.engagements].sort((a, b) => a.start.localeCompare(b.start)).at(-1);
export const status = (p: PersonRecord) =>
  current(p)
    ? "Ativo"
    : p.engagements.some((e) => e.start > today())
      ? "Programado"
      : "Inativo";
export function initialRegistry(org: string): Registry {
  const source = createDemoPeople(org);
  const option = (name: string, i: number): Setting => ({
    id: `option-${i}-${name}`,
    name,
    active: true,
    contracts: ["clt", "intern", "pj"],
  });
  return {
    settingsHistory: [],
    settings: {
      categories: documentCategories.map((c) => ({ ...c })),
      sectors: departments.map(option),
      units: units.map(option),
      positions: [
        ...new Set(source.flatMap((p) => p.engagements.map((e) => e.position))),
      ].map(option),
      fields: [
        {
          ...option("Tamanho da camiseta", 0),
          id: "shirt",
          type: "select",
          options: "P, M, G, GG",
          section: "Dados pessoais",
          required: false,
        },
      ],
      documents: [
        {
          ...option("Termo demonstrativo", 3),
          id: "term-demo",
          categoryId: "terms",
          contracts: ["clt", "intern"],
          professionalVisible: true,
          admissionRequired: false,
          reminderDays: 30,
        },
        {
          ...option("Contrato de prestação de serviços", 4),
          id: "contract-demo",
          categoryId: "contracts",
          contracts: ["pj"],
          professionalVisible: true,
          admissionRequired: false,
          reminderDays: 30,
        },
        {
          ...option("Atestado de saúde ocupacional", 5),
          id: "health-demo",
          categoryId: "health",
          contracts: ["clt", "intern"],
          professionalVisible: false,
          admissionRequired: false,
          reminderDays: 30,
        },
        {
          ...option("Documento de identificação", 0),
          id: "identity",
          categoryId: "personal",
          professionalVisible: true,
          admissionRequired: true,
          reminderDays: 30,
        },
        {
          ...option("Comprovante de matrícula", 1),
          id: "school",
          categoryId: "academic",
          professionalVisible: true,
          admissionRequired: true,
          reminderDays: 30,
          validityDays: 180,
          contracts: ["intern"],
        },
        {
          ...option("Cartão CNPJ", 2),
          id: "company",
          contracts: ["pj"],
          categoryId: "professional",
          professionalVisible: true,
          admissionRequired: true,
          reminderDays: 30,
        },
      ],
    },
    people: source.map((p, i) => ({
      ...p,
      photo: `/demo/hall/portraits.png#${i % 6}`,
      personal: { nationality: "Brasileira" },
      contact: {},
      bank: {},
      custom: {},
      documents: [],
      invoiceConfig: { day: 10, offset: 1, deadlines: {} },
      snapshots: [],
      source: { professionalId: p.id },
      engagements: p.engagements.map((e) => ({
        ...e,
        leader: i === 0 ? "" : i === 1 ? source[0].name : e.leader,
        leaderId:
          i === 0
            ? ""
            : i === 1
              ? source[0].id
              : (source.find((x) => x.name === e.leader)?.id ?? ""),
        terms: {
          amount:
            e.type === "intern" ? "1500" : e.type === "pj" ? "6500" : "4200",
          ...(e.type !== "pj"
            ? { hours: e.type === "intern" ? "30" : "44" }
            : {}),
        },
      })),
    })),
  };
}
export function validateRecord(
  p: PersonRecord,
  state: Registry,
  org: string,
): string {
  if (p.organizationId !== org)
    return "Cadastro indisponível nesta organização.";
  if (p.name.trim().length < 3) return "Informe o nome completo.";
  const cpf = p.personal.cpf?.replace(/\D/g, "");
  if (cpf && cpf.length !== 11)
    return "Informe um CPF com 11 números ou deixe em branco.";
  if (
    cpf &&
    state.people.some(
      (x) => x.id !== p.id && x.personal.cpf?.replace(/\D/g, "") === cpf,
    )
  )
    return "Já existe um cadastro com este CPF. Complemente a ficha existente.";
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))
    return "Confira o e-mail informado.";
  for (const e of p.engagements) {
    if (
      !Object.hasOwn(types, e.type) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.start) ||
      !Number.isFinite(new Date(e.start).getTime()) ||
      new Date(e.start).toISOString().slice(0, 10) !== e.start ||
      (e.end &&
        (!Number.isFinite(new Date(e.end).getTime()) ||
          new Date(e.end).toISOString().slice(0, 10) !== e.end ||
          e.end < e.start))
    )
      return "Confira o início e o término dos contratos.";
    if (hasOverlap(p.engagements, e))
      return "Os contratos não podem ter períodos sobrepostos. Encerre o anterior antes de um novo ingresso.";
    if (!e.department || (e.type === "clt" && !e.position))
      return "Informe o setor e, para CLT, o cargo.";
    for (const key of ["amount", "hours"]) {
      if (
        e.terms[key] &&
        (!Number.isFinite(Number(e.terms[key])) || Number(e.terms[key]) < 0)
      )
        return "Informe valores e jornada iguais ou maiores que zero.";
    }
    let id = e.leaderId;
    const visited = new Set([p.id]);
    while (id) {
      if (visited.has(id))
        return "O supervisor não pode gerar uma hierarquia circular.";
      visited.add(id);
      const leader = state.people.find(
        (x) => x.id === id && x.organizationId === org,
      );
      if (!leader) return "Selecione um supervisor desta organização.";
      id = latest(leader)?.leaderId ?? "";
    }
  }
  const type = latest(p)?.type;
  for (const f of state.settings.fields.filter(
    (f) => f.active && f.required && type && f.contracts.includes(type),
  ))
    if (!p.custom[f.id]?.trim()) return `Preencha ${f.name}.`;
  return "";
}
export function emptyRecord(org: string): PersonRecord {
  const id = `person-${crypto.randomUUID()}`;
  return {
    id,
    organizationId: org,
    code: `YC-${id.slice(-6).toUpperCase()}`,
    name: "",
    displayName: "",
    email: "",
    phone: "",
    access: "none",
    photo: "",
    personal: {},
    contact: {},
    bank: {},
    custom: {},
    documents: [],
    invoiceConfig: { day: 10, offset: 1, deadlines: {} },
    history: [],
    engagements: [
      {
        id: crypto.randomUUID(),
        type: "clt",
        start: today(),
        position: "",
        department: "",
        unit: "",
        leader: "",
        leaderId: "",
        detail: "",
        terms: {},
      },
    ],
    snapshots: [],
    source: { professionalId: id },
  };
}
