import { admin, assert, dateNow, type Scope } from "../career/model";
import { current, type Registry } from "../people/registry";
import {
  eligible,
  validateAward,
  publishAward,
  type PerformanceState,
  type Award,
  type Member,
} from "./model";
export type HallState = PerformanceState & {
  hallDeleted?: string[];
  hallImports?: string[];
};
export function prepareHall(
  s: HallState,
  r: Registry,
  c: Scope,
  synthetic = false,
): HallState {
  assert(s.org === c.org, "Organização não autorizada.");
  const priorOwn = s.people.find((p) => p.user === c.user);
  const own =
    r.people.find((p) => p.id === priorOwn?.id) ??
    r.people.find(
      (p) =>
        current(p)?.type ===
        ({ CLT: "clt", Estágio: "intern", PJ: "pj" } as const)[c.contract],
    );
  const canonical: Member[] = r.people
    .filter((p) => p.organizationId === c.org && current(p))
    .map((p) => {
      const e = current(p)!;
      return {
        id: p.id,
        org: c.org,
        user: !synthetic && p.id === own?.id ? c.user : `demo-account:${p.id}`,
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
    awards: publishedAwards(s).map((a) => ({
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
  const awards = publishedAwards(s).filter(
    (a) => !period || a.month === period,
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
/** Published display data only; incompatible legacy PJ awards stay stored, never shown. */
export function publishedAwards(s: PerformanceState) {
  return s.awards.filter(
    (a) =>
      a.status === "Publicado" &&
      s.people.some(
        (p) =>
          p.id === a.person &&
          p.org === s.org &&
          (p.contract !== "PJ" || a.category.kind === "Operacional"),
      ),
  );
}
export function latestPublishedMonth(s: PerformanceState) {
  return (
    publishedAwards(s)
      .map((a) => a.month)
      .sort()
      .at(-1) ?? ""
  );
}
/** Preserve explicit historical account bindings without reassigning an award to another person. */
export function ownPublishedAwards(s: PerformanceState, c: Scope) {
  assert(s.org === c.org, "Organização não autorizada.");
  const ids = new Set(
    s.people
      .filter((p) => p.org === c.org && p.user === c.user)
      .map((p) => p.id),
  );
  return publishedAwards(s).filter(
    (a) =>
      ids.has(a.person) &&
      (c.contract !== "PJ" || a.category.kind === "Operacional"),
  );
}
export function movePreparation(
  s: HallState,
  c: Scope,
  id: string,
  direction: -1 | 1,
): HallState {
  assert(s.org === c.org && admin(c), "Gestão restrita.");
  const award = s.awards.find((a) => a.id === id);
  assert(
    award && award.status !== "Publicado",
    "Somente preparações podem ser reorganizadas.",
  );
  const rows = s.awards
    .filter((a) => a.month === award.month && a.status !== "Publicado")
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const index = rows.findIndex((a) => a.id === id),
    target = index + direction;
  assert(target >= 0 && target < rows.length, "Posição indisponível.");
  [rows[index], rows[target]] = [rows[target], rows[index]];
  return {
    ...s,
    awards: s.awards.map((a) => {
      const i = rows.findIndex((r) => r.id === a.id);
      return i < 0 ? a : { ...a, order: i + 1 };
    }),
  };
}
/** One local transaction: validation/publication is all-or-nothing and explicitly confirmed. */
export function releaseCeremony(
  s: HallState,
  c: Scope,
  reference: string,
  ids: string[],
  consent: boolean,
): HallState {
  assert(
    s.org === c.org && admin(c) && consent,
    "Confirme a liberação dos reconhecimentos.",
  );
  assert(
    ids.length > 0 && new Set(ids).size === ids.length,
    "Não há reconhecimentos novos para liberar.",
  );
  let next = s;
  for (const id of ids) {
    const a = next.awards.find((a) => a.id === id),
      p = next.people.find((p) => p.id === a?.person);
    assert(
      a &&
        a.month === reference &&
        a.status !== "Publicado" &&
        p &&
        eligible(a.category, p),
      "Preparação já publicada, alterada ou inelegível. Confira a cerimônia.",
    );
    assert(
      !next.awards.some(
        (x) =>
          x.id !== a.id &&
          x.month === a.month &&
          x.category.id === a.category.id &&
          x.status === "Publicado",
      ),
      "Já existe reconhecimento publicado nesta categoria e competência.",
    );
    if (a.status === "Rascunho") next = validateAward(next, c, id);
    next = publishAward(next, c, id, true);
  }
  return next;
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
