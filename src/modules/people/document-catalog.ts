import type { Setting } from "./registry";
export const documentCatalog: Setting[] = [
  ["identity", "RG", "personal"],
  ["cpf-doc", "CPF", "personal"],
  ["cnh", "CNH", "personal"],
  ["address", "Comprovante de endereço", "personal"],
  ["certidoes", "Certidões", "personal"],
  ["diploma", "Diploma", "academic"],
  ["school", "Declaração de matrícula", "academic"],
  ["certificates", "Certificados", "academic"],
  ["contract-demo", "Contratos", "contracts"],
  ["addendum", "Aditivos", "contracts"],
  ["internship-term", "Termo de compromisso de estágio", "contracts"],
  ["ctps", "CTPS", "professional"],
  ["pis-doc", "PIS/PASEP", "professional"],
  ["company", "Comprovante de CNPJ", "professional"],
  ["professional-register", "Registro profissional", "professional"],
  ["health-demo", "ASO", "health"],
  ["term-demo", "Termos", "terms"],
  ["declarations", "Declarações", "terms"],
  ["exit-doc", "Documentos de desligamento", "exit"],
  ["other-doc", "Outros", "other"],
].map(([id, name, categoryId]) => ({
  id,
  name,
  categoryId,
  active: true,
  contracts: ["clt", "intern", "pj"],
  admissionRequired: false,
  professionalVisible: categoryId !== "health",
  reminderDays: 30,
}));
export function extendDocumentCatalog(existing: Setting[]) {
  const oldNames: Record<string, string[]> = {
    identity: ["Documento de identificação"],
    school: ["Comprovante de matrícula"],
    company: ["Cartão CNPJ"],
    "term-demo": ["Termo demonstrativo"],
    "contract-demo": ["Contrato de prestação de serviços"],
    "health-demo": ["Atestado de saúde ocupacional"],
  };
  return [
    ...existing.map((t) => {
      const standard = documentCatalog.find((s) => s.id === t.id);
      return standard
        ? {
            ...t,
            contracts: [...standard.contracts],
            name: oldNames[t.id]?.includes(t.name) ? standard.name : t.name,
          }
        : t;
    }),
    ...documentCatalog
      .filter((t) => !existing.some((e) => e.id === t.id))
      .map((t) => ({ ...t, contracts: [...t.contracts] })),
  ];
}
