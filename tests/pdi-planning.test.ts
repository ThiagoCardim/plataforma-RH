import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { demoPdi } from "@/modules/pdi/fixtures";
import {
  planDraft,
  approveDraft,
  submitAction,
  activePlan,
  finish,
} from "@/modules/pdi/planning";
import { pdiProjection, progress } from "@/modules/pdi/model";
import { dateNow, type Scope } from "@/modules/career/model";
const leader: Scope = {
  user: "leader",
  name: "Líder",
  org: "org",
  rh: false,
  director: false,
  leader: true,
  contract: "CLT",
  key: "test",
};
const rh: Scope = {
  ...leader,
  user: "rh",
  name: "RH",
  rh: true,
  leader: false,
};
function setup(start = dateNow(), end = dateNow()) {
  const seed = demoPdi(leader);
  seed.plans = [];
  return planDraft(
    seed,
    leader,
    "career-person-1",
    {
      title: "PDI",
      objective: "Autonomia",
      competencies: "Revisão técnica",
      start,
      end,
      actions: [
        {
          id: "a",
          title: "Revisar",
          due: end,
          responsible: "Profissional",
          done: false,
          evidence: [],
        },
      ],
    },
    undefined,
    true,
  );
}
describe("Planejamento individual de PDI", () => {
  it("requires RH, approval and start date before personal visibility", () => {
    let s = setup("2090-01-01", "2090-12-31");
    const id = s.plans[0].id;
    expect(() => approveDraft(s, leader, id, true, "")).toThrow();
    s = approveDraft(s, rh, id, true, "");
    expect(activePlan(s.plans[0])).toBe(false);
    expect(
      pdiProjection(s, { ...leader, user: "career-user-1", leader: false })
        .plans,
    ).toHaveLength(0);
  });
  it("rejects overlapping approved plans and preserves earlier versions on revision", () => {
    let s = setup();
    s = approveDraft(s, rh, s.plans[0].id, true, "");
    const first = s.plans[0];
    s = planDraft(
      s,
      leader,
      first.person,
      { ...first.published!, objective: "Nova necessidade" },
      first.id,
      true,
    );
    expect(s.plans[0].published?.objective).toBe("Autonomia");
    s = approveDraft(s, rh, first.id, true, "");
    expect(s.plans[0].versions).toHaveLength(2);
    s = planDraft(
      s,
      leader,
      first.person,
      { ...first.published! },
      undefined,
      true,
    );
    expect(() => approveDraft(s, rh, s.plans[0].id, true, "")).toThrow(
      /sobrepõe/,
    );
  });
  it("only validated actions count; submission and completion never change role", () => {
    let s = setup();
    const id = s.plans[0].id;
    s = approveDraft(s, rh, id, true, "");
    const employee = { ...leader, user: "career-user-1", leader: false };
    s = submitAction(s, employee, id, "a");
    expect(progress(s.plans[0])).toBe(0);
    expect(() => submitAction(s, employee, id, "a", true)).toThrow();
    s = submitAction(s, leader, id, "a", true);
    expect(progress(s.plans[0])).toBe(100);
    expect(s.plans[0].status).toBe("Aprovado");
    const people = structuredClone(s.people);
    s = finish(s, leader, id, {
      at: "",
      by: "",
      assessment: "Concluído",
      results: "Entregas",
      competencies: "Revisão",
    });
    expect(s.people).toEqual(people);
    expect(s.plans[0].final?.results).toBe("Entregas");
  });
  it("rejects PJ, another team and submissions without required evidence", () => {
    let s = setup();
    const p = s.plans[0];
    expect(() => planDraft(s, leader, "career-person-4", p.draft!)).toThrow();
    expect(() =>
      planDraft(s, { ...leader, user: "other" }, p.person, p.draft!),
    ).toThrow();
    p.draft!.actions[0].evidenceRequired = true;
    s = approveDraft(s, rh, p.id, true, "");
    expect(() => submitAction(s, leader, p.id, "a")).toThrow(/evidência/);
  });
});

describe("PDI management autonomy", () => {
  it("lets RH and Directors create and edit eligible plans without automatic approval", () => {
    const director = { ...rh, user: "director", director: true, rh: false };
    for (const actor of [rh, director]) {
      const base = setup();
      const proposal = base.plans[0].draft!;
      let state = planDraft(
        { ...base, plans: [] },
        actor,
        "career-person-1",
        proposal,
        undefined,
        true,
      );
      expect(state.plans[0].status).toBe("Em aprovação");
      expect(state.plans[0].published).toBeUndefined();
      state = approveDraft(
        state,
        rh,
        state.plans[0].id,
        true,
        "Revisado formalmente",
      );
      const published = structuredClone(state.plans[0].published);
      state = planDraft(
        state,
        actor,
        "career-person-1",
        { ...proposal, objective: "Objetivo atualizado" },
        state.plans[0].id,
        true,
      );
      expect(state.plans[0].published).toEqual(published);
      expect(state.plans[0].draft?.objective).toBe("Objetivo atualizado");
    }
  });
  it("keeps organization and PJ boundaries for management", () => {
    const s = setup(),
      content = s.plans[0].draft!;
    expect(() =>
      planDraft(s, { ...rh, org: "other" }, "career-person-1", content),
    ).toThrow();
    expect(() => planDraft(s, rh, "career-person-4", content)).toThrow();
  });
});
