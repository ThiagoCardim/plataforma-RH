import type { Registry } from "../people/registry";
export type JourneyPerson = {
  id: string;
  name: string;
  contract: "CLT" | "Estágio" | "PJ";
  sector: string;
  job: string;
  leader: string;
  leaderName: string;
};
export function journeyPeople(state: Registry, org: string): JourneyPerson[] {
  return state.people
    .filter((p) => p.organizationId === org)
    .flatMap((p) => {
      const at = new Date().toISOString().slice(0, 10);
      const e =
        p.engagements.find((e) => e.start <= at && (!e.end || e.end >= at)) ??
        [...p.engagements]
          .sort((a, b) => a.start.localeCompare(b.start))
          .at(-1);
      return e
        ? [
            {
              id: p.id,
              name: p.name,
              contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
                e.type
              ],
              sector: e.department,
              job: e.position,
              leader: e.leaderId,
              leaderName: e.leader,
            },
          ]
        : [];
    });
}
