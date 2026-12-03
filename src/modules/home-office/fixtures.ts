import "server-only";
import type { DocumentsContext } from "../people/document-scope";
import { initialRegistry } from "../people/registry";
import { homePeople } from "./directory";
import {
  day,
  shift,
  blank,
  key,
  project,
  type Scope,
  type State,
} from "./model";
export function demoHomeOffice(
  scope: Scope,
  now = new Date(),
  context?: DocumentsContext,
): State {
  const today = day(now);
  const registry = initialRegistry(scope.org);
  const people = homePeople(
    registry,
    context ?? {
      org: scope.org,
      author: scope.name,
      mode: "management",
      ownPersonId: "demo-1",
      contract: "clt",
      key: "",
      storageKey: "",
    },
    scope,
  );
  const s: State = {
    version: 1,
    cutoff: today,
    org: scope.org,
    people,
    agreements: [],
    exceptions: [],
    reports: [],
    rules: [],
    events: [],
  };
  people.forEach((p, i) => {
    const date = shift(today, -1);
    const period = i % 2 ? ("Manhã" as const) : ("Dia completo" as const);
    const id = `home-v3-report-${p.id}`;
    s.exceptions.push({
      id,
      person: p.id,
      date,
      period,
      status: "Autorizado",
      reason: "Necessidade pontual demonstrativa.",
      rule: "",
      requiresReport: true,
      by: p.user,
      at: shift(date, -1) + "T12:00:00Z",
      source: "Sinalização",
      approvedBy: "demo-rh",
      approvedName: "RH demonstrativo",
    });
    if (true) {
      const payload = blank(period);
      payload.activities = payload.activities.map((a) => ({
        ...a,
        project: "Projeto demonstrativo",
        work: "Revisei o material da entrega.",
        result: "Revisão concluída.",
      }));
      s.reports.push({
        id: key(p.id, date),
        occurrence: {
          person: p.id,
          date,
          period,
          status: "Autorizado",
          source: "Sinalização",
          sourceId: id,
          rule: "",
          requiresReport: true,
        },
        draft: payload,
        original: {
          payload,
          at: date + "T18:00:00-03:00",
          by: p.user,
          name: p.name,
        },
        review: "leader",
        notes: [],
      });
    }
  });
  people.forEach((p, i) => {
    const date = shift(today, i < 4 ? 0 : 2);
    s.exceptions.push({
      id: `home-v3-request-${p.id}`,
      person: p.id,
      date,
      period: i % 2 ? "Manhã" : "Dia completo",
      status: i < 4 ? "Autorizado" : "Pendente",
      reason: "Solicitação demonstrativa para atividade remota.",
      rule: "",
      requiresReport: true,
      by: p.user,
      at: today + "T09:00:00-03:00",
      source: "Sinalização",
      ...(i < 4
        ? {
            approvedBy: "demo-rh",
            approvedName: "RH demonstrativo",
            approvedAt: today + "T10:00:00-03:00",
            decisionNote: "Autorizado para a data solicitada.",
          }
        : {}),
    });
  });
  if (scope.sandboxKey) {
    // Leave today's CLT and leadership slots available for a complete manual journey.
    s.exceptions = s.exceptions.filter(
      (e) => !(e.date === today && ["demo-1", "demo-4"].includes(e.person)),
    );
    return s;
  }
  return project(s, scope);
}
