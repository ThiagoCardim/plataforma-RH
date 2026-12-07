import { admin, assert, dateNow, type Scope } from "../career/model";
import { current, type Registry } from "../people/registry";
import {
  eligible,
  type PerformanceState,
  type Award,
  type Member,
} from "./model";
export type HallState = PerformanceState & {
  hallDeleted?: string[];
  hallImports?: string[];
};
export function prepareHall(s: HallState, r: Registry, c: Scope): HallState {
  assert(s.org === c.org, "Organização não autorizada.");
  const canonical: Member[] = r.people
    .filter((p) => p.organizationId === c.org && current(p))
    .map((p) => {
      const e = current(p)!;
      return {
        id: p.id,
        org: c.org,
        user: `demo-account:${p.id}`,
        name: p.name,
        photo: p.photo,
        sector:
          s.areas.find((a) => a.name === e.department)?.id ?? e.department,
        functionId: e.position,
        contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
          e.type
        ],
        leader: e.leaderId ? `demo-account:${e.leaderId}` : "",
        isLeader: r.people.some((x) => current(x)?.leaderId === p.id),
      };
    });
  // Registry status uses lifecycle labels; current engagement, not unknown labels, determines eligibility.
  for (const p of canonical) {
    const source = r.people.find((x) => x.id === p.id)!;
    p.archived = !!current(source)?.end && current(source)!.end! < dateNow();
  }
  const people = [
    ...canonical,
    ...s.people
      .filter((p) => !canonical.some((x) => x.id === p.id))
      .map((p) => ({ ...p, leader: "", archived: true })),
  ];
  return {
    ...s,
    people,
    awards: s.awards.map((a) => {
      const p = canonical.find((p) => p.id === a.person);
      return p ? { ...a, photo: p.photo ?? "" } : a;
    }),
  };
}
export function hallPublic(s: HallState, c: Scope): HallState {
  assert(s.org === c.org, "Organização não autorizada.");
  return {
    version: 1,
    org: s.org,
    areas: s.areas,
    categories: s.categories
      .filter((c) => c.enabled)
      .map((c) => ({ ...c, criteria: "" })),
    campaigns: s.campaigns.map((c) => ({
      ...c,
      points: 0,
      tieOrder: [],
      prize: "",
    })),
    evaluations: [],
    templates: [],
    cycles: [],
    responsibilities: [],
    occurrences: [],
    diary: [],
    leaderGoals: [],
    leaderPhotos: {},
    regulations: [],
    people: s.people
      .filter((p) => p.org === c.org)
      .map((p) => ({
        ...p,
        user: p.user === c.user ? c.user : "",
        leader: "",
      })),
    awards: s.awards
      .filter((a) => a.status === "Publicado")
      .map((a) => ({
        ...a,
        source: undefined,
        author: "",
        validatedBy: undefined,
        events: [],
        regulation: undefined,
        category: { ...a.category, criteria: "" },
        campaign: { ...a.campaign, tieOrder: [], prize: "", points: 0 },
        points: 0,
      })),
  };
}
export function generalRanking(s: PerformanceState, period = "", sector = "") {
  const awards = s.awards.filter(
    (a) => a.status === "Publicado" && (!period || a.month === period),
  );
  const people = s.people.filter(
    (p) =>
      (!sector || p.sector === sector) &&
      ((!p.archived && s.categories.some((c) => c.enabled && eligible(c, p))) ||
        awards.some((a) => a.person === p.id)),
  );
  const rows = people
    .map((person) => ({
      person,
      count: awards.filter((a) => a.person === person.id).length,
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.person.name.localeCompare(b.person.name, "pt-BR"),
    );
  return rows.map((r) => ({
    ...r,
    position: 1 + rows.filter((x) => x.count > r.count).length,
  }));
}
export function deletePreparation(s: HallState, c: Scope, id: string) {
  assert(s.org === c.org && admin(c), "Gestão restrita.");
  const a = s.awards.find((a) => a.id === id);
  assert(
    a && a.status === "Rascunho",
    "Somente rascunhos podem ser excluídos.",
  );
  return {
    ...s,
    hallDeleted: [...(s.hallDeleted ?? []), id],
    awards: s.awards.filter((a) => a.id !== id),
  };
}
export function reopenPreparation(s: HallState, c: Scope, id: string) {
  assert(s.org === c.org && admin(c), "Gestão restrita.");
  const a = s.awards.find((a) => a.id === id);
  assert(
    a && a.status === "Validado",
    "Somente preparações não publicadas podem voltar à revisão.",
  );
  return {
    ...s,
    awards: s.awards.map((a) =>
      a.id === id
        ? { ...a, status: "Rascunho" as const, validatedBy: undefined }
        : a,
    ),
  };
}
export type AwardDraft = Pick<
  Award,
  "id" | "person" | "month" | "message" | "order"
>;
