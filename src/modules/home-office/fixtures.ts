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
  people.slice(0, 6).forEach((p, i) => {
    const date = shift(today, [0, 0, -1, -2, 2, 3][i]);
    const period = i % 2 ? ("Manhã" as const) : ("Dia completo" as const);
    const id = `demo-request-${i}`;
    s.exceptions.push({
      id,
      person: p.id,
      date,
      period,
      status: i === 5 ? "Pendente" : "Autorizado",
      reason: "Necessidade pontual demonstrativa.",
      rule: "",
      requiresReport: true,
      by: p.user,
      at: shift(date, -1) + "T12:00:00Z",
      source: "Sinalização",
      approvedBy: i === 5 ? undefined : "demo-rh",
      approvedName: i === 5 ? undefined : "RH demonstrativo",
    });
    if (i === 2) {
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
  return project(s, scope);
}
