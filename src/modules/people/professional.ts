import type { ContractType } from "./model";
import type { Contract } from "./registry";
export const bankLabels: Record<string, string> = {
  bank: "Banco",
  branch: "Agência",
  account: "Conta",
  type: "Tipo de conta",
};
export const bankLabelsFor = (type: ContractType): Record<string, string> =>
  type === "clt"
    ? bankLabels
    : {
        bank: "Banco",
        pixType: "Tipo de chave Pix",
        pix: "Chave Pix",
        holder: "Nome do recebedor",
      };
export const pixOptionsFor = (type: ContractType) => [
  "CPF",
  ...(type === "pj" ? ["CNPJ"] : []),
  "E-mail",
  "Telefone",
  "Chave aleatória",
];
export const experienceOptions = [
  "Dois períodos de 45 dias",
  "Um período de 90 dias",
  "Um período de 45 dias",
  "Sem experiência",
  "Personalizado",
];
export function addDays(date: string, days: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const d = new Date(date + "T12:00:00Z");
  if (!Number.isFinite(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function initialInternEnd(date: string) {
  if (!date) return "";
  const d = new Date(date + "T12:00:00Z");
  if (!Number.isFinite(d.getTime())) return "";
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
export function changeStart(e: Contract, start: string): Contract {
  const next = { ...e, start };
  if (e.type === "intern") next.end = initialInternEnd(start);
  if (e.type === "clt")
    return changeExperience(next, e.terms.experiencePlan ?? "Sem experiência");
  return next;
}
export function changeExperience(e: Contract, plan: string): Contract {
  const days =
    plan === "Um período de 90 dias"
      ? 90
      : plan === "Dois períodos de 45 dias" || plan === "Um período de 45 dias"
        ? 45
        : 0;
  return {
    ...e,
    terms: {
      ...e.terms,
      experiencePlan: plan,
      probationEnd: days ? addDays(e.start, days - 1) : "",
      extensionEnd:
        plan === "Dois períodos de 45 dias" ? addDays(e.start, 89) : "",
    },
  };
}
export function professionalItems(e: Contract): [string, string | undefined][] {
  const base: [string, string | undefined][] = [
    ["Data de entrada", e.start],
    ["Setor", e.department],
    ["Supervisor", e.leader],
  ];
  if (e.type === "clt")
    base.push(
      ["Cargo", e.position],
      ["CTPS", e.terms.ctps],
      ["PIS/PASEP", e.terms.pis],
      ["Modalidade contratual", e.terms.mode],
      ["Contrato de experiência", e.terms.experiencePlan],
      ["Término da experiência", e.terms.probationEnd],
      ["Prorrogação prevista (não efetivada)", e.terms.extensionEnd],
    );
  if (e.type === "intern")
    base.push(
      ["Instituição de ensino", e.terms.school],
      ["Curso", e.terms.course],
      ["Semestre", e.terms.semester],
      ["Jornada semanal", e.terms.hours ? e.terms.hours + "h" : undefined],
      ["Data de término do estágio", e.end],
    );
  if (e.type === "pj") base.push(["CNPJ", e.terms.cnpj]);
  if (e.type !== "pj" && e.terms.careerLevel) {
    base.push(
      ["Nível de carreira", e.terms.careerLevel],
      [
        "Carreira",
        e.terms.careerPath === "leadership" ? "Liderança" : "Técnica",
      ],
      [
        e.type === "intern"
          ? "Bolsa-auxílio demonstrativa"
          : "Salário demonstrativo",
        e.terms.amount
          ? Number(e.terms.amount).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })
          : undefined,
      ],
    );
  }
  base.push(["Observações", e.detail]);
  return base;
}
