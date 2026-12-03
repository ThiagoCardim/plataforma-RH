import { current, type Registry } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import type { Person, Scope } from "./model";
export function homePeople(
  registry: Registry,
  ctx: DocumentsContext,
  scope: Scope,
): Person[] {
  const entries = registry.people.filter((p) => p.organizationId === scope.org);
  // The same synthetic own record used by Meu Espaço. Never maps another real account.
  const own =
    entries.find((p) => p.id === ctx.ownPersonId) ??
    (ctx.mode === "self"
      ? entries.find((p) => current(p)?.type === ctx.contract)
      : undefined);
  const mapped = entries.flatMap((p) => {
    const e = current(p);
    if (!e) return [];
    const self = p === own;
    return [
      {
        id: self ? ctx.ownPersonId : p.id,
        user: self ? scope.user : `demo-account:${p.id}`,
        org: scope.org,
        name: self && ctx.mode === "self" ? scope.name : p.name,
        sector: e.department,
        contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
          e.type
        ],
        leader: e.leaderId ? `demo-account:${e.leaderId}` : "",
        leaderName: e.leader,
        isLeader:
          entries.some((x) => current(x)?.leaderId === p.id) ||
          (self && scope.mode === "leader"),
      },
    ];
  });
  if (scope.mode === "leader") {
    return mapped.map((p) =>
      p.leader === `demo-account:${own?.id}` ? { ...p, leader: scope.user } : p,
    );
  }
  return mapped;
}
