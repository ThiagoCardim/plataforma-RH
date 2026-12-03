import type { SimulationView } from "../profile-simulation/model";
import { simulationHomeContext } from "../home-office/simulation-scope";
import type { Scope } from "../career/model";
export function simulationMonthlyContext(v: SimulationView) {
  const home = simulationHomeContext(v);
  const scope: Scope = {
    ...v.scope,
    user: home.scope.user,
    name: home.scope.name,
  };
  return {
    scope,
    context: {
      people: home.peopleContext,
      sharedKey: `performance-monthly-v1:${home.scope.sandboxKey}`,
    },
  };
}
