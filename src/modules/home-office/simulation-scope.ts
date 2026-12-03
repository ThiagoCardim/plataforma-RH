import type { SimulationView } from "../profile-simulation/model";
import { simulatedDocumentsContext } from "../people/document-scope";
import { current, initialRegistry } from "../people/registry";
import type { Scope } from "./model";
/** One fictitious scenario per authenticated tester, organization and selected sector.
 * It cannot authorize server requests. Canonical people/supervisors come from Colaboradores. */
export function simulationHomeContext(v: SimulationView) {
  const prefix = v.key.slice(
    0,
    -`${v.persona}:${v.contract}:${v.sector}`.length,
  );
  const directoryView = {
    ...v,
    key: prefix + `rh:CLT:${v.sector}`,
    persona: "rh" as const,
    contract: "CLT" as const,
  };
  const peopleContext = simulatedDocumentsContext(directoryView);
  const registry = initialRegistry(v.scope.org),
    type =
      v.contract === "PJ" ? "pj" : v.contract === "Estágio" ? "intern" : "clt";
  const mode: Scope["mode"] = v.scope.rh
    ? "rh"
    : v.scope.director
      ? "director"
      : v.scope.leader
        ? "leader"
        : "professional";
  const candidates = registry.people.filter((p) => current(p));
  const leader = (p: (typeof candidates)[number]) =>
    candidates.some((x) => current(x)?.leaderId === p.id);
  const own =
    mode === "leader"
      ? candidates.find((p) => current(p)?.type === type && leader(p))
      : mode === "professional"
        ? candidates.find((p) => current(p)?.type === type && !leader(p))
        : candidates.filter((p) => current(p)?.type === "clt" && !leader(p))[
            mode === "rh" ? 1 : 2
          ];
  const scope: Scope = {
    org: v.scope.org,
    user: own ? `demo-account:${own.id}` : v.scope.user,
    name: own?.name ?? v.scope.name,
    mode,
    key: "home-office-v1:" + v.key,
    sandboxKey: `home-office-scenario-v1:${v.scope.org}:${v.sector}`,
    personId: own?.id,
  };
  return { scope, peopleContext };
}
