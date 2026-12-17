import { assert, dateNow, uid, type Scope } from "../career/model";
import {
  mayEdit,
  mayAct,
  type Pdi,
  type PdiState,
  type PlanContent,
} from "./model";
export const startOf = (p: Pdi) => p.published?.start ?? p.cycle.start;
export const endOf = (p: Pdi) => p.published?.end ?? p.cycle.end;
export const activePlan = (p: Pdi, today = dateNow()) =>
  !!p.published &&
  p.status !== "Concluído" &&
  startOf(p) <= today &&
  endOf(p) >= today;
export function pendingMonths(p: Pdi) {
  if (!p.published || p.status === "Concluído" || startOf(p) > dateNow())
    return [];
  const months: string[] = [];
  let [year, month] = startOf(p).slice(0, 7).split("-").map(Number);
  const last = (endOf(p) < dateNow() ? endOf(p) : dateNow()).slice(0, 7);
  for (let count = 0; count < 1200; count++) {
    const value = `${year}-${String(month).padStart(2, "0")}`;
    if (value > last) break;
    if (!(p.checkins ?? []).some((c) => c.month === value)) months.push(value);
    month++;
    if (month === 13) {
      month = 1;
      year++;
    }
  }
  return months;
}
export function monthlyPending(p: Pdi) {
  return pendingMonths(p).length > 0;
}

