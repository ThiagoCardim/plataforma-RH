import { describe, it, expect } from "vitest";
import {
  initialSurveys,
  metrics,
  tallyOf,
  submit,
  receiptInitial,
  save,
  transition,
  available,
  eligible,
  saveHistorical,
  comparable,
  saveInitiative,
  publishImprovement,
  moderate,
  type Answer,
  questionsOf,
} from "../src/modules/surveys/engine";
import { copyRecord } from "../src/modules/surveys/model";
import { dateNow, type Scope } from "../src/modules/career/model";
const rh: Scope = {
  user: "rh",
  name: "RH fictício",
  org: "org",
  rh: true,
  director: false,
  leader: false,
  contract: "CLT",
  key: "test",
};
const person: Scope = {
  ...rh,
  user: "person",
  name: "Pessoa fictícia",
  rh: false,
};
const pj: Scope = { ...person, user: "pj", contract: "PJ" };
const answers = (
  r: ReturnType<typeof initialSurveys>["records"][number],
): Record<string, Answer> =>
  Object.fromEntries(
    questionsOf(r)
      .filter((q) => q.required)
      .map((q) => [q.id, q.type === "eNPS de 0 a 10" ? 10 : 5]),
  );
describe("Pesquisas · publicação, participação e privacidade demonstrativa", () => {
  it("separates eligible audiences and management mutations", () => {
    const s = initialSurveys(rh),
      climate = s.records.find((r) => r.id === "listen-current")!,
      partnership = s.records.find((r) => r.id === "listen-pj")!;
    expect(available(climate, person)).toBe(true);
    expect(eligible(climate, pj)).toBe(false);
    expect(eligible(partnership, person)).toBe(false);
    expect(available(partnership, pj)).toBe(true);
    expect(() => save(s, person, copyRecord(climate))).toThrow("Acesso");
    expect(() => submit(s, receiptInitial(pj), pj, climate.id, {})).toThrow(
      "disponível",
    );
  });
  it("does not allow duplicate participation and never writes identity or a grouped submission into answer content", () => {
    const s = initialSurveys(rh),
      r = s.records.find((r) => r.id === "listen-current")!;
    const [next, receipt] = submit(
      s,
      receiptInitial(person),
      person,
      r.id,
      answers(r),
    );
    expect(receipt.participated).toEqual([r.id]);
    expect(() => submit(next, receipt, person, r.id, answers(r))).toThrow(
      "já foi registrada",
    );
    expect(JSON.stringify(next.tallies)).not.toContain(person.user);
    expect(JSON.stringify(next.tallies)).not.toContain("submittedAt");
    expect(JSON.stringify(next.participation)).not.toContain(person.user);
    expect(metrics(next, r)).toEqual(metrics(s, r));
  });
  it("releases quantitative results in complete batches of five and never flushes an incomplete tail", () => {
    let s = initialSurveys(rh);
    const r = s.records.find((r) => r.id === "listen-current")!,
      before = metrics(s, r);
    for (let i = 0; i < 4; i++) {
      [s] = submit(
        s,
        receiptInitial({ ...person, user: "p" + i }),
        { ...person, user: "p" + i },
        r.id,
        answers(r),
      );
      expect(metrics(s, r)).toEqual(before);
    }
    [s] = submit(s, receiptInitial(person), person, r.id, answers(r));
    expect(metrics(s, r).participants).toBe(25);
    expect(metrics(s, r).enps).toBeGreaterThan(before.enps!);
    [s] = submit(
      s,
      receiptInitial({ ...person, user: "tail" }),
      { ...person, user: "tail" },
      r.id,
      answers(r),
    );
    const shown = metrics(s, r);
    s = transition(s, rh, r.id, "Encerrada");
    expect(metrics(s, r)).toEqual(shown);
  });
  it("protects optional metrics independently and ignores non-applicable satisfaction answers", () => {
    let s = initialSurveys(rh);
    const r = copyRecord(s.records.find((r) => r.id === "listen-current")!);
    r.title = "Nova aplicação";
    r.opening = dateNow();
    r.sections.forEach((section) =>
      section.questions.forEach((q) => {
        q.required = false;
        q.allowNotApplicable = q.type === "Escala de satisfação";
      }),
    );
    s = save(s, rh, r);
    s = transition(s, rh, r.id, "Em aplicação", 30);
    const q = questionsOf(s.records.find((x) => x.id === r.id)!)[0];
    for (let i = 0; i < 5; i++) {
      const c = { ...person, user: "new" + i };
      [s] = submit(s, receiptInitial(c), c, r.id, {
        [q.id]: i === 0 ? 5 : "Não se aplica",
      });
    }
    expect(tallyOf(s, r.id, q.id)).toBeUndefined();
    expect(metrics(s, r).satisfaction).toBeUndefined();
  });
  it("preserves the published questionnaire and requires explicit manual publication", () => {
    let s = initialSurveys(rh);
    const r = s.records.find((r) => r.id === "listen-current")!,
      edit = structuredClone(r);
    edit.sections[0].questions[0].title = "Alterado";
    expect(() => save(s, rh, edit)).toThrow("publicado");
    const changedSnapshot = structuredClone(r);
    changedSnapshot.published!.sections[0].questions[0].title =
      "Outra pergunta";
    expect(() => save(s, rh, changedSnapshot)).toThrow("publicada");
    expect(() => transition(s, rh, r.id, "Em aplicação", 30)).toThrow("já foi");
    const copy = copyRecord(r);
    expect(copy.published).toBeUndefined();
    expect(copy.sections[0].questions[0].id).not.toBe(
      r.sections[0].questions[0].id,
    );
    copy.opening = undefined;
    s = save(s, rh, copy);
    expect(available(copy, person)).toBe(false);
    expect(() => transition(s, rh, copy.id, "Em aplicação", 30)).toThrow(
      "período",
    );
    copy.opening = dateNow();
    s = save(s, rh, copy);
    s = transition(s, rh, copy.id, "Em aplicação", 30);
    expect(
      available(
        s.records.find((x) => x.id === copy.id)!,
        person,
      ),
    ).toBe(true);
  });
  it("keeps comments protected during collection and requires a privacy review after closure", () => {
    let s = initialSurveys(rh);
    const r = s.records.find((r) => r.id === "listen-current")!,
      q = questionsOf(r).find((q) => q.type === "Resposta longa")!;
    expect(() =>
      moderate(s, rh, r.id, q.id, 0, true, "Texto revisado"),
    ).toThrow("encerramento");
    s = transition(s, rh, r.id, "Encerrada");
    expect(() =>
      moderate(s, rh, r.id, q.id, 0, true, "Meu email é pessoa@teste.invalid"),
    ).toThrow("identificar");
    s = moderate(
      s,
      rh,
      r.id,
      q.id,
      0,
      true,
      "Podemos organizar melhor as informações.",
    );
    expect(s.tallies[r.id][q.id].approved).toContain(
      "Podemos organizar melhor as informações.",
    );
  });
  it("preserves unknown historical fields and compares only equivalent methodologies", () => {
    let s = initialSurveys(rh);
    const h = {
      ...s.historical[0],
      id: "manual",
      satisfaction: undefined,
      enps: undefined,
      methodology: "Outra escala",
      dimensions: [],
      questions: [],
    };
    s = saveHistorical(s, rh, h);
    expect(
      s.historical.find((x) => x.id === "manual")?.satisfaction,
    ).toBeUndefined();
    expect(comparable(s).some((x) => x.id === "manual")).toBe(false);
    expect(() =>
      saveHistorical(s, rh, { ...h, participants: 3, satisfaction: 100 }),
    ).toThrow("cinco");
  });
  it("does not automatically disclose a concluded initiative", () => {
    let s = initialSurveys(rh);
    const old = s.improvements.length,
      i = s.initiatives[0];
    s = saveInitiative(s, rh, { ...i, status: "Concluída" });
    expect(s.improvements).toHaveLength(old);
    s = publishImprovement(s, rh, {
      id: "publish",
      initiative: i.id,
      title: "Melhoria",
      description: "Conteúdo institucional revisado.",
      category: "Comunicação",
      date: dateNow(),
      status: "Concluída",
    });
    expect(s.improvements).toHaveLength(old + 1);
  });
});
