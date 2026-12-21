import type { SimulationView } from "../profile-simulation/model";
import { simulationHomeContext } from "../home-office/simulation-scope";
import { initialRegistry } from "../people/registry";
export function simulationCultureContext(v: SimulationView) {
  const h = simulationHomeContext(v),
    person = initialRegistry(v.scope.org).people.find(
      (p) => p.id === h.scope.personId,
    );
  const prefix = v.key.slice(
    0,
    -`${v.persona}:${v.contract}:${v.sector}`.length,
  );
  return {
    scope: {
      ...v.scope,
      user: person ? `demo-account:${person.id}` : v.scope.user,
      name: person?.name ?? v.scope.name,
    },
    context: h.peopleContext,
    sharedKey: `culture-hub-v1:${prefix}:${v.sector}`,
  };
}
