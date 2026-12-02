import { extendDocumentCatalog } from "./document-catalog";
import type { Attachment } from "../documents/model";
import type { ContractType } from "./model";
import type { Registry, Setting, PersonRecord } from "./registry";
export type DocumentState =
  "Pendente" | "Em análise" | "Aprovado" | "Correção solicitada";
export type DocumentCategory = Setting & { restricted?: boolean };
export type PersonnelDocument = {
  id: string;
  name: string;
  categoryId: string;
  requirementId?: string;
  contracts: ContractType[];
  visible: boolean;
  expiresOn?: string;
  status: DocumentState;
  competence?: string;
  requestedAt: string;
  archivedAt?: string;
  removedAt?: string;
  comment?: string;
  versions: {
    file: Attachment;
    at: string;
    author: string;
    source: "professional" | "hr";
  }[];
  history: { at: string; author: string; action: string; details: string }[];
};
export type DocumentScope = {
  mode: "management" | "self";
  org: string;
  author: string;
  ownPersonId: string;
  key: string;
};
export const documentCategories: DocumentCategory[] = [
  ["personal", "Documentos pessoais"],
  ["academic", "Formação acadêmica"],
  ["contracts", "Contratos e aditivos"],
  ["professional", "Documentos profissionais"],
  ["health", "Saúde ocupacional"],
  ["invoices", "Notas fiscais"],
  ["terms", "Termos e declarações"],
  ["exit", "Documentos de desligamento"],
  ["other", "Outros documentos"],
].map(([id, name]) => ({
  id,
  name,
  active: true,
  restricted: id === "health",
  contracts: id === "invoices" ? ["pj"] : ["clt", "intern", "pj"],
}));
export const documentToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const contractOf = (p: PersonRecord): ContractType =>
  p.engagements.find(
    (e) => e.start <= documentToday() && (!e.end || e.end >= documentToday()),
  )?.type ??
  p.engagements.at(-1)?.type ??
  "clt";
export const restricted = (categoryId: string, s: Registry["settings"]) =>
  categoryId === "health" ||
  !!s.categories.find((c) => c.id === categoryId)?.restricted;
export const applicable = (d: PersonnelDocument, p: PersonRecord) =>
  d.contracts.includes(contractOf(p));
export const visibleDocument = (
  d: PersonnelDocument,
  p: PersonRecord,
  s: Registry["settings"],
  scope: DocumentScope,
) =>
  applicable(d, p) &&
  !restricted(d.categoryId, s) &&
  (scope.mode === "management" ||
    (p.id === scope.ownPersonId &&
      d.visible &&
      s.documents.find((t) => t.id === d.requirementId)?.professionalVisible !==
        false));
export const documentSituation = (
  d: PersonnelDocument,
  at = documentToday(),
) =>
  !d.versions.length
    ? "Pendente"
    : d.expiresOn && d.expiresOn < at
      ? "Vencido"
      : d.status;
