import "server-only";
import type { SimulationView } from "./model";
import { demoCareer } from "../career/fixtures";
import { projection as careerProjection } from "../career/model";
import { demoPerformance } from "../performance/fixtures";
import { projection as performanceProjection } from "../performance/model";
import { demoPdi } from "../pdi/fixtures";
import { pdiProjection } from "../pdi/model";
import { demoHomeOffice } from "../home-office/fixtures";
import { project as homeProjection } from "../home-office/model";
import { demoOnboarding } from "../onboarding/fixtures";
import { demoOffboarding } from "../offboarding/fixtures";
import {
  project as journeyProjection,
  compose,
  defaultDuration,
  type Scope as JourneyScope,
} from "../onboarding/model";
export function simulationCareer(v: SimulationView) {
  const c = v.scope,
    s = demoCareer({ ...c, rh: true });
  s.people = s.people.map((p) =>
    p.user === c.user || (c.leader && p.leader === c.user)
      ? {
          ...p,
          name: p.user === c.user ? c.name : p.name,
          sector: v.sector,
          role:
            s.roles.find((r) => r.sector === v.sector && r.branch === "Base")
              ?.id ?? p.role,
        }
      : p,
  );
  return careerProjection(s, c);
}
export function simulationPerformance(v: SimulationView) {
  const c = v.scope,
    s = demoPerformance({ ...c, rh: true });
  s.people = s.people.map((p) =>
    p.user === c.user || (c.leader && p.leader === c.user)
      ? {
          ...p,
          name: p.user === c.user ? c.name : p.name,
          sector: v.sector,
          functionId:
            s.areas
              .find((a) => a.id === v.sector)
              ?.functions.find(
                (f) => c.contract !== "PJ" || f.id.includes("service"),
              )?.id ??
            s.areas.find((a) => a.id === v.sector)?.functions[0]?.id ??
            p.functionId,
        }
      : p,
  );
  return performanceProjection(s, c);
}
export function simulationPdi(v: SimulationView) {
  const c = v.scope,
    s = demoPdi({ ...c, rh: true });
  s.people = s.people.map((p) =>
    p.user === c.user || (c.leader && p.leader === c.user)
      ? { ...p, name: p.user === c.user ? c.name : p.name, sector: v.sector }
      : p,
  );
  return pdiProjection(s, c);
}
export function journeyScope(
  v: SimulationView,
  offboarding = false,
): JourneyScope {
  return {
    journey: offboarding ? "offboarding" : "onboarding",
    simulatedProfessionalOffboarding: true,
    sector: v.sectorLabel,
    user: v.scope.user,
    name: v.scope.name,
    mode:
      v.scope.rh || v.scope.director
        ? "rh"
        : v.scope.leader
          ? "leader"
          : "professional",
    key: (offboarding ? "offboarding-v1:" : "onboarding-v1:") + v.key,
  };
}
export function simulationJourney(v: SimulationView, offboarding = false) {
  const scope = journeyScope(v, offboarding),
    s = offboarding
      ? demoOffboarding({ ...scope, mode: "rh" })
      : demoOnboarding({ ...scope, mode: "rh" });
  s.processes = s.processes.map((p) => {
    const own = p.user === scope.user,
      team = v.scope.leader && p.leader === scope.user;
    if (!own && !team) return p;
    const contract = own ? v.contract : p.contract;
    return {
      ...p,
      ...(own
        ? compose(s.templates, contract, v.sectorLabel, p.job, p.termination)
        : {}),
      name: own ? v.scope.name : p.name,
      contract,
      sector: v.sectorLabel,
      duration: own ? defaultDuration(contract) : p.duration,
    };
  });
  if (offboarding && scope.mode === "professional") {
    s.processes = [
      {
        ...s.processes[0],
        user: scope.user,
        name: scope.name,
        contract: v.contract,
        sector: v.sectorLabel,
        termination: undefined,
        institutional: [],
        technical: [
          {
            id: "off-own-authorized",
            name: "Transferência de atividades",
            owner: "Profissional",
            public: true,
            days: 7,
            tasks: [
              {
                id: "off-own-task",
                title: "Registrar a transferência demonstrativa",
                required: true,
                done: false,
              },
            ],
            blocks: [
              {
                id: "off-own-text",
                kind: "Texto",
                text: "Registre apenas informações fictícias autorizadas.",
              },
            ],
            answers: {},
            checked: [],
          },
        ],
        sources: [],
      },
    ];
    s.events = [];
  }
  return journeyProjection(s, scope);
}
export function simulationHomeOffice(v: SimulationView) {
  const c = v.scope,
    scope = {
      org: c.org,
      user: c.user,
      name: c.name,
      mode:
        c.rh || c.director
          ? ("rh" as const)
          : c.leader
            ? ("leader" as const)
            : ("professional" as const),
      key: "home-office-v1:" + v.key,
    };
  const s = demoHomeOffice({ ...scope, mode: "rh" });
  s.people = s.people.map((p, i) => {
    const own = p.user === c.user,
      team = c.leader && i > 0 && i < 6;
    return own || team
      ? {
          ...p,
          name: own ? c.name : p.name,
          sector: v.sectorLabel,
          contract: own ? v.contract : p.contract,
          leader: team ? c.user : p.leader,
          leaderName: team ? c.name : p.leaderName,
        }
      : p;
  });
  return { scope, state: homeProjection(s, scope) };
}
