import type { NotificationItem } from "../notifications/model";
import type { Registry } from "./registry";
import {
  contractOf,
  documentSituation,
  documentToday,
  visibleDocument,
  restricted,
  deadlineFor,
  invoiceMonths,
  type DocumentScope,
} from "./document-model";
export const documentsEvent = "youcon:people-documents";
export function documentNotifications(
  state: Registry,
  scope: DocumentScope,
): NotificationItem[] {
  const at = documentToday();
  const out: NotificationItem[] = [];
  const manager = scope.mode === "management";
  for (const p of state.people.filter(
    (p) =>
      p.organizationId === scope.org && (manager || p.id === scope.ownPersonId),
  )) {
    const destination = manager ? "people-documents" : "own-documents";
    for (const d of p.documents.filter(
      (d) => !d.archivedAt && visibleDocument(d, p, state.settings, scope),
    )) {
      const situation = documentSituation(d);
      const sent = d.versions.at(-1);
      const add = (kind: string, title: string, message: string) =>
        out.push({
          id: `person-document:${p.id}:${d.id}:${kind}:${d.versions.length}:${d.expiresOn ?? ""}:${d.history.at(-1)?.at ?? ""}`,
          kind: "Atividades",
          title,
          message: manager ? `${p.name} · ${message}` : message,
          createdAt: d.history.at(-1)?.at ?? sent?.at ?? d.requestedAt,
          destination,
        });
      if (manager && d.status === "Em análise" && sent)
        add("review", "Documento aguardando conferência", d.name);
      if (situation === "Vencido") add("expired", "Documento vencido", d.name);
      else if (d.expiresOn && sent) {
        const days = Math.ceil(
          (Date.parse(d.expiresOn) - Date.parse(at)) / 86400000,
        );
        const before =
          state.settings.documents.find((t) => t.id === d.requirementId)
            ?.reminderDays ?? 30;
        if (days >= 0 && days <= before)
          add(
            "expiring",
            "Documento próximo do vencimento",
            `${d.name} · ${d.expiresOn.split("-").reverse().join("/")}`,
          );
      }
      if (!manager && d.status === "Correção solicitada")
        add(
          "correction",
          "Correção solicitada",
          `${d.name}: ${d.comment || "Consulte a solicitação do RH."}`,
        );
      if (!manager && !d.versions.length)
        add("request", "Documento solicitado", d.name);
    }
    if (contractOf(p) === "pj" && !restricted("invoices", state.settings))
      for (const year of [Number(at.slice(0, 4)) - 1, Number(at.slice(0, 4))])
        for (const month of invoiceMonths(p, year).filter(
          (m) => m <= at.slice(0, 7),
        )) {
          const docs = p.documents.filter(
            (d) =>
              d.categoryId === "invoices" &&
              d.competence === month &&
              !d.archivedAt &&
              visibleDocument(d, p, state.settings, scope) &&
              d.versions.length,
          );
          if (docs.length) continue;
          const due = deadlineFor(p, month);
          const late = due < at;
          out.push({
            id: `invoice-due:${p.id}:${month}:${due}:${late ? "late" : "pending"}`,
            kind: "Atividades",
            title: late ? "Nota fiscal atrasada" : "Nota fiscal pendente",
            message: `${manager ? p.name + " · " : ""}${month.split("-").reverse().join("/")} · Prazo ${due.split("-").reverse().join("/")}`,
            createdAt: `${month}-01T12:00:00Z`,
            destination,
          });
        }
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
