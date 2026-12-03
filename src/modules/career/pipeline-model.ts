import type { Scope } from "./model";
import { assert } from "./model";
import type { Evolution, Plan } from "./path-model";
import {
  eligiblePeople,
  registerEvolution,
  implementEvolution,
} from "./path-model";
import type { Registry, Contract } from "../people/registry";
import { current } from "../people/registry";
export type Phase = { id: string; name: string; color: string };
export type Indication = {
  id: string;
  personId: string;
  personName: string;
  sector: string;
  before: Contract;
  revisions?: { at: string; before: Contract }[];
  kind: Evolution["kind"];
  possibility: string;
  levelId: string;
  positionId: string;
  sectorId: string;
  amount?: number;
  declaredCurrentAmount?: number;
  reason: string;
  evidence: string;
  waiting: string;
  reviewDate: string;
  notes: string;
  effectiveDate: string;
  phase: string;
  createdBy: string;
  lastEditedBy?: string;
  approvedBy?: string;
  archived?: boolean;
  implemented?: Evolution;
  events: { at: string; author: string; text: string }[];
};
export type Pipeline = { version: 1; phases: Phase[]; items: Indication[] };
export const directorAccess = (s: Scope) =>
  assert(s.director, "Pipeline confidencial: acesso exclusivo da Diretoria.");
