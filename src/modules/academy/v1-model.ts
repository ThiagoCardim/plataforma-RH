import {
  admin,
  assert,
  dateNow,
  uid,
  validDate,
  type Scope,
  type Person,
} from "../career/model";
import { current, initialRegistry, type Registry } from "../people/registry";
import type { Attachment } from "../documents/model";
import * as core from "./model";
export type XPKind =
  | "lesson"
  | "course"
  | "assessment"
  | "perfect"
  | "practical"
  | "live"
  | "track"
  | "external";
export type Points = Record<XPKind, number>;
export const defaultPoints: Points = {
  lesson: 10,
  course: 50,
  assessment: 30,
  perfect: 20,
  practical: 40,
  live: 50,
  track: 150,
  external: 50,
};
export type Learner = Person & { photo?: string; active?: boolean };
export type BadgeRule = {
  id: string;
  name: string;
  description: string;
  criterion: "courses" | "hours" | "practical" | "tracks" | "perfect";
  target: number;
  theme: string;
  symbol: string;
  image?: Attachment;
  active: boolean;
};
export type ExternalRequest = {
  id: string;
  person: string;
  title: string;
  institution: string;
  description: string;
  minutes: number;
  date: string;
  file?: Attachment;
  status:
    | "Rascunho"
    | "Aguardando RH"
    | "Ajustes solicitados"
    | "Aprovado"
    | "Rejeitado";
  points: number;
  history: {
    at: string;
    by: string;
    text: string;
    status: string;
    file?: Attachment;
  }[];
  approvedAt?: string;
};
export type Assignment = {
  id: string;
  target: string;
  kind: "course" | "track";
  people: string[];
  due: string;
  by: string;
  createdAt: string;
  active: boolean;
};
export type V1State = Omit<core.AcademyState, "people"> & {
  academyV1: true;
  people: Learner[];
  directory: {
    sectors: { id: string; name: string; active: boolean }[];
    positions: { id: string; name: string; active: boolean }[];
  };
  certificateTemplate?: core.CertificateTemplate;
  legacySessions?: core.Session[];
  legacyIdentityMap?: { from: Person; to: string }[];
  points: Points;
  ledger: {
    id: string;
    person: string;
    source: string;
    kind: XPKind;
    points: number;
    at: string;
  }[];
  badges: BadgeRule[];
  unlocks: { id: string; person: string; badge: BadgeRule; at: string }[];
  assignments: Assignment[];
  externalRequests: ExternalRequest[];
  trackAwards: {
    id: string;
    person: string;
    track: string;
    at: string;
    name: string;
    minutes: number;
  }[];
};
export const ownLearner = (s: V1State, c: Scope) =>
  s.people.find((p) => p.user === c.user && p.org === c.org);
export const defaultBadges: BadgeRule[] = [
  {
    id: "first",
    name: "Primeiro Passo",
    description: "Seu primeiro curso concluído.",
    criterion: "courses",
    target: 1,
    theme: "copper",
    symbol: "step",
    active: true,
  },
  {
    id: "constant",
    name: "Aprendiz Constante",
    description: "Cinco cursos, novas possibilidades.",
    criterion: "courses",
    target: 5,
    theme: "orange",
    symbol: "book",
    active: true,
  },
  {
    id: "practice",
    name: "Conhecimento em Prática",
    description: "Uma atividade prática validada.",
    criterion: "practical",
    target: 1,
    theme: "jade",
    symbol: "tool",
    active: true,
  },
  {
    id: "expert",
    name: "Especialista",
    description: "Conclua uma trilha técnica.",
    criterion: "tracks",
    target: 1,
    theme: "ink",
    symbol: "star",
    active: true,
  },
  {
    id: "evolving",
    name: "Em Evolução",
    description: "Vinte horas de novos conhecimentos.",
    criterion: "hours",
    target: 20,
    theme: "sand",
    symbol: "mountain",
    active: true,
  },
  {
    id: "excellence",
    name: "Excelência",
    description: "Acerte todas as questões de uma avaliação.",
    criterion: "perfect",
    target: 1,
    theme: "gold",
    symbol: "sun",
    active: true,
  },
];
export const courseStatus = (v: string) =>
  v === "Em aprovação" ? "Aguardando aprovação" : v;
export const courseData = (x: core.Course) => x.draft ?? x.published!;
export const when = (d: string) =>
  new Date(d.length === 10 ? d + "T12:00:00Z" : d).toLocaleDateString("pt-BR");
