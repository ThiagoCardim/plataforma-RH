import type { CareerState, CareerRole } from "./model";
import type { Settings, Registry, Setting } from "../people/registry";
export const employeePosition = (p: Setting) =>
  p.active &&
  p.contracts.some((c) => c === "clt" || c === "intern") &&
  !["pj", "estágio"].includes(p.name.trim().toLocaleLowerCase("pt-BR"));
export type CareerCatalog = Settings & {
  placements: { sector: string; position: string }[];
};
export function sharedCareerCatalog(registry: Registry): CareerCatalog {
  return {
    ...registry.settings,
    placements: registry.people.flatMap((p) =>
      p.engagements
        .filter((e) => e.type === "clt")
        .map((e) => ({ sector: e.department, position: e.position })),
    ),
  };
}
/** References the local People catalog, preserving legacy identities and history. */
export function careerCatalog(
  state: CareerState,
  settings: CareerCatalog,
): CareerState {
  const sectors = [...state.sectors];
  const roles = [...state.roles];
  for (const setting of settings.sectors) {
    let sector = sectors.find(
      (s) =>
        s.catalogId === setting.id || (!s.catalogId && s.name === setting.name),
    );
    if (!sector) {
      sector = {
        id: `people-sector:${setting.id}`,
        catalogId: setting.id,
        name: setting.name,
        intro: "",
      };
      sectors.push(sector);
    } else {
      const i = sectors.indexOf(sector);
      sector = { ...sector, catalogId: setting.id, name: setting.name };
      sectors[i] = sector;
    }
    for (const hours of [4, 6] as const) {
      const id = `intern:${sector.id}:${hours}`;
      if (!roles.some((r) => r.id === id))
        roles.push({
          id,
          sector: sector.id,
          title: `Estágio · ${hours}h`,
          contract: "Estágio",
          dailyHours: hours,
          level: 1,
          levelName: "Estágio",
          branch: "Base",
          responsibilities: ["Atividades acompanhadas pelo supervisor."],
          requirements: ["Matrícula e condições de estágio a definir pelo RH."],
          competencies: [
            {
              name: "Aprendizado",
              description: "Desenvolvimento acompanhado.",
            },
          ],
          published: true,
        });
    }
  }
  for (const placement of settings.placements) {
    const sector = sectors.find(
      (s) => s.name === placement.sector && s.catalogId,
    );
    const position = settings.positions.find(
      (p) => p.name === placement.position && employeePosition(p),
    );
    if (!sector || !position) continue;
    if (
      roles.some(
        (r) =>
          r.sector === sector.id &&
          (r.positionId === position.id || r.title === position.name),
      )
    )
      continue;
    roles.push({
      id: `position:${sector.id}:${position.id}`,
      sector: sector.id,
      positionId: position.id,
      title: position.name,
      contract: "CLT",
      level: 2,
      levelName: "Cargo",
      branch: "Base",
      responsibilities: ["A definir pelo RH."],
      requirements: ["A definir pelo RH."],
      competencies: [{ name: "A definir", description: "A definir pelo RH." }],
      published: false,
    });
  }
  for (let i = 0; i < roles.length; i++) {
    const r = roles[i];
    const position = settings.positions.find(
      (p) => p.id === r.positionId || (!r.positionId && p.name === r.title),
    );
    if (position)
      roles[i] = { ...r, positionId: position.id, title: position.name };
  }
  return { ...state, sectors, roles };
}
export function availableRole(r: CareerRole, settings: Settings) {
  return (
    !r.removed &&
    (r.contract === "Estágio" ||
      settings.positions.some(
        (p) => p.id === r.positionId && employeePosition(p),
      ))
  );
}
