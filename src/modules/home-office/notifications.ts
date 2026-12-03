import {
  day,
  reportRows,
  canReview,
  activeReport,
  type State,
  type Scope,
} from "./model";
import type { NotificationItem } from "../notifications/model";
export function homeNotifications(
  s: State,
  scope: Scope,
  now: Date,
): NotificationItem[] {
  const items: NotificationItem[] = [];
  const add = (id: string, title: string, message: string, at: string) =>
    items.push({
      id: "home:" + id,
      kind: "Atividades",
      title,
      message,
      createdAt: at,
      destination: "home-office",
    });
  for (const e of s.exceptions) {
    const p = s.people.find((p) => p.id === e.person);
    if (!p) continue;
    if (scope.mode === "rh" && e.status === "Pendente")
      add(
        e.id,
        "Nova solicitação de Home Office",
        `${p.name} · ${e.date}`,
        e.at,
      );
    if (p.user === scope.user && e.approvedAt)
      add(
        e.id + e.status,
        e.status === "Autorizado"
          ? "Home Office aprovado"
          : e.status === "Recusada"
            ? "Home Office recusado"
            : "Home Office cancelado",
        `${e.date} · ${e.period}${e.decisionNote ? " · " + e.decisionNote : ""}`,
        e.approvedAt,
      );
  }
  for (const { o, r, active } of reportRows(s, day(now), day(now))) {
    const p = s.people.find((p) => p.id === o.person);
    if (active && p?.user === scope.user && !r?.original)
      add(
        o.sourceId + o.date,
        "Envie seu relatório de Home Office",
        "Prazo de hoje: 23h59, no horário de Brasília.",
        o.date + "T09:00:00-03:00",
      );
  }
  for (const r of s.reports) {
    const p = s.people.find((p) => p.id === r.occurrence.person);
    if (!p) continue;
    if (activeReport(s, r) && canReview(scope, p, r))
      add(
        r.id + "review" + r.notes.length,
        "Relatório disponível para validação",
        `${p.name} · ${r.occurrence.date}`,
        r.notes.at(-1)?.at ?? r.original!.at,
      );
    const note = r.notes.at(-1);
    if (
      p.user === scope.user &&
      note &&
      (r.clarification || r.review === "validated" || r.review === "rejected")
    )
      add(
        note.id,
        r.clarification
          ? "Ajustes solicitados no relatório"
          : r.review === "rejected"
            ? "Relatório recusado"
            : "Relatório validado",
        note.text,
        note.at,
      );
  }
  return items;
}