export function pipelineKey(s: Scope) {
  directorAccess(s);
  return `career-director-pipeline-v1:${s.key}`;
}
export function seedPipeline(plan: Plan): Pipeline {
  return {
    version: 1,
    phases: [
      { id: "indicated", name: "Indicados", color: "#a8a29e" },
      { id: "following", name: "Em acompanhamento", color: "#fb923c" },
      { id: "waiting", name: "Aguardando oportunidade", color: "#fbbf24" },
      { id: "approved", name: "Aprovados", color: "#34d399" },
      { id: "implemented", name: "Efetivados", color: "#78716c" },
    ],
    items: plan.evolutions.map((e) => ({
      id: e.id,
      personId: e.personId,
      personName: e.personName,
      sector: e.before.department,
      before: e.before,
      kind: e.kind,
      possibility: e.after.levelName,
      levelId: e.after.levelId,
      positionId: e.after.positionId,
      sectorId: e.after.sectorId,
      amount: e.after.amount,
      reason: e.reason,
      evidence: "",
      waiting: "",
      reviewDate: "",
      notes: "",
      effectiveDate: e.planned,
      phase:
        e.status === "Efetivado"
          ? "implemented"
          : e.status === "Aprovado"
            ? "approved"
            : "indicated",
      createdBy: e.by,
      approvedBy: e.approvedBy,
      archived: e.status === "Reprovado",
      implemented: e.status === "Efetivado" ? e : undefined,
      events: e.events,
    })),
  };
}
export function saveIndication(
  p: Pipeline,
  r: Registry,
  s: Scope,
  value: Indication,
): Pipeline {
  directorAccess(s);
  const old = p.items.find((i) => i.id === value.id);
  assert(
    !old?.implemented,
    "Registros efetivados preservam os dados originais.",
  );
  const person = eligiblePeople(r, s.org).find((x) => x.id === value.personId);
  assert(person, "Selecione um colaborador CLT ou estagiário ativo.");
  assert(value.reason.trim(), "Informe a justificativa da indicação.");
  assert(
    value.amount === undefined ||
      (Number.isSafeInteger(value.amount) && value.amount >= 0),
    "Confira a remuneração proposta.",
  );
  const item = {
    ...value,
    personName: person.name,
    sector: current(person)!.department,
    before: structuredClone(current(person)!),
    revisions:
      old && JSON.stringify(old.before) !== JSON.stringify(current(person))
        ? [
            ...(old.revisions ?? []),
            {
              at: new Date().toISOString(),
              before: structuredClone(old.before),
            },
          ]
        : old?.revisions,
    createdBy: old?.createdBy ?? s.user,
    lastEditedBy: s.user,
    approvedBy: undefined,
    events: [
      ...(old?.events ?? []),
      {
        at: new Date().toISOString(),
        author: s.name,
        text: old
          ? "Análise atualizada; validação anterior retirada."
          : "Indicação confidencial registrada.",
      },
    ],
  };
  return {
    ...p,
    items: old
      ? p.items.map((i) => (i.id === item.id ? item : i))
      : [item, ...p.items],
  };
}
export function moveIndication(
  p: Pipeline,
  s: Scope,
  id: string,
  phase: string,
): Pipeline {
  directorAccess(s);
  const item = p.items.find((i) => i.id === id);
  assert(
    item && !item.implemented && !item.archived,
    "Esta análise não pode ser movimentada.",
  );
  assert(
    p.phases.some((f) => f.id === phase),
    "Fase não encontrada.",
  );
  assert(
    phase !== "implemented",
    "Use a ação explícita Efetivar. Mover um card não altera cadastros.",
  );
  return {
    ...p,
    items: p.items.map((i) =>
      i.id === id
        ? {
            ...i,
            phase,
            events: [
              ...i.events,
              {
                at: new Date().toISOString(),
                author: s.name,
                text: `Movido para ${p.phases.find((f) => f.id === phase)!.name}. Sem efeito cadastral.`,
              },
            ],
          }
        : i,
    ),
  };
}
export function completeProposal(
  item: Indication,
  plan: Plan,
  r: Registry,
  s: Scope,
): Evolution {
  directorAccess(s);
  assert(
    item.levelId && item.amount !== undefined && item.effectiveDate,
    "Defina nível, remuneração e data antes da validação.",
  );
  const level = plan.levels.find((l) => l.id === item.levelId && !l.archived);
  assert(level, "Nível indisponível.");
  const result = registerEvolution(
    {
      ...plan,
      evolutions: plan.evolutions.filter((e) => e.personId !== item.personId),
    },
    r,
    s,
    {
      id: item.id,
      personId: item.personId,
      kind: item.kind,
      planned: item.effectiveDate,
      currentAmount: item.declaredCurrentAmount,
      reason: item.reason,
      after: {
        sectorId: item.sectorId,
        sectorName: "",
        positionId: item.positionId,
        positionName: "",
        levelId: item.levelId,
        levelName: level.name,
        path: level.path,
        intern: level.intern,
        hours: level.intern
          ? item.before.terms.hours === "20"
            ? 4
            : 6
          : undefined,
        amount: item.amount,
      },
    },
  );
  return { ...result.evolutions[0], before: item.before, by: item.createdBy };
}
export function approveIndication(
  p: Pipeline,
  plan: Plan,
  r: Registry,
  s: Scope,
  id: string,
): Pipeline {
  directorAccess(s);
  const item = p.items.find((i) => i.id === id);
  assert(item && !item.implemented && !item.archived, "Análise indisponível.");
  assert(
    item.createdBy !== s.user && item.lastEditedBy !== s.user,
    "A validação deve ser feita por outra pessoa da Diretoria, sem autoaprovação.",
  );
  completeProposal(item, plan, r, s);
  return {
    ...p,
    items: p.items.map((i) =>
      i.id === id
        ? {
            ...i,
            approvedBy: s.user,
            phase: "approved",
            events: [
              ...i.events,
              {
                at: new Date().toISOString(),
                author: s.name,
                text: "Proposta validada pela Diretoria.",
              },
            ],
          }
        : i,
    ),
  };
}
export function applyIndication(
  p: Pipeline,
  plan: Plan,
  r: Registry,
  s: Scope,
  id: string,
): { pipeline: Pipeline; registry: Registry } {
  directorAccess(s);
  const item = p.items.find((i) => i.id === id);
  assert(
    item &&
      !item.implemented &&
      !item.archived &&
      item.phase === "approved" &&
      item.approvedBy &&
      item.approvedBy !== item.createdBy &&
      item.approvedBy !== item.lastEditedBy,
    "É necessária validação independente da proposta.",
  );
  const evolution = {
    ...completeProposal(item, plan, r, s),
    status: "Aprovado" as const,
    approvedBy: item.approvedBy,
  };
  const applied = implementEvolution(
    { ...plan, evolutions: [evolution] },
    r,
    s,
    id,
  );
  const effect = applied.plan.evolutions[0];
  return {
    registry: applied.registry,
    pipeline: {
      ...p,
      items: p.items.map((i) =>
        i.id === id
          ? {
              ...i,
              phase: "implemented",
              implemented: effect,
              events: [...i.events, ...effect.events.slice(-1)],
            }
          : i,
      ),
    },
  };
}