export function deadlineFor(p: PersonRecord, month: string) {
  if (p.invoiceConfig.deadlines[month]) return p.invoiceConfig.deadlines[month];
  const [y, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + p.invoiceConfig.offset, 1));
  const end = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(p.invoiceConfig.day, end));
  return date.toISOString().slice(0, 10);
}
export function invoiceMonths(p: PersonRecord, year: number) {
  return Array.from(
    { length: 12 },
    (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`,
  ).filter((month) =>
    p.engagements.some(
      (e) =>
        e.type === "pj" &&
        e.start <= `${month}-31` &&
        (!e.end || e.end >= `${month}-01`),
    ),
  );
}
export function pendingDocument(
  type: Setting,
  at = new Date().toISOString(),
): PersonnelDocument {
  return {
    id: crypto.randomUUID(),
    name: type.name,
    categoryId: type.categoryId ?? "other",
    requirementId: type.id,
    contracts: [...type.contracts],
    visible: type.professionalVisible ?? true,
    status: "Pendente",
    requestedAt: at,
    versions: [],
    history: [],
  };
}
export function upgradeDocuments(v: Registry): Registry {
  if ((v.documentCatalogVersion ?? 0) < 2) {
    v = {
      ...v,
      documentCatalogVersion: 2,
      settingsHistory: [
        ...(v.settingsHistory ?? []),
        {
          at: new Date().toISOString(),
          author: "Atualização demonstrativa dos tipos",
          settings: structuredClone(v.settings),
        },
      ],
      settings: {
        ...v.settings,
        documents: extendDocumentCatalog(v.settings.documents),
        categories: (v.settings.categories ?? documentCategories).map((c) =>
          documentCategories.some((d) => d.id === c.id) && c.id !== "invoices"
            ? { ...c, contracts: ["clt", "intern", "pj"] }
            : c,
        ),
      },
    };
  }
  const defaults = documentCategories.map((c) => ({
    ...c,
    contracts: [...c.contracts],
  }));
  return {
    ...v,
    settings: {
      ...v.settings,
      categories: v.settings.categories ?? defaults,
      documents: v.settings.documents.map((t) => ({
        ...t,
        categoryId:
          t.categoryId ??
          (t.id === "identity"
            ? "personal"
            : t.id === "school"
              ? "academic"
              : t.id === "company"
                ? "professional"
                : "other"),
        professionalVisible: t.professionalVisible ?? true,
        admissionRequired: t.admissionRequired ?? false,
        reminderDays: t.reminderDays ?? 30,
      })),
    },
    people: v.people.map((p) => ({
      ...p,
      invoiceConfig: p.invoiceConfig ?? { day: 10, offset: 1, deadlines: {} },
      documents: p.documents.map((d) => ({
        ...d,
        categoryId:
          d.categoryId ??
          (d.requirementId === "identity"
            ? "personal"
            : d.requirementId === "school"
              ? "academic"
              : "other"),
        contracts: d.contracts ?? [contractOf(p)],
        visible: d.visible ?? true,
        status: d.status ?? (d.versions.length ? "Em análise" : "Pendente"),
        requestedAt:
          d.requestedAt ?? d.versions[0]?.at ?? new Date().toISOString(),
        history: d.history ?? [],
        versions: d.versions.map((f) => ({ ...f, source: f.source ?? "hr" })),
      })),
    })),
  };
}
export type DocumentAction =
  | { kind: "request"; typeId: string }
  | {
      kind: "create";
      name: string;
      categoryId: string;
      competence?: string;
      typeId?: string;
      file?: Attachment;
    }
  | { kind: "upload"; id: string; file: Attachment }
  | {
      kind: "edit";
      id: string;
      name: string;
      categoryId: string;
      expiresOn: string;
      visible: boolean;
    }
  | {
      kind: "review";
      id: string;
      status: "Aprovado" | "Correção solicitada";
      comment: string;
    }
  | { kind: "archive"; id: string }
  | { kind: "remove"; id: string }
  | {
      kind: "invoice-config";
      day: number;
      offset: number;
      month?: string;
      deadline?: string;
    };
export function documentChange(
  p: PersonRecord,
  s: Registry["settings"],
  scope: DocumentScope,
  action: DocumentAction,
): { person: PersonRecord } | { error: string } {
  if (
    p.organizationId !== scope.org ||
    (scope.mode === "self" && p.id !== scope.ownPersonId)
  )
    return { error: "Documento indisponível." };
  const manager = scope.mode === "management";
  const at = new Date().toISOString();
  const type = contractOf(p);
  if ((action.kind === "upload" || action.kind === "create") && action.file) {
    const f = action.file;
    if (
      !(
        f.url.startsWith("blob:") ||
        f.url === "/demo/people/documento-ficticio.pdf"
      ) ||
      f.size > 10 * 1024 * 1024 ||
      f.size < 0 ||
      !f.name.trim()
    )
      return { error: "Use um arquivo fictício local de até 10 MB." };
  }
  if (action.kind === "invoice-config") {
    if (
      !manager ||
      type !== "pj" ||
      !Number.isInteger(action.day) ||
      action.day < 1 ||
      action.day > 31 ||
      ![0, 1].includes(action.offset)
    )
      return { error: "Confira o prazo de envio." };
    if (
      action.deadline &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(action.deadline) ||
        !Number.isFinite(Date.parse(action.deadline)))
    )
      return { error: "Informe um prazo válido." };
    return {
      person: {
        ...p,
        invoiceConfig: {
          day: action.day,
          offset: action.offset,
          deadlines: {
            ...p.invoiceConfig.deadlines,
            ...(action.month ? { [action.month]: action.deadline ?? "" } : {}),
          },
        },
      },
    };
  }
  if (action.kind === "create" || action.kind === "request") {
    const t = s.documents.find(
      (t) =>
        t.id === (action.kind === "request" ? action.typeId : action.typeId),
    );
    if (action.kind === "request" && !manager)
      return {
        error: "Somente o RH e a Diretoria podem solicitar documentos.",
      };
    if (
      action.kind === "request" &&
      (!t || !t.active || !t.contracts.includes(type))
    )
      return { error: "Selecione um documento aplicável ao vínculo." };
    const categoryId =
      action.kind === "request"
        ? (t!.categoryId ?? "other")
        : action.categoryId;
    const c = s.categories.find(
      (c) => c.id === categoryId && c.active && c.contracts.includes(type),
    );
    if (!c || restricted(categoryId, s))
      return { error: "Categoria indisponível para este acesso." };
    if (
      !manager &&
      categoryId !== "invoices" &&
      (!t ||
        !t.active ||
        !t.professionalVisible ||
        t.categoryId !== categoryId ||
        !t.contracts.includes(type))
    )
      return { error: "Selecione um tipo de documento autorizado." };
    if (
      categoryId === "invoices" &&
      (type !== "pj" ||
        action.kind !== "create" ||
        !/^\d{4}-\d{2}$/.test(action.competence ?? "") ||
        !invoiceMonths(p, Number(action.competence!.slice(0, 4))).includes(
          action.competence!,
        ))
    )
      return { error: "Selecione uma competência válida do contrato PJ." };
    if (action.kind === "create" && !action.name.trim())
      return { error: "Informe o nome do documento." };
    const duplicate =
      t &&
      p.documents.some(
        (d) => !d.archivedAt && d.requirementId === t.id && applicable(d, p),
      );
    if (action.kind === "request" && duplicate)
      return {
        error:
          "Este documento já foi solicitado. Use Solicitar correção para pedir uma nova versão.",
      };
    const doc: PersonnelDocument = t
      ? pendingDocument(t, at)
      : {
          id: crypto.randomUUID(),
          name: action.kind === "create" ? action.name.trim() : "Documento",
          categoryId,
          contracts: [type],
          visible: true,
          status: "Pendente",
          requestedAt: at,
          versions: [],
          history: [],
        };
    if (action.kind === "create") {
      doc.name = manager ? action.name.trim() : (t?.name ?? action.name.trim());
      doc.categoryId = categoryId;
      doc.competence = action.competence;
      if (action.file) {
        if (t?.validityDays)
          doc.expiresOn = new Date(Date.now() + t.validityDays * 86400000)
            .toISOString()
            .slice(0, 10);
        doc.versions = [
          {
            file: action.file,
            at,
            author: scope.author,
            source: manager ? "hr" : "professional",
          },
        ];
        doc.status = "Em análise";
      }
    }
    doc.history = [
      {
        at,
        author: scope.author,
        action:
          action.kind === "request"
            ? "Documento solicitado"
            : doc.versions.length
              ? "Arquivo enviado"
              : "Documento adicionado",
        details: doc.name,
      },
    ];
    return { person: { ...p, documents: [...p.documents, doc] } };
  }
  const d = p.documents.find((d) => d.id === action.id);
  if (!d || !visibleDocument(d, p, s, scope) || d.archivedAt)
    return { error: "Documento indisponível para este acesso." };
  let changed = { ...d };
  let title = "";
  let details = "";
  if (action.kind === "upload") {
    changed = {
      ...d,
      status: "Em análise",
      comment: undefined,
      versions: [
        ...d.versions,
        {
          file: action.file,
          at,
          author: scope.author,
          source: manager ? "hr" : "professional",
        },
      ],
    };
    title = "Arquivo enviado";
    details = `Versão ${changed.versions.length}`;
    const config = s.documents.find((t) => t.id === d.requirementId);
    if (config?.validityDays && !changed.expiresOn) {
      changed.expiresOn = new Date(Date.now() + config.validityDays * 86400000)
        .toISOString()
        .slice(0, 10);
    }
  } else if (action.kind === "remove") {
    if (
      !manager &&
      (d.status === "Aprovado" || d.versions.at(-1)?.source !== "professional")
    )
      return { error: "Este documento só pode ser removido pelo RH." };
    changed.removedAt = at;
    changed.archivedAt = at;
    title = "Documento removido";
  } else if (!manager)
    return { error: "Esta ação é exclusiva do RH e da Diretoria." };
  else if (action.kind === "archive") {
    changed.archivedAt = at;
    title = "Documento arquivado";
  } else if (action.kind === "review") {
    if (!d.versions.length)
      return { error: "Aguarde o envio do arquivo para conferir." };
    if (action.status === "Correção solicitada" && !action.comment.trim())
      return { error: "Explique o que precisa ser corrigido." };
    changed.status = action.status;
    changed.comment = action.comment.trim();
    title = action.status;
    details = `Versão ${d.versions.length} · ${action.comment.trim()}`;
  } else if (action.kind === "edit") {
    const c = s.categories.find(
      (c) =>
        c.id === action.categoryId && c.active && c.contracts.includes(type),
    );
    if (
      !action.name.trim() ||
      !c ||
      restricted(c.id, s) ||
      (d.categoryId === "invoices") !== (c.id === "invoices")
    )
      return { error: "Confira o nome e a categoria do documento." };
    if (
      action.expiresOn &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(action.expiresOn) ||
        !Number.isFinite(Date.parse(action.expiresOn)))
    )
      return { error: "Informe uma validade válida." };
    changed = {
      ...d,
      name: action.name.trim(),
      categoryId: c.id,
      expiresOn: action.expiresOn,
      visible: action.visible,
    };
    title = "Informações editadas";
    details = `${d.name} → ${changed.name}; categoria ${d.categoryId} → ${changed.categoryId}; validade ${d.expiresOn || "Sem validade"} → ${changed.expiresOn || "Sem validade"}; visibilidade ${d.visible ? "Sim" : "Não"} → ${changed.visible ? "Sim" : "Não"}`;
  }
  changed.history = [
    ...d.history,
    { at, author: scope.author, action: title, details },
  ];
  return {
    person: {
      ...p,
      documents: p.documents.map((x) => (x.id === d.id ? changed : x)),
    },
  };
}
