import { initialRegistry, current, type Registry } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import type { Person, Scope } from "./model";
export function homePeople(
  registry: Registry,
  ctx: DocumentsContext,
  scope: Scope,
): Person[] {
  if (scope.sandboxKey)
    return registry.people
      .filter((p) => p.organizationId === scope.org)
      .flatMap((p) => {
        const e = current(p);
        if (!e) return [];
        return [
          {
            id: p.id,
            user: `demo-account:${p.id}`,
            org: scope.org,
            name: p.name,
            sector: e.department,
            contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
              e.type
            ],
            leader: e.leaderId ? `demo-account:${e.leaderId}` : "",
            leaderName: e.leader,
            isLeader: registry.people.some(
              (x) => current(x)?.leaderId === p.id,
            ),
          },
        ];
      });
  const seed = initialRegistry(scope.org);
  const entries = (
    ctx.mode === "self"
      ? [
          ...registry.people,
          ...seed.people.filter(
            (p) => !registry.people.some((x) => x.id === p.id),
          ),
        ]
      : registry.people
  ).filter((p) => p.organizationId === scope.org);
  const canonical = seed.people.find(
    (p) =>
      current(p)?.type === ctx.contract &&
      (scope.mode === "leader"
        ? seed.people.some((x) => current(x)?.leaderId === p.id)
        : scope.mode === "professional"
          ? !seed.people.some((x) => current(x)?.leaderId === p.id)
          : true),
  );

  // The same synthetic own record used by Meu Espaço. Never maps another real account.
  const own =
    entries.find((p) => p.id === ctx.ownPersonId) ??
    (ctx.mode === "self"
      ? (entries.find((p) => p.id === canonical?.id) ??
        entries.find((p) => current(p)?.type === ctx.contract))
      : undefined);
  const mapped = entries
    .filter(
      (p) =>
        p === own ||
        !(
          ctx.mode === "self" &&
          own?.id === ctx.ownPersonId &&
          p.id === canonical?.id
        ),
    )
    .flatMap((p) => {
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
      p.leader === `demo-account:${own?.id}` ||
      p.leader === `demo-account:${canonical?.id}`
        ? { ...p, leader: scope.user }
        : p,
    );
  }
  return mapped;
}
