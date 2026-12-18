import type { SimulationView } from "../profile-simulation/model";
import { simulationHomeContext } from "../home-office/simulation-scope";
import { initialRegistry, current } from "../people/registry";
import type { Scope } from "../career/model";
export function simulationAcademyContext(v: SimulationView) {
  const home = simulationHomeContext(v),
    registry = initialRegistry(v.scope.org),
    type =
      v.contract === "PJ" ? "pj" : v.contract === "Estágio" ? "intern" : "clt",
    person =
      home.scope.personId ??
      registry.people.find((p) => current(p)?.type === type)?.id;
  const scope: Scope = {
    ...v.scope,
    user: person ? `demo-account:${person}` : home.scope.user,
    name: registry.people.find((p) => p.id === person)?.name ?? home.scope.name,
  };
  const seed = registry.people.find(
    (p) =>
      current(p)?.type === "clt" &&
      !registry.people.some((x) => current(x)?.leaderId === p.id),
  )!;
  return {
    scope,
    seedScope: {
      ...scope,
      user: `demo-account:${seed.id}`,
      name: seed.name,
      rh: true,
      director: false,
      leader: false,
      contract: "CLT" as const,
    },
    sharedKey: `academy-v1:${home.scope.sandboxKey}`,
    peopleContext: home.peopleContext,
  };
}
