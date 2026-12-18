import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { demoAcademy } from "../src/modules/academy/fixtures";
import * as core from "../src/modules/academy/model";
import * as academy from "../src/modules/academy/v1-model";
import { dateNow, type Scope } from "../src/modules/career/model";
import {
  certificatePdf,
  certificateCode,
} from "../src/modules/academy/certificate-pdf";
const rh: Scope = {
  user: "hr-v1",
  name: "RH fictício",
  org: "academy-org",
  key: "academy-test",
  rh: true,
  director: false,
  leader: false,
  contract: "CLT",
};
const initial = () => academy.upgrade(demoAcademy(rh), rh);
const actor = (s: academy.V1State, contract = "CLT", leader = false): Scope => {
  const p = s.people.find(
    (p) =>
      p.user !== rh.user &&
      p.active &&
      p.contract === contract &&
      (!leader || s.people.some((x) => x.leader === p.user)),
  )!;
  return {
    ...rh,
    user: p.user,
    name: p.name,
    rh: false,
    leader,
    contract: p.contract,
    key: "learner-" + p.id,
  };
};
function draft(s: academy.V1State) {
  const data = structuredClone(s.courses[0].published!);
  data.title = "Curso de validação";
  data.completion = {
    allLessons: true,
    assessment: true,
    practical: false,
    manual: false,
    minScore: 70,
    attempts: 2,
  };
  return data;
}
function publish(s: academy.V1State, data = draft(s), id = "v1-course") {
  s = academy.saveCourse(s, rh, id, data);
  s = academy.decideContent(s, rh, id, "course", "Aprovado", "Revisado.");
  return academy.publish(s, rh, id, "course");
}
function enroll(s: academy.V1State, c: Scope, id = "v1-course") {
  s = academy.startCourse(s, c, id);
  const e = academy.enrollmentFor(s, academy.ownLearner(s, c)!.id, id)!;
  return { s, e };
}
function finish(s: academy.V1State, c: Scope, id = "v1-course") {
  const entry = enroll(s, c, id);
  s = entry.s;
  for (const l of core.allLessons(entry.e.snapshot)) {
    const answers = Object.fromEntries(
      l.blocks
        .filter((b) => b.question)
        .map((b) => [b.id, b.question!.correct]),
    );
    if (Object.keys(answers).length)
      s = academy.quiz(s, c, entry.e.id, l.id, answers);
    s = academy.complete(s, c, entry.e.id, l.id);
  }
  return s;
}
describe("Academy V1 · operações e regras de aprendizagem", () => {
  it("preserves prior enrollments, versions and artifacts when upgrading", () => {
    const legacy = demoAcademy(rh),
      next = academy.upgrade(legacy, rh);
    expect(next.enrollments.map((x) => x.id)).toEqual(
      legacy.enrollments.map((x) => x.id),
    );
    expect(next.artifacts.map((x) => x.id)).toEqual(
      legacy.artifacts.map((x) => x.id),
    );
    expect(academy.upgrade(next, rh)).toBe(next);
    expect(
      next.sessions.every((x) => !x.participants.length && !x.present.length),
    ).toBe(true);
  });
  it("requires explicit review/publication and prevents leaders from writing outside their sector", () => {
    let s = initial();
    const lead = actor(s, "CLT", true),
      p = academy.ownLearner(s, lead)!;
    let d = draft(s);
    d.audience.sectors = [p.sector];
    s = academy.saveCourse(s, lead, "leader-proposal", d);
    expect(() => academy.publish(s, lead, "leader-proposal", "course")).toThrow(
      "exclusiva",
    );
    expect(() => academy.publish(s, rh, "leader-proposal", "course")).toThrow(
      "Aprove",
    );
    d = { ...d, audience: { ...d.audience, sectors: ["another-sector"] } };
    expect(() => academy.saveCourse(s, lead, "outside", d)).toThrow("setor");
    expect(() =>
      academy.decideContent(
        s,
        rh,
        "leader-proposal",
        "course",
        "Rejeitado",
        "",
      ),
    ).toThrow("justificativa");
    s = academy.decideContent(
      s,
      rh,
      "leader-proposal",
      "course",
      "Aprovado",
      "",
    );
    s = academy.publish(s, rh, "leader-proposal", "course");
    expect(s.courses.find((x) => x.id === "leader-proposal")?.state).toBe(
      "Publicado",
    );
  });
  it("checks every configured completion criterion and records rewards idempotently", () => {
    let s = publish(initial());
    const c = actor(s);
    const e = enroll(s, c);
    s = e.s;
    const lessons = core.allLessons(e.e.snapshot);
    s = academy.complete(s, c, e.e.id, lessons[0].id);
    expect(s.enrollments.find((x) => x.id === e.e.id)?.state).toBe(
      "Em andamento",
    );
    expect(() => academy.complete(s, c, e.e.id, lessons[1].id)).toThrow(
      "questionário",
    );
    const correct = Object.fromEntries(
      lessons[1].blocks
        .filter((b) => b.question)
        .map((b) => [b.id, b.question!.correct]),
    );
    s = academy.quiz(s, c, e.e.id, lessons[1].id, correct);
    s = academy.complete(s, c, e.e.id, lessons[1].id);
    expect(s.enrollments.find((x) => x.id === e.e.id)?.state).toBe("Concluído");
    expect(s.artifacts.filter((a) => a.enrollment === e.e.id)).toHaveLength(1);
    const before = JSON.stringify(s.ledger);
    s = academy.settle(academy.settle(s));
    expect(JSON.stringify(s.ledger)).toBe(before);
    expect(
      s.ledger.filter(
        (x) =>
          x.person === e.e.person &&
          x.source === "v1-course" &&
          x.kind === "course",
      ),
    ).toHaveLength(1);
    expect(
      s.unlocks.some(
        (u) => u.person === e.e.person && u.badge.id === "excellence",
      ),
    ).toBe(true);
  });
  it("limits quiz attempts without accepting a false passing score", () => {
    let s = publish(initial());
    const c = actor(s),
      entry = enroll(s, c);
    s = entry.s;
    const lesson = core
        .allLessons(entry.e.snapshot)
        .find((l) => l.blocks.some((b) => b.question))!,
      wrong = Object.fromEntries(
        lesson.blocks
          .filter((b) => b.question)
          .map((b) => [
            b.id,
            (b.question!.correct + 1) % b.question!.options.length,
          ]),
      );
    s = academy.quiz(s, c, entry.e.id, lesson.id, wrong);
    expect(
      s.enrollments.find((e) => e.id === entry.e.id)?.attempts.at(-1)?.passed,
    ).toBe(false);
    s = academy.quiz(s, c, entry.e.id, lesson.id, wrong);
    expect(() => academy.quiz(s, c, entry.e.id, lesson.id, wrong)).toThrow(
      "tentativas",
    );
  });
  it("keeps the started version and its criteria when a course is edited", () => {
    let s = publish(initial());
    const c = actor(s),
      entry = enroll(s, c);
    s = entry.s;
    const before = structuredClone(entry.e.snapshot);
    s = academy.saveCourse(s, rh, "v1-course", {
      ...draft(s),
      title: "Nova edição",
      completion: { ...draft(s).completion!, minScore: 100 },
    });
    expect(s.enrollments.find((e) => e.id === entry.e.id)?.snapshot).toEqual(
      before,
    );
    expect(s.courses.find((x) => x.id === "v1-course")?.published?.title).toBe(
      "Curso de validação",
    );
  });
  it("accepts a valid evidence attachment without mandatory text and requires RH validation", () => {
    let s = initial();
    const data = draft(s);
    data.completion = { ...data.completion!, practical: true };
    s = publish(s, data);
    const c = actor(s),
      entry = enroll(s, c);
    s = entry.s;
    for (const lesson of core.allLessons(entry.e.snapshot)) {
      if (lesson.blocks.some((b) => b.question))
        s = academy.quiz(
          s,
          c,
          entry.e.id,
          lesson.id,
          Object.fromEntries(
            lesson.blocks
              .filter((b) => b.question)
              .map((b) => [b.id, b.question!.correct]),
          ),
        );
      s = academy.complete(s, c, entry.e.id, lesson.id);
    }
    s = core.submitProof(s, c, entry.e.id, "", {
      id: "practical-proof",
      name: "atividade.pdf",
      url: "blob:local-evidence",
      size: 512,
      type: "application/pdf",
    }) as academy.V1State;
    expect(s.enrollments.find((e) => e.id === entry.e.id)?.state).toBe(
      "Aguardando RH",
    );
    expect(() =>
      academy.reviewPractical(s, c, entry.e.id, "Aprovado", ""),
    ).toThrow("RH");
    s = academy.reviewPractical(s, rh, entry.e.id, "Aprovado", "");
    expect(s.enrollments.find((e) => e.id === entry.e.id)?.state).toBe(
      "Concluído",
    );
    expect(
      s.ledger.some(
        (x) =>
          x.person === entry.e.person &&
          x.source === "v1-course" &&
          x.kind === "practical",
      ),
    ).toBe(true);
  });
  it("unlocks sequential stages only after completion while flexible tracks allow free order", () => {
    let s = publish(initial());
    const c = actor(s);
    let t: core.Track = {
      ...s.tracks[0],
      id: "sequence",
      type: "Técnica",
      courseIds: ["v1-course", "academy-course-6"],
      format: "Sequencial",
      contracts: ["CLT"],
      state: "Rascunho",
      sector: "",
      published: undefined,
    };
    s = academy.saveTrack(s, rh, t);
    s = academy.decideContent(s, rh, t.id, "track", "Aprovado", "");
    s = academy.publish(s, rh, t.id, "track");
    s = core.joinTrack(s, c, t.id) as academy.V1State;
    expect(() => academy.startCourse(s, c, "academy-course-6", t.id)).toThrow(
      "anterior",
    );
    s = finish(s, c);
    expect(
      academy.stageAvailable(
        s,
        s.tracks.find((x) => x.id === t.id)!,
        academy.ownLearner(s, c)!.id,
        "academy-course-6",
      ),
    ).toBe(true);
    t = { ...t, id: "flex", format: "Flexível", published: undefined };
    s = academy.saveTrack(s, rh, t);
    s = academy.decideContent(s, rh, t.id, "track", "Aprovado", "");
    s = academy.publish(s, rh, t.id, "track");
    expect(
      academy.stageAvailable(
        s,
        s.tracks.find((x) => x.id === t.id)!,
        academy.ownLearner(s, c)!.id,
        "academy-course-6",
      ),
    ).toBe(true);
  });
  it("blocks mandatory assignments to PJ and restricts leaders to their own sector", () => {
    const s = initial(),
      pj = s.people.find((p) => p.contract === "PJ")!,
      lead = actor(s, "CLT", true),
      outside = s.people.find(
        (p) =>
          p.contract === "CLT" &&
          p.sector !== academy.ownLearner(s, lead)!.sector,
      )!;
    const a: academy.Assignment = {
      id: "assign",
      target: "academy-course-0",
      kind: "course",
      people: [pj.id],
      due: dateNow(),
      by: "",
      createdAt: "",
      active: true,
    };
    expect(() => academy.assign(s, rh, a)).toThrow("CLT");
    expect(() =>
      academy.assign(s, lead, { ...a, people: [outside.id] }),
    ).toThrow("escopo");
    expect(
      core.visibleCourse(
        s,
        actor(s, "PJ"),
        s.courses.find((x) => x.id === "academy-course-2")!,
      ),
    ).toBe(false);
  });
  it("counts external hours and XP only after RH approval and prevents duplicates", () => {
    let s = initial();
    const c = actor(s),
      p = academy.ownLearner(s, c)!,
      r: academy.ExternalRequest = {
        id: "external",
        person: p.id,
        title: "Treinamento externo fictício",
        institution: "Instituto de exemplo",
        description: "Conteúdo técnico.",
        minutes: 120,
        date: dateNow(),
        file: {
          id: "external-proof",
          name: "comprovante.pdf",
          url: "blob:certificate",
          size: 120,
          type: "application/pdf",
        },
        status: "Rascunho",
        points: 900,
        history: [],
      };
    s = academy.saveExternal(s, c, r);
    expect(s.externalRequests.find((x) => x.id === r.id)?.points).toBe(0);
    expect(academy.learningHistory(s, p.id).some((h) => h.id === r.id)).toBe(
      false,
    );
    expect(() => academy.saveExternal(s, c, { ...r, id: "duplicate" })).toThrow(
      "já possui",
    );
    expect(() =>
      academy.reviewExternal(s, c, r.id, "Aprovado", "", 50),
    ).toThrow("RH");
    s = academy.reviewExternal(s, rh, r.id, "Aprovado", "", 50);
    expect(
      academy.learningHistory(s, p.id).find((h) => h.id === r.id)?.minutes,
    ).toBe(120);
    expect(s.ledger.filter((x) => x.source === r.id)).toHaveLength(1);
    expect(() =>
      academy.reviewExternal(s, rh, r.id, "Aprovado", "", 50),
    ).toThrow("não disponível");
  });
  it("publishes an agenda event without attendance and records completion manually only after it happened", () => {
    let s = initial();
    const event: core.Session = {
      id: "live-test",
      course: "",
      version: 1,
      title: "Treinamento coletivo",
      description: "Material de teste.",
      instructor: "Equipe",
      schedule: {
        date: dateNow(),
        time: "23:59",
        duration: 60,
        format: "Presencial",
        location: "Sala demo",
      },
      audience: {
        contracts: ["CLT", "Estágio", "PJ"],
        sectors: [],
        people: [],
        serviceRelevant: true,
      },
      participants: [],
      present: [],
      closed: false,
      materials: [],
      events: [],
    };
    s = academy.saveEvent(s, rh, event);
    expect(s.sessions.find((x) => x.id === event.id)?.participants).toEqual([]);
    expect(() => core.registerSession(s, rh, event.id)).toThrow("presença");
    expect(() =>
      academy.manualConclusion(
        s,
        rh,
        s.people[0].id,
        "academy-event:" + event.id,
        dateNow(),
        "Confirmado",
      ),
    ).toThrow("Aguarde");
    event.schedule.date = "2020-01-01";
    s = academy.saveEvent(s, rh, event);
    s = academy.manualConclusion(
      s,
      rh,
      s.people[0].id,
      "academy-event:" + event.id,
      dateNow(),
      "Registro validado pelo RH.",
    );
    const points = s.ledger.filter(
      (x) =>
        x.person === s.people[0].id && x.source === "academy-event:" + event.id,
    );
    expect(points.filter((x) => x.kind === "live")).toHaveLength(1);
    expect(points.filter((x) => x.kind === "course")).toHaveLength(0);
    expect(() =>
      academy.manualConclusion(
        s,
        rh,
        s.people[0].id,
        "academy-event:" + event.id,
        dateNow(),
        "Confirmado",
      ),
    ).toThrow("já registrada");
  });
  it("publishes only XP totals in public rankings and applies consistent tie positions", () => {
    const s = initial(),
      [p1, p2, p3] = s.people;
    s.ledger = [
      {
        id: "a",
        person: p1.id,
        source: "private-quiz",
        kind: "perfect",
        points: 20,
        at: "2026-06-01T12:00:00Z",
      },
      {
        id: "b",
        person: p2.id,
        source: "private-lesson",
        kind: "lesson",
        points: 20,
        at: "2026-06-02T12:00:00Z",
      },
      {
        id: "c",
        person: p3.id,
        source: "lesson",
        kind: "lesson",
        points: 10,
        at: "2026-07-01T12:00:00Z",
      },
    ];
    const rank = academy.ranking(s, "2026-06");
    expect(rank.map((x) => x.position)).toEqual([1, 1]);
    expect(rank).toHaveLength(2);
    expect(JSON.stringify(rank)).not.toContain("private-quiz");
    expect(academy.ranking(s, "2026")).toHaveLength(3);
  });
  it("projects only authorized histories and hides correct answers from learners", () => {
    const s = initial(),
      c = actor(s),
      p = academy.ownLearner(s, c)!,
      view = academy.projected(s, c);
    expect(view.enrollments.every((e) => e.person === p.id)).toBe(true);
    expect(view.externalRequests.every((r) => r.person === p.id)).toBe(true);
    expect(view.finance).toBeUndefined();
    expect(
      view.courses
        .flatMap((x) => (x.published ? core.allLessons(x.published) : []))
        .flatMap((l) => l.blocks)
        .filter((b) => b.question)
        .every((b) => b.question!.correct === -1),
    ).toBe(true);
    expect(() =>
      academy.complete(
        s,
        c,
        s.enrollments.find((e) => e.person !== p.id)!.id,
        "missing",
      ),
    ).toThrow();
  });
  it("generates a real local PDF with an individual code and demonstrative notice", () => {
    const a = initial().artifacts[0],
      pdf = certificatePdf(a),
      text = new TextDecoder().decode(pdf);
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("xref");
    expect(text).toContain("%%EOF");
    expect(certificateCode(a)).toMatch(/^YC-\d{4}-/);
    expect(pdf.length).toBeGreaterThan(1000);
  });
});