function patch(
  s: PdiState,
  c: Scope,
  p: Pdi,
  data: Partial<Pdi>,
  text: string,
): PdiState {
  assert(s.org === c.org, "Organização não autorizada.");
  return {
    ...s,
    plans: s.plans.map((x) =>
      x.id !== p.id
        ? x
        : {
            ...p,
            ...data,
            history: [
              ...p.history,
              { id: uid(), at: new Date().toISOString(), by: c.name, text },
            ],
          },
    ),
  };
}
export function planDraft(
  s: PdiState,
  c: Scope,
  personId: string,
  content: PlanContent,
  id?: string,
  send = false,
) {
  const person = s.people.find((x) => x.id === personId);
  assert(
    c.leader &&
      person?.org === c.org &&
      person.contract !== "PJ" &&
      person.leader === c.user &&
      person.user !== c.user,
    "Somente a liderança responsável elabora o plano.",
  );
  assert(
    content.objective.trim() &&
      content.competencies?.trim() &&
      content.start &&
      content.end &&
      /^\d{4}-\d{2}-\d{2}$/.test(content.start) &&
      /^\d{4}-\d{2}-\d{2}$/.test(content.end) &&
      content.start <= content.end,
    "Informe objetivo, competências e período válido.",
  );
  assert(
    content.actions.length &&
      content.actions.every(
        (a) =>
          a.title.trim() &&
          a.responsible?.trim() &&
          a.due >= content.start! &&
          a.due <= content.end!,
      ),
    "Inclua ações com responsável e prazo dentro do período.",
  );
  const old = s.plans.find((p) => p.id === id);
  if (old)
    assert(
      mayEdit(s, c, old) && old.status !== "Concluído",
      "Plano indisponível para edição.",
    );
  const draft = structuredClone(content);
  draft.actions = draft.actions.map((a) => {
    const live = old?.published?.actions.find((x) => x.id === a.id);
    return {
      ...a,
      done: live?.done ?? false,
      evidence: live?.evidence ?? [],
      submittedAt: live?.submittedAt,
      validatedBy: live?.validatedBy,
    };
  });
  const p: Pdi = old ?? {
    id: uid(),
    person: personId,
    leader: c.user,
    cycle: {
      id: uid(),
      name: "Período individual",
      start: content.start,
      end: content.end,
      status: "Ativo",
    },
    status: "Rascunho",
    versions: [],
    feedbacks: [],
    history: [],
  };
  const base = old ? s : { ...s, plans: [p, ...s.plans] };
  return patch(
    base,
    c,
    p,
    { draft, status: send ? "Em aprovação" : "Rascunho" },
    send ? "Plano encaminhado ao RH." : "Rascunho salvo.",
  );
}
export function approveDraft(
  s: PdiState,
  c: Scope,
  id: string,
  approve: boolean,
  comment: string,
) {
  const p = s.plans.find((x) => x.id === id);
  assert(
    c.rh && p?.status === "Em aprovação" && p.draft,
    "Somente RH revisa planos encaminhados.",
  );
  assert(
    p.leader !== c.user &&
      s.people.find((x) => x.id === p.person)?.user !== c.user,
    "Não é permitida autoaprovação.",
  );
  assert(approve || comment.trim(), "Informe os ajustes necessários.");
  if (!approve)
    return patch(
      s,
      c,
      p,
      { status: "Ajustes solicitados" },
      `Ajustes solicitados: ${comment}`,
    );
  const content = structuredClone(p.draft),
    start = content.start ?? p.cycle.start,
    end = content.end ?? p.cycle.end;
  assert(
    !s.plans.some(
      (x) =>
        x.id !== id &&
        x.person === p.person &&
        x.published &&
        x.status !== "Concluído" &&
        start <= endOf(x) &&
        end >= startOf(x),
    ),
    "O período se sobrepõe a outro plano aprovado. Ajuste as datas para garantir continuidade.",
  );
  content.actions = content.actions.map((a) => {
    const live = p.published?.actions.find((x) => x.id === a.id);
    return live
      ? {
          ...a,
          done: live.done,
          evidence: live.evidence,
          submittedAt: live.submittedAt,
          validatedBy: live.validatedBy,
        }
      : a;
  });
  return patch(
    s,
    c,
    p,
    {
      status: "Aprovado",
      published: content,
      versions: [
        ...p.versions,
        {
          number: p.versions.length + 1,
          at: new Date().toISOString(),
          by: c.name,
          content: structuredClone(content),
        },
      ],
    },
    `RH aprovou o plano. ${comment}`,
  );
}
export function submitAction(
  s: PdiState,
  c: Scope,
  id: string,
  actionId: string,
  decision?: boolean,
) {
  const p = s.plans.find((x) => x.id === id);
  assert(
    p && mayAct(s, c, p) && startOf(p) <= dateNow(),
    "Ação indisponível neste período.",
  );
  const action = p.published!.actions.find((a) => a.id === actionId);
  assert(action, "Ação não encontrada.");
  if (decision !== undefined)
    assert(
      mayEdit(s, c, p) && action.submittedAt,
      "Somente a liderança valida ações encaminhadas.",
    );
  else
    assert(
      !action.done && (!action.evidenceRequired || action.evidence.length > 0),
      "Adicione a evidência exigida.",
    );
  const next = {
    ...action,
    submittedAt:
      decision === false
        ? undefined
        : (action.submittedAt ?? new Date().toISOString()),
    done: decision === true,
    validatedBy: decision === true ? c.name : undefined,
    completedAt: decision === true ? new Date().toISOString() : undefined,
  };
  return patch(
    s,
    c,
    p,
    {
      published: {
        ...p.published!,
        actions: p.published!.actions.map((a) =>
          a.id === actionId ? next : a,
        ),
      },
    },
    decision === undefined
      ? "Ação enviada para validação."
      : decision
        ? "Ação validada pela liderança."
        : "Ação devolvida para complementação.",
  );
}
export function checkin(
  s: PdiState,
  c: Scope,
  id: string,
  entry: NonNullable<Pdi["checkins"]>[number],
) {
  const p = s.plans.find((x) => x.id === id);
  assert(
    p &&
      mayEdit(s, c, p) &&
      p.published &&
      p.status !== "Concluído" &&
      startOf(p) <= dateNow(),
    "Acompanhamento exclusivo da liderança responsável.",
  );
  assert(
    entry.evolution.trim() &&
      entry.guidance.trim() &&
      entry.next >= dateNow() &&
      entry.month >= startOf(p).slice(0, 7) &&
      entry.month <= dateNow().slice(0, 7) &&
      entry.month <= endOf(p).slice(0, 7),
    "Informe competência válida, evolução, orientações e próxima data.",
  );
  return patch(
    s,
    c,
    p,
    {
      checkins: [
        ...(p.checkins ?? []),
        { ...entry, id: uid(), at: new Date().toISOString(), by: c.name },
      ],
    },
    "Acompanhamento mensal registrado.",
  );
}
export function finish(
  s: PdiState,
  c: Scope,
  id: string,
  entry: NonNullable<Pdi["final"]>,
) {
  const p = s.plans.find((x) => x.id === id);
  assert(
    p &&
      mayEdit(s, c, p) &&
      p.published &&
      p.status !== "Concluído" &&
      startOf(p) <= dateNow(),
    "Encerramento exclusivo da liderança.",
  );
  assert(
    entry.assessment.trim() &&
      entry.results.trim() &&
      entry.competencies.trim(),
    "Preencha a avaliação final, os resultados e as competências.",
  );
  return patch(
    s,
    c,
    p,
    {
      status: "Concluído",
      final: { ...entry, at: new Date().toISOString(), by: c.name },
    },
    "Plano encerrado com avaliação final. Sem efeito sobre cargo ou remuneração.",
  );
}