export function guard(s: V1State, c: Scope) {
  assert(s.org === c.org, "Organização não autorizada.");
}
export function rhOnly(s: V1State, c: Scope) {
  guard(s, c);
  assert(c.rh, "Ação exclusiva do RH.");
}
export function management(s: V1State, c: Scope) {
  guard(s, c);
  assert(admin(c), "Ação exclusiva do RH e Diretoria.");
}
export function mayManage(s: V1State, c: Scope, p: Person) {
  const me = ownLearner(s, c);
  return (
    p.org === c.org &&
    (admin(c) || !!(c.leader && me && p.sector === me.sector && p.id !== me.id))
  );
}
export function syncDirectory(s: V1State, c: Scope, registry: Registry) {
  guard(s, c);
  assert(
    registry.people.every((p) => p.organizationId === c.org),
    "Base de outra organização.",
  );
  const old = new Map(s.people.map((p) => [p.id, p]));
  return {
    ...s,
    directory: {
      sectors: registry.settings.sectors,
      positions: registry.settings.positions,
    },
    people: [
      ...registry.people.map((p) => {
        const e = current(p),
          prev = old.get(p.id);
        return {
          id: p.id,
          org: c.org,
          user: prev?.user ?? `demo-account:${p.id}`,
          name: p.name,
          photo: p.photo,
          active: !!e,
          sector:
            registry.settings.sectors.find((x) => x.name === e?.department)
              ?.id ??
            e?.department ??
            "",
          contract: e
            ? ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[e.type]
            : (prev?.contract ?? "CLT"),
          role: e?.position ?? prev?.role ?? "",
          leader: e?.leaderId ? `demo-account:${e.leaderId}` : "",
          leaderName:
            registry.people.find((x) => x.id === e?.leaderId)?.name ?? "",
        } as Learner;
      }),
      ...s.people
        .filter((p) => !registry.people.some((x) => x.id === p.id))
        .map((p) => ({ ...p, active: false })),
    ],
  };
}
export function upgrade(
  legacy: core.AcademyState,
  c: Scope,
  registry = initialRegistry(c.org),
): V1State {
  if (legacy.academyV1) return legacy as V1State;
  const roster = registry.people.filter((p) => current(p));
  const meId = c.user.startsWith("demo-account:")
    ? c.user.slice(13)
    : undefined;
  const own =
    roster.find((p) => p.id === meId) ??
    roster.find(
      (p) =>
        (({ clt: "CLT", intern: "Estágio", pj: "PJ" }) as const)[
          current(p)!.type
        ] === c.contract &&
        (c.leader
          ? roster.some((x) => current(x)?.leaderId === p.id)
          : !roster.some((x) => current(x)?.leaderId === p.id)),
    ) ??
    roster[0];
  const source = [own, ...roster.filter((p) => p.id !== own.id)];
  const map = new Map(
    legacy.people.map((p, i) => [p.id, source[i % source.length].id]),
  );
  const people = registry.people.map((p) => {
    const e = current(p);
    return {
      id: p.id,
      org: c.org,
      user: p.id === own.id && !meId ? c.user : `demo-account:${p.id}`,
      name: p.name,
      photo: p.photo,
      active: !!e,
      sector:
        registry.settings.sectors.find((x) => x.name === e?.department)?.id ??
        e?.department ??
        "",
      role: e?.position ?? "",
      contract: e
        ? ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[e.type]
        : "CLT",
      leader: e?.leaderId ? `demo-account:${e.leaderId}` : "",
      leaderName: registry.people.find((x) => x.id === e?.leaderId)?.name ?? "",
    } as Learner;
  });
  const person = (id: string) => map.get(id) ?? id;
  const leader = registry.people.find((p) =>
    registry.people.some((x) => current(x)?.leaderId === p.id),
  );
  const courses = legacy.courses.map((x) => ({
    ...x,
    author:
      x.author === "academy-team-leader" && leader
        ? `demo-account:${leader.id}`
        : x.author,
    published: x.published
      ? {
          ...x.published,
          completion: x.published.completion ?? {
            allLessons: !["Curso externo", "Treinamento ao vivo"].includes(
              x.published.kind,
            ),
            assessment:
              !["Curso externo", "Treinamento ao vivo"].includes(
                x.published.kind,
              ) &&
              core
                .allLessons(x.published)
                .some((l) => l.blocks.some((b) => b.kind === "Questionário")),
            practical: x.published.kind === "Atividade prática",
            manual:
              x.published.kind === "Curso externo" ||
              x.published.kind === "Treinamento ao vivo",
            minScore: 70,
            attempts: 3,
          },
        }
      : undefined,
  }));
  const s: V1State = {
    ...legacy,
    academyV1: true,
    legacySessions: structuredClone(legacy.sessions),
    legacyIdentityMap: legacy.people.map((p) => ({
      from: structuredClone(p),
      to: person(p.id),
    })),
    people,
    courses,
    categories: legacy.categories.map((x) => ({
      ...x,
      kind: ["technical", "tools"].includes(x.id)
        ? "Técnica"
        : x.id === "culture"
          ? "Institucional"
          : "Liderança",
    })),
    directory: {
      sectors: registry.settings.sectors,
      positions: registry.settings.positions,
    },
    enrollments: legacy.enrollments.map((e) => ({
      ...e,
      person: person(e.person),
      snapshot: {
        ...e.snapshot,
        completion: courses.find((x) => x.id === e.course)?.published
          ?.completion,
      },
    })),
    sessions: legacy.sessions.map((x) => ({
      ...x,
      participants: [],
      present: [],
    })),
    tracks: legacy.tracks.map((t, i) => ({
      ...t,
      format: t.format ?? (i === 0 ? "Sequencial" : "Flexível"),
      cover: t.cover ?? { theme: i ? "orange" : "ink", icon: "compass" },
      certificate: t.certificate ?? true,
      xp: t.xp ?? 150,
    })),
    trackJoins: legacy.trackJoins.map((j) => ({
      ...j,
      person: person(j.person),
    })),
    artifacts: legacy.artifacts.map((a) => ({
      ...a,
      person: person(a.person),
      student: people.find((p) => p.id === person(a.person))?.name ?? a.student,
    })),
    grants: legacy.grants.map((g) => ({ ...g, person: person(g.person) })),
    recommendations: legacy.recommendations.map((r) => ({
      ...r,
      person: person(r.person),
    })),
    certificateTemplate: structuredClone(core.defaultCertificate),
    points: { ...defaultPoints },
    ledger: [],
    badges: structuredClone(defaultBadges),
    unlocks: [],
    assignments: [],
    externalRequests: [],
    trackAwards: [],
  };
  // Existing fictitious examples are preserved; never invent completion for a learner.
  const target = s.people.find(
    (p) => p.active && p.contract !== "PJ" && p.id !== own.id,
  );
  if (target)
    s.assignments.push({
      id: "academy-obligation-demo",
      target: "academy-course-2",
      kind: "course",
      people: [target.id],
      due: dateNow(),
      by: "RH demonstrativo",
      createdAt: dateNow() + "T12:00:00Z",
      active: true,
    });
  return settle(s);
}
export function courseAllowed(
  s: V1State,
  c: Scope,
  x: core.Course,
  p = ownLearner(s, c),
) {
  return (
    !!p &&
    p.org === c.org &&
    (!("active" in p) || p.active !== false) &&
    core.visibleCourse(s, c, x, p)
  );
}
export function saveCourse(
  s: V1State,
  c: Scope,
  id: string,
  d: core.CourseData,
): V1State {
  guard(s, c);
  const cfg = d.completion;
  assert(
    d.awardMode === "Nenhum documento" ||
      (d.certificate.title.trim() && d.certificate.signature.trim()),
    "Preencha a identificação institucional e o responsável pelo certificado.",
  );
  assert(
    cfg &&
      [cfg.allLessons, cfg.assessment, cfg.practical, cfg.manual].some(Boolean),
    "Configure pelo menos um critério de conclusão.",
  );
  assert(
    Number.isInteger(cfg.minScore) &&
      cfg.minScore >= 0 &&
      cfg.minScore <= 100 &&
      Number.isInteger(cfg.attempts) &&
      cfg.attempts >= 1 &&
      cfg.attempts <= 20,
    "Use nota mínima de 0 a 100 e de 1 a 20 tentativas.",
  );
  if (cfg.assessment)
    assert(
      core
        .allLessons(d)
        .some((l) => l.blocks.some((b) => b.kind === "Questionário")),
      "Adicione questões para exigir avaliação.",
    );
  assert(
    d.xp === undefined ||
      (Number.isInteger(d.xp) && d.xp >= 0 && d.xp <= 100000),
    "Pontuação inválida.",
  );
  return core.saveCourse(s, c, id, d) as V1State;
}
export function decideContent(
  s: V1State,
  c: Scope,
  id: string,
  kind: "course" | "track",
  decision: "Aprovado" | "Ajustes solicitados" | "Rejeitado",
  comment: string,
): V1State {
  management(s, c);
  assert(
    decision === "Aprovado" || comment.trim(),
    "Informe a justificativa da decisão.",
  );
  const source =
    kind === "course"
      ? s.courses.find((x) => x.id === id)
      : s.tracks.find((x) => x.id === id);
  assert(
    source &&
      ["Rascunho", "Em aprovação", "Ajustes solicitados"].includes(
        source.state,
      ),
    "Conteúdo não disponível para análise.",
  );
  const e = {
    id: uid(),
    by: c.name,
    at: new Date().toISOString(),
    text: `${decision}: ${comment || "Conteúdo revisado."}`,
  };
  return kind === "course"
    ? {
        ...s,
        courses: s.courses.map((x) =>
          x.id === id ? { ...x, state: decision, events: [...x.events, e] } : x,
        ),
      }
    : {
        ...s,
        tracks: s.tracks.map((x) =>
          x.id === id
            ? { ...x, state: decision, decisions: [...(x.decisions ?? []), e] }
            : x,
        ),
      };
}
export function publish(
  s: V1State,
  c: Scope,
  id: string,
  kind: "course" | "track",
): V1State {
  management(s, c);
  const x =
    kind === "course"
      ? s.courses.find((x) => x.id === id)
      : s.tracks.find((x) => x.id === id);
  assert(x && x.state === "Aprovado", "Aprove o conteúdo antes de publicar.");
  return (
    kind === "course"
      ? core.publishCourse(s, c, id)
      : core.publishTrack(s, c, id)
  ) as V1State;
}
export function saveTrack(s: V1State, c: Scope, t: core.Track): V1State {
  guard(s, c);
  const me = ownLearner(s, c);
  assert(
    ["Sequencial", "Flexível"].includes(t.format ?? ""),
    "Selecione o formato da trilha.",
  );
  if (!admin(c))
    assert(
      c.leader &&
        me &&
        t.type === "Técnica" &&
        t.sector === me.sector &&
        t.courseIds.every(
          (id) =>
            s.categories.find(
              (cat) =>
                cat.id ===
                s.courses.find((x) => x.id === id)?.published?.category,
            )?.kind === "Técnica",
        ),
      "Liderança cria trilhas técnicas somente para seu setor.",
    );
  assert(!t.deadline || validDate(t.deadline), "Prazo inválido.");
  assert(
    t.xp === undefined || (Number.isInteger(t.xp) && t.xp >= 0),
    "Pontuação inválida.",
  );
  return core.saveTrack(s, c, {
    ...t,
    decisions: s.tracks.find((x) => x.id === t.id)?.decisions ?? t.decisions,
  }) as V1State;
}
export function enrollmentFor(
  s: core.AcademyState,
  person: string,
  course: string,
) {
  return s.enrollments
    .filter((e) => e.person === person && e.course === course)
    .sort((a, b) => b.version - a.version)[0];
}
export function trackProgress(
  s: core.AcademyState,
  t: core.Track,
  person: string,
) {
  const join = s.trackJoins.find(
      (j) => j.person === person && j.track === t.id,
    ),
    ids = join?.courseIds ?? core.trackView(t).courseIds;
  const done = ids.filter((id) =>
    s.enrollments.some(
      (e) => e.person === person && e.course === id && e.state === "Concluído",
    ),
  ).length;
  return {
    done,
    total: ids.length,
    percent: ids.length ? Math.round((done / ids.length) * 100) : 0,
    ids,
  };
}
export function stageAvailable(
  s: core.AcademyState,
  t: core.Track,
  person: string,
  course: string,
) {
  const progress = trackProgress(s, t, person),
    index = progress.ids.indexOf(course);
  return (
    index >= 0 &&
    (core.trackView(t).format !== "Sequencial" ||
      progress.ids
        .slice(0, index)
        .every((id) =>
          s.enrollments.some(
            (e) =>
              e.person === person && e.course === id && e.state === "Concluído",
          ),
        ))
  );
}
export function startCourse(
  s: V1State,
  c: Scope,
  id: string,
  trackId?: string,
): V1State {
  guard(s, c);
  const me = ownLearner(s, c),
    course = s.courses.find((x) => x.id === id);
  assert(
    me && course && courseAllowed(s, c, course),
    "Conteúdo não autorizado.",
  );
  const restricted = s.trackJoins
    .map((j) => s.tracks.find((t) => t.id === j.track && j.person === me.id))
    .filter(
      (t): t is core.Track =>
        !!t &&
        core.trackView(t).format === "Sequencial" &&
        trackProgress(s, t, me.id).ids.includes(id),
    );
  if (trackId) {
    const t = s.tracks.find((t) => t.id === trackId);
    assert(
      t && core.trackAllows(s, c, t) && stageAvailable(s, t, me.id, id),
      "Conclua a etapa anterior para desbloquear este conteúdo.",
    );
  } else if (restricted.length)
    assert(
      restricted.some((t) => stageAvailable(s, t, me.id, id)),
      "Conclua a etapa anterior da trilha.",
    );
  return core.enroll(s, c, id) as V1State;
}
export function complete(
  s: V1State,
  c: Scope,
  id: string,
  lesson: string,
): V1State {
  guard(s, c);
  let next = core.completeLesson(s, c, id, lesson) as V1State;
  const e = next.enrollments.find((x) => x.id === id)!;
  const cfg = e.snapshot.completion;
  if (
    cfg &&
    (!cfg.allLessons || e.completedLessons.length === e.totalLessons) &&
    !cfg.practical &&
    !cfg.manual &&
    (!cfg.assessment ||
      core
        .allLessons(e.snapshot)
        .filter((l) => l.blocks.some((b) => b.kind === "Questionário"))
        .every((l) => e.attempts.some((a) => a.lesson === l.id && a.passed)))
  )
    next = core.completeConfigured(next, c, id) as V1State;
  return settle(next);
}
export function quiz(
  s: V1State,
  c: Scope,
  id: string,
  lesson: string,
  answers: Record<string, number>,
) {
  guard(s, c);
  return settle(core.checkQuiz(s, c, id, lesson, answers) as V1State);
}
export function reviewPractical(
  s: V1State,
  c: Scope,
  id: string,
  decision: "Aprovado" | "Ajustes solicitados" | "Rejeitado",
  comment: string,
): V1State {
  rhOnly(s, c);
  assert(decision === "Aprovado" || comment.trim(), "Informe a justificativa.");
  const e = s.enrollments.find((e) => e.id === id);
  assert(e, "Registro não encontrado.");
  const cfg = e.snapshot.completion;
  if (decision === "Aprovado" && cfg) {
    assert(
      !cfg.allLessons || e.completedLessons.length === e.totalLessons,
      "As aulas obrigatórias ainda não foram concluídas.",
    );
    assert(
      !cfg.assessment ||
        core
          .allLessons(e.snapshot)
          .filter((l) => l.blocks.some((b) => b.kind === "Questionário"))
          .every((l) => e.attempts.some((a) => a.lesson === l.id && a.passed)),
      "Avaliação ainda não aprovada.",
    );
  }
  const next = core.reviewProof(
    s,
    c,
    id,
    decision === "Aprovado",
    comment || "Conclusão validada pelo RH.",
  ) as V1State;
  if (decision === "Rejeitado")
    next.enrollments = next.enrollments.map((x) =>
      x.id === id ? { ...x, state: "Em andamento" } : x,
    );
  return settle(next);
}
function xp(
  s: V1State,
  person: string,
  source: string,
  kind: XPKind,
  at: string,
  points = s.points[kind],
) {
  const id = `${person}:${kind}:${source}`;
  if (!s.ledger.some((x) => x.id === id))
    s.ledger.push({ id, person, source, kind, points, at });
}
export function learningHistory(s: V1State, person: string) {
  return [
    ...s.enrollments
      .filter((e) => e.person === person && e.state === "Concluído")
      .map((e) => ({
        id: e.id,
        title: e.snapshot.title,
        minutes: e.snapshot.minutes,
        date: e.completedAt ?? e.joinedAt,
        source: "Catálogo",
        certificate: s.artifacts.find((a) => a.enrollment === e.id),
        kind: e.snapshot.kind,
      })),
    ...s.externalRequests
      .filter((r) => r.person === person && r.status === "Aprovado")
      .map((r) => ({
        id: r.id,
        title: r.title,
        minutes: r.minutes,
        date: r.date + "T12:00:00Z",
        source: r.institution,
        certificate: undefined,
        kind: "Treinamento externo",
      })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
export function badgeProgress(s: V1State, p: string, b: BadgeRule) {
  const completed = s.enrollments.filter(
    (e) => e.person === p && e.state === "Concluído",
  );
  switch (b.criterion) {
    case "courses":
      return completed.length;
    case "hours":
      return learningHistory(s, p).reduce((a, x) => a + x.minutes, 0) / 60;
    case "practical":
      return completed.filter(
        (e) =>
          e.snapshot.kind === "Atividade prática" ||
          e.snapshot.completion?.practical,
      ).length;
    case "tracks":
      return s.trackAwards.filter(
        (t) =>
          t.person === p &&
          s.tracks.find((x) => x.id === t.track)?.serviceOptional,
      ).length;
    case "perfect":
      return s.enrollments
        .filter((e) => e.person === p)
        .flatMap((e) => e.attempts)
        .filter((a) => a.correct === a.total && a.total > 0).length;
  }
}
export function settle(source: V1State): V1State {
  const s = structuredClone(source);
  for (const e of s.enrollments) {
    for (const lesson of e.completedLessons)
      xp(
        s,
        e.person,
        `${e.course}:${lesson}`,
        "lesson",
        e.completedAt ?? e.events.at(-1)?.at ?? e.joinedAt,
      );
    for (const a of e.attempts) {
      if (a.passed)
        xp(s, e.person, `${e.course}:${a.lesson}`, "assessment", a.at);
      if (a.correct === a.total && a.total > 0 && a.passed)
        xp(s, e.person, `${e.course}:${a.lesson}`, "perfect", a.at);
    }
    if (e.state === "Concluído") {
      if (e.snapshot.kind !== "Treinamento ao vivo")
        xp(
          s,
          e.person,
          e.course,
          "course",
          e.rewardedAt ?? e.completedAt ?? e.joinedAt,
          e.snapshot.xp ?? s.points.course,
        );
      if (
        e.snapshot.completion?.practical ||
        e.snapshot.kind === "Atividade prática"
      )
        xp(
          s,
          e.person,
          e.course,
          "practical",
          e.rewardedAt ?? e.completedAt ?? e.joinedAt,
        );
      if (e.snapshot.kind === "Treinamento ao vivo")
        xp(
          s,
          e.person,
          e.course,
          "live",
          e.rewardedAt ?? e.completedAt ?? e.joinedAt,
          e.snapshot.xp ?? s.points.live,
        );
    }
  }
  for (const j of s.trackJoins) {
    const t = s.tracks.find((t) => t.id === j.track);
    if (!t) continue;
    const p = trackProgress(s, t, j.person);
    if (
      p.total &&
      p.done === p.total &&
      !s.trackAwards.some((a) => a.person === j.person && a.track === j.track)
    ) {
      const view = core.trackView(t),
        at = new Date().toISOString(),
        minutes = p.ids.reduce(
          (n, id) =>
            n + (enrollmentFor(s, j.person, id)?.snapshot.minutes ?? 0),
          0,
        );
      s.trackAwards.push({
        id: `${j.person}:${j.track}`,
        person: j.person,
        track: j.track,
        at,
        name: j.title ?? view.name,
        minutes,
      });
      xp(s, j.person, j.track, "track", at, view.xp ?? s.points.track);
      if (view.certificate) {
        const student = s.people.find((p) => p.id === j.person);
        if (student)
          s.artifacts.push({
            id: `academy-track-certificate:${j.person}:${j.track}`,
            person: j.person,
            enrollment: "track:" + j.id,
            course: j.track,
            title: view.name,
            student: student.name,
            minutes,
            mode: "Certificado de conclusão",
            template: structuredClone(
              s.certificateTemplate ?? core.defaultCertificate,
            ),
            issuedAt: at,
            badge: "Trilha concluída",
          });
      }
    }
  }
  for (const p of s.people)
    for (const b of s.badges.filter((x) => x.active)) {
      if (
        badgeProgress(s, p.id, b) >= b.target &&
        !s.unlocks.some((u) => u.person === p.id && u.badge.id === b.id)
      )
        s.unlocks.push({
          id: `${p.id}:${b.id}`,
          person: p.id,
          badge: structuredClone(b),
          at: new Date().toISOString(),
        });
    }
  for (const e of s.enrollments.filter(
    (e) => e.state === "Concluído" && e.snapshot.badgeId,
  )) {
    const b = s.badges.find((b) => b.id === e.snapshot.badgeId && b.active);
    if (
      b &&
      !s.unlocks.some((u) => u.person === e.person && u.badge.id === b.id)
    )
      s.unlocks.push({
        id: `${e.person}:${b.id}`,
        person: e.person,
        badge: structuredClone(b),
        at: e.completedAt ?? new Date().toISOString(),
      });
  }
  for (const award of s.trackAwards) {
    const t = s.tracks.find((t) => t.id === award.track),
      b = s.badges.find((b) => b.id === t?.badgeId && b.active);
    if (
      b &&
      !s.unlocks.some((u) => u.person === award.person && u.badge.id === b.id)
    )
      s.unlocks.push({
        id: `${award.person}:${b.id}`,
        person: award.person,
        badge: structuredClone(b),
        at: award.at,
      });
  }
  return s;
}
export function ranking(s: V1State, period: string) {
  const totals = new Map<string, number>();
  for (const x of s.ledger.filter((x) => x.at.startsWith(period)))
    totals.set(x.person, (totals.get(x.person) ?? 0) + x.points);
  const rows = s.people
    .filter((p) => (totals.get(p.id) ?? 0) > 0)
    .map((p) => ({
      id: p.id,
      name: p.name,
      photo: p.photo,
      sector: p.sector,
      xp: totals.get(p.id)!,
    }))
    .sort(
      (a, b) =>
        b.xp - a.xp ||
        a.name.localeCompare(b.name, "pt-BR") ||
        a.id.localeCompare(b.id),
    );
  return rows.map((r, i) => ({
    ...r,
    position: rows.filter((x) => x.xp > r.xp).length + 1,
    index: i,
  }));
}
export function assignmentStatus(s: V1State, a: Assignment, person: string) {
  const done =
    a.kind === "course"
      ? s.enrollments.some(
          (e) =>
            e.person === person &&
            e.course === a.target &&
            e.state === "Concluído",
        )
      : s.trackAwards.some((t) => t.person === person && t.track === a.target);
  if (done) return "Concluído";
  if (a.due < dateNow()) return "Atrasado";
  const started =
    a.kind === "course"
      ? s.enrollments.some((e) => e.person === person && e.course === a.target)
      : s.trackJoins.some((j) => j.person === person && j.track === a.target);
  return started ? "Em andamento" : "Pendente";
}
export function assign(s: V1State, c: Scope, a: Assignment): V1State {
  guard(s, c);
  assert(admin(c) || c.leader, "Atribuição não autorizada.");
  assert(
    validDate(a.due) && a.people.length > 0,
    "Selecione o público e o prazo.",
  );
  const course = s.courses.find((x) => x.id === a.target),
    track = s.tracks.find((t) => t.id === a.target);
  for (const id of a.people) {
    const p = s.people.find((p) => p.id === id);
    assert(
      p && p.active !== false && p.contract !== "PJ" && mayManage(s, c, p),
      "Treinamentos obrigatórios são restritos a CLT/estágio do seu escopo.",
    );
    assert(
      a.kind === "course"
        ? course && courseAllowed(s, c, course, p)
        : track && core.trackAllows(s, c, track, p),
      "O treinamento não é elegível para todo o público selecionado.",
    );
  }
  assert(
    !s.assignments.some(
      (x) =>
        x.active &&
        x.target === a.target &&
        x.kind === a.kind &&
        x.people.some((id) => a.people.includes(id)),
    ),
    "Já existe uma atribuição ativa deste treinamento para este público.",
  );
  return {
    ...s,
    assignments: [
      {
        ...a,
        people: [...new Set(a.people)],
        by: c.name,
        createdAt: new Date().toISOString(),
      },
      ...s.assignments,
    ],
  };
}
export function saveExternal(
  s: V1State,
  c: Scope,
  r: ExternalRequest,
): V1State {
  guard(s, c);
  const p = ownLearner(s, c),
    old = s.externalRequests.find((x) => x.id === r.id);
  assert(
    p &&
      p.active !== false &&
      r.person === p.id &&
      (!old || old.person === p.id) &&
      (!old ||
        ["Rascunho", "Ajustes solicitados", "Rejeitado"].includes(old.status)),
    "Solicitação não editável neste perfil.",
  );
  assert(
    r.title.trim() &&
      r.institution.trim() &&
      r.description.trim() &&
      Number.isInteger(r.minutes) &&
      r.minutes > 0 &&
      validDate(r.date) &&
      r.date <= dateNow() &&
      r.file &&
      core.localUrl(r.file.url),
    "Preencha os dados e anexe o comprovante do treinamento realizado.",
  );
  assert(
    !s.externalRequests.some(
      (x) =>
        x.id !== r.id &&
        x.person === p.id &&
        x.title.trim().toLowerCase() === r.title.trim().toLowerCase() &&
        x.institution.trim().toLowerCase() ===
          r.institution.trim().toLowerCase() &&
        x.date === r.date,
    ),
    "Este treinamento já possui um registro ou solicitação.",
  );
  assert(
    !learningHistory(s, p.id).some(
      (h) =>
        h.title.trim().toLowerCase() === r.title.trim().toLowerCase() &&
        h.date.slice(0, 10) === r.date,
    ),
    "Este treinamento já consta no histórico individual.",
  );
  const next = {
    ...structuredClone(r),
    status: "Aguardando RH" as const,
    points: 0,
    history: [
      ...(old?.history ?? []),
      {
        at: new Date().toISOString(),
        by: c.name,
        text: r.description,
        status: "Enviado",
        file: r.file,
      },
    ],
  };
  return {
    ...s,
    externalRequests: [
      next,
      ...s.externalRequests.filter((x) => x.id !== r.id),
    ],
  };
}
export function reviewExternal(
  s: V1State,
  c: Scope,
  id: string,
  status: "Aprovado" | "Rejeitado" | "Ajustes solicitados",
  comment: string,
  points: number,
): V1State {
  rhOnly(s, c);
  const r = s.externalRequests.find((x) => x.id === id),
    p = s.people.find((p) => p.id === r?.person);
  assert(
    r && p && r.status === "Aguardando RH" && p.user !== c.user,
    "Solicitação não disponível para análise ou de sua própria autoria.",
  );
  assert(status === "Aprovado" || comment.trim(), "Informe a justificativa.");
  assert(Number.isInteger(points) && points >= 0, "Pontuação inválida.");
  const next = structuredClone(s),
    at = new Date().toISOString();
  next.externalRequests = next.externalRequests.map((x) =>
    x.id === id
      ? {
          ...x,
          status,
          points: status === "Aprovado" ? points : 0,
          approvedAt: status === "Aprovado" ? at : undefined,
          history: [
            ...x.history,
            {
              at,
              by: c.name,
              text: comment || "Treinamento aprovado pelo RH.",
              status,
            },
          ],
        }
      : x,
  );
  if (status === "Aprovado") xp(next, r.person, r.id, "external", at, points);
  return settle(next);
}
export function saveEvent(s: V1State, c: Scope, event: core.Session): V1State {
  management(s, c);
  assert(
    event.title.trim() &&
      event.instructor.trim() &&
      validDate(event.schedule.date) &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(event.schedule.time) &&
      Number.isInteger(event.schedule.duration) &&
      event.schedule.duration > 0 &&
      event.schedule.location.trim() &&
      event.audience.contracts.length,
    "Preencha título, instrutor, público, data, horário, duração e local.",
  );
  assert(
    event.schedule.format !== "Online" || core.safeUrl(event.schedule.location),
    "Informe um link válido.",
  );
  const courseId = event.course || `academy-event:${event.id}`;
  const data: core.CourseData = {
    title: event.title,
    description: event.description || event.title,
    kind: "Treinamento ao vivo",
    category: s.categories.find((x) => x.active)?.id ?? "technical",
    instructor: event.instructor,
    difficulty: "Fundamentos",
    minutes: event.schedule.duration,
    tags: [],
    cover: { theme: "ink", icon: "play" },
    audience: structuredClone(event.audience),
    modules: [
      {
        id: "event-module:" + event.id,
        name: "Material do encontro",
        lessons: [
          {
            id: "event-lesson:" + event.id,
            name: event.title,
            blocks: event.materials.length
              ? structuredClone(event.materials)
              : [
                  {
                    id: "event-text:" + event.id,
                    kind: "Texto",
                    text: event.description || "Treinamento coletivo.",
                  },
                ],
          },
        ],
      },
    ],
    awardMode: "Certificado de conclusão",
    certificate: structuredClone(core.defaultCertificate),
    featured: false,
    live: structuredClone(event.schedule),
    completion: {
      allLessons: false,
      assessment: false,
      practical: false,
      manual: true,
      minScore: 70,
      attempts: 3,
    },
  };
  const exists = s.courses.find((x) => x.id === courseId);
  let next: V1State = {
    ...s,
    courses: exists
      ? s.courses.map((x) =>
          x.id === courseId
            ? { ...x, published: data, version: x.version + 1 }
            : x,
        )
      : [
          {
            id: courseId,
            author: c.user,
            state: "Publicado",
            published: data,
            version: 1,
            events: [
              {
                id: uid(),
                at: new Date().toISOString(),
                by: c.name,
                text: "Evento disponibilizado pela gestão.",
              },
            ],
          },
          ...s.courses,
        ],
  };
  if (!event.required)
    next = {
      ...next,
      assignments: next.assignments.map((a) =>
        a.id === "event-required:" + event.id ? { ...a, active: false } : a,
      ),
    };
  if (event.required) {
    const people = s.people
      .filter(
        (p) =>
          p.active !== false &&
          p.contract !== "PJ" &&
          core.audienceAllows(event.audience, p),
      )
      .map((p) => p.id);
    if (people.length)
      next = {
        ...next,
        assignments: [
          ...next.assignments.filter(
            (a) => a.id !== "event-required:" + event.id,
          ),
          {
            id: "event-required:" + event.id,
            target: courseId,
            kind: "course",
            people,
            due: event.schedule.date,
            by: c.name,
            createdAt: new Date().toISOString(),
            active: true,
          },
        ],
      };
  }
  return {
    ...next,
    sessions: [
      {
        ...structuredClone(event),
        course: courseId,
        participants: [],
        present: [],
        events: [
          ...(s.sessions.find((x) => x.id === event.id)?.events ?? []),
          {
            id: uid(),
            at: new Date().toISOString(),
            by: c.name,
            text: "Agenda atualizada, sem controle de presença.",
          },
        ],
      },
      ...s.sessions.filter((x) => x.id !== event.id),
    ],
  };
}
export function manualConclusion(
  s: V1State,
  c: Scope,
  person: string,
  course: string,
  date: string,
  comment: string,
): V1State {
  rhOnly(s, c);
  const p = s.people.find((p) => p.id === person),
    x = s.courses.find((x) => x.id === course);
  assert(
    p &&
      x?.published &&
      courseAllowed(s, c, x, p) &&
      x.published.kind === "Treinamento ao vivo" &&
      x.published.live,
    "Selecione um profissional elegível e um treinamento coletivo.",
  );
  assert(
    validDate(date) &&
      date <= dateNow() &&
      core.sessionEnded({ schedule: x.published.live } as core.Session),
    "Aguarde a realização do treinamento.",
  );
  assert(comment.trim(), "Registre a justificativa da conclusão.");
  assert(
    !s.enrollments.some(
      (e) =>
        e.person === person && e.course === course && e.state === "Concluído",
    ),
    "Conclusão já registrada.",
  );
  const old = s.enrollments.find(
    (e) =>
      e.person === person && e.course === course && e.version === x.version,
  );
  const at = date + "T12:00:00Z",
    id = old?.id ?? uid(),
    e: core.Enrollment = {
      id,
      person,
      course,
      version: x.version,
      snapshot: structuredClone(old?.snapshot ?? x.published),
      totalLessons: old?.totalLessons ?? core.allLessons(x.published).length,
      completedLessons: old?.completedLessons ?? [],
      attempts: old?.attempts ?? [],
      state: "Concluído",
      joinedAt: old?.joinedAt ?? at,
      completedAt: at,
      rewardedAt: new Date().toISOString(),
      proof: old?.proof,
      proofHistory: old?.proofHistory,
      events: [
        ...(old?.events ?? []),
        { id: uid(), at: new Date().toISOString(), by: c.name, text: comment },
      ],
    };
  const next = {
    ...s,
    enrollments: [
      e,
      ...s.enrollments.filter(
        (v) =>
          !(
            v.course === course &&
            v.person === person &&
            v.version === x.version
          ),
      ),
    ],
  };
  if (x.published.awardMode !== "Nenhum documento")
    next.artifacts = [
      {
        id: "academy-artifact-" + id,
        person,
        enrollment: id,
        course,
        title: x.published.title,
        student: p.name,
        minutes: x.published.minutes,
        mode: x.published.awardMode,
        template: structuredClone(x.published.certificate),
        issuedAt: at,
        badge: "Treinamento concluído",
      },
      ...next.artifacts,
    ];
  return settle(next);
}
export function projected(s: V1State, c: Scope): V1State {
  guard(s, c);
  const me = ownLearner(s, c),
    ids = new Set(
      s.people
        .filter((p) => p.id === me?.id || mayManage(s, c, p))
        .map((p) => p.id),
    );
  if (admin(c)) return s;
  const courses = s.courses
    .filter((x) => courseAllowed(s, c, x) || (c.leader && x.author === c.user))
    .map((x) => ({
      ...x,
      draft: c.leader && x.author === c.user ? x.draft : undefined,
      events: c.leader && x.author === c.user ? x.events : [],
      published: x.published
        ? {
            ...structuredClone(x.published),
            modules: x.published.modules.map((m) => ({
              ...m,
              lessons: m.lessons.map((l) => ({
                ...l,
                blocks: l.blocks.map((b) =>
                  b.question
                    ? { ...b, question: { ...b.question, correct: -1 } }
                    : b,
                ),
              })),
            })),
          }
        : undefined,
    }));
  return {
    ...s,
    ledger: s.ledger.filter((x) => ids.has(x.person)),
    legacySessions: undefined,
    legacyIdentityMap: undefined,
    people: s.people.filter((p) => ids.has(p.id)),
    courses,
    tracks: s.tracks
      .filter(
        (t) => core.trackAllows(s, c, t) || (c.leader && t.author === c.user),
      )
      .map((t) =>
        c.leader && t.author === c.user
          ? t
          : { ...core.trackView(t), published: undefined },
      ),
    enrollments: s.enrollments
      .filter((e) => ids.has(e.person))
      .map((e) =>
        e.person === me?.id
          ? {
              ...e,
              snapshot: {
                ...e.snapshot,
                modules: s.courses.some(
                  (x) => x.id === e.course && courseAllowed(s, c, x),
                )
                  ? e.snapshot.modules.map((m) => ({
                      ...m,
                      lessons: m.lessons.map((l) => ({
                        ...l,
                        blocks: l.blocks.map((b) =>
                          b.question
                            ? { ...b, question: { ...b.question, correct: -1 } }
                            : b,
                        ),
                      })),
                    }))
                  : [],
                external: s.courses.some(
                  (x) => x.id === e.course && courseAllowed(s, c, x),
                )
                  ? e.snapshot.external
                  : undefined,
              },
            }
          : {
              ...e,
              attempts: [],
              proof: undefined,
              proofHistory: undefined,
              snapshot: { ...e.snapshot, modules: [] },
            },
      ),
    artifacts: s.artifacts.filter((a) => a.person === me?.id),
    trackJoins: s.trackJoins.filter((j) => ids.has(j.person)),
    grants: [],
    finance: undefined,
    recommendations: s.recommendations.filter((r) => r.person === me?.id),
    sessions: s.sessions
      .filter((x) => !!me && core.audienceAllows(x.audience, me))
      .map((x) => ({ ...x, participants: [], present: [], events: [] })),
    assignments: s.assignments
      .filter((a) => a.people.some((id) => ids.has(id)))
      .map((a) => ({ ...a, people: a.people.filter((id) => ids.has(id)) })),
    externalRequests: s.externalRequests
      .filter(
        (r) =>
          r.person === me?.id || (r.status === "Aprovado" && ids.has(r.person)),
      )
      .map((r) =>
        r.person === me?.id ? r : { ...r, file: undefined, history: [] },
      ),
    unlocks: s.unlocks.filter((u) => u.person === me?.id),
    trackAwards: s.trackAwards.filter((t) => ids.has(t.person)),
    events: [],
  };
}
