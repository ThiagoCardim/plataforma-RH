import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { demoHomeOffice } from "@/modules/home-office/fixtures";
import {
  type Scope, type State, type Person, type Period,
  day, shift, key, occurrence, occurrences, blank, addAgreement, endAgreement,
  registerDay, approveDay, cancelOrSwap, saveReport, validatePayload,
  submissionStatus, reviewReport, reviewStatus, appendOwnNote, editRules,
  project, reportRows, decideRequest, upgradeHome,
} from "@/modules/home-office/model";

const now = new Date("2026-12-16T15:00:00Z"), today = day(now);
const rh: Scope = { user: "rh", name: "RH", mode: "rh", org: "org-test", key: "test" };
const employee: Scope = { ...rh, user: "employee", name: "Profissional", mode: "professional" };
const leader: Scope = { ...rh, user: "leader", name: "Liderança", mode: "leader" };
const director: Scope = { ...rh, user: "director", name: "Diretoria", mode: "director" };
const person = (id: string, user: string, supervisor: string, isLeader = false): Person => ({
  id, user, org: rh.org, name: id, sector: "Engenharia", contract: "CLT",
  leader: supervisor, leaderName: supervisor, isLeader,
});
const own = "employee-record", lead = "leader-record", other = "other-record";
const sample = (): State => ({
  version: 1, org: rh.org,
  people: [person(own, employee.user, leader.user), person(lead, leader.user, director.user, true), person(other, "other", "other-leader")],
  agreements: [], exceptions: [], reports: [], rules: [], events: [],
});
const request = (s: State, scope = employee, id = own, date = today, period: Period = "Dia completo") =>
  registerDay(s, scope, { person: id, date, period, reason: "Necessidade pontual", signal: true }, now);
const approved = (s = sample(), scope = employee, id = own, date = today) => {
  const pending = request(s, scope, id, date);
  return approveDay(pending, rh, pending.exceptions.at(-1)!.id, now);
};
const full = (period: Period = "Dia completo") => {
  const p = blank(period);
  p.activities = p.activities.map(a => ({ ...a, project: "Projeto", work: "Revisão", result: "Entrega concluída" }));
  return p;
};
describe("Home Office: solicitações pontuais", () => {
  it("does not seed recurring agreements in the actual demo", () => {
    expect(demoHomeOffice(rh, now).agreements).toEqual([]);
  });
  it("blocks new recurring agreements, including RH", () => {
    for (const mode of ["Híbrido fixo", "Remoto permanente"] as const)
      expect(() => addAgreement(sample(), rh, { person: own, mode, start: today, end: shift(today, 30), weekdays: [1], period: "Manhã" }, now)).toThrow("Acordos recorrentes");
  });
  it("preserves legacy agreements without generating new occurrences", () => {
    const s = sample();
    s.agreements.push({ id: "legacy", person: own, mode: "Híbrido fixo", start: today, end: shift(today, 30), weekdays: [3], period: "Dia completo", rule: "", by: rh.user, at: now.toISOString() });
    expect(occurrences(s, today, shift(today, 7))).toEqual([]);
    const ended = endAgreement(s, rh, "legacy", shift(today, 7), now);
    expect(ended.agreements[0].end).toBe(shift(today, 6));
    expect(ended.events[0].text).toContain("Vigência original");
    expect(upgradeHome(s).agreements).toEqual(s.agreements);
  });
  it("requires own request and records the authenticated author", () => {
    const s = request(sample(), employee, own, today, "Tarde");
    expect(s.exceptions[0].by).toBe(employee.user);
    expect(occurrence(s, own, today)?.period).toBe("Tarde");
    expect(() => request(sample(), employee, other)).toThrow("escopo");
    expect(() => registerDay(sample(), rh, { person: own, date: today, period: "Tarde", reason: "Teste", signal: false }, now)).toThrow("autorizar");
  });
  it("requires RH approval before a report is due", () => {
    const s = request(sample());
    const id = s.exceptions[0].id;
    expect(occurrence(s, own, today)?.status).toBe("Pendente");
    expect(occurrence(s, own, today)?.requiresReport).toBe(false);
    expect(reportRows(s, today, today)).toEqual([]);
    expect(() => approveDay(s, leader, id, now)).toThrow("escopo");
    const a = approveDay(s, rh, id, now);
    expect(occurrence(a, own, today)?.requiresReport).toBe(true);
    expect(occurrence(a, own, today)?.approvedBy).toBe(rh.user);
    expect(() => approveDay(a, rh, id, now)).toThrow("expirada");
  });
  it("rejects duplicate dates, both pending and authorized", () => {
    for (const s of [request(sample()), approved()])
      expect(() => request(s)).toThrow("Já existe");
  });
  it("rejects retroactive requests", () => {
    expect(() => request(sample(), employee, own, shift(today, -1))).toThrow("hoje");
  });
  it("allows RH refusal with a reason and preserves the decision", () => {
    const s = request(sample());
    const id = s.exceptions[0].id;
    expect(() => decideRequest(s, rh, id, "Recusada", now)).toThrow("motivo");
    expect(() => decideRequest(s, leader, id, "Recusada", now, "Motivo")).toThrow("autorizada");
    const refused = decideRequest(s, rh, id, "Recusada", now, "Motivo");
    expect(occurrence(refused, own, today)?.status).toBe("Recusada");
    expect(refused.exceptions[0].decisionNote).toBe("Motivo");
  });
  it("swaps a single authorized occurrence while preserving independent dates", () => {
    const next = shift(today, 7);
    const s = approved(approved(), employee, own, next);
    const changed = cancelOrSwap(s, rh, own, today, "Troca", shift(today, 2), now);
    expect(occurrence(changed, own, today)?.status).toBe("Cancelado");
    expect(occurrence(changed, own, shift(today, 2))?.requiresReport).toBe(true);
    expect(occurrence(changed, own, next)).toEqual(occurrence(s, own, next));
  });
  it("blocks swaps into occupied dates and cancellation of submitted originals", () => {
    const s = approved(approved(), employee, own, shift(today, 1));
    expect(() => cancelOrSwap(s, rh, own, today, "Colisão", shift(today, 1), now)).toThrow("Já existe");
    const sent = saveReport(s, employee, own, today, full(), true, now);
    expect(() => cancelOrSwap(sent, rh, own, today, "Excluir", undefined, now)).toThrow("original");
    expect(() => decideRequest(sent, rh, s.exceptions[0].id, "Cancelado", now)).toThrow("Preserve");
  });
});
describe("Home Office: relatórios e acesso", () => {
  it("uses Sao Paulo at the midnight boundary", () => {
    expect(day(new Date("2026-12-17T02:59:59.999Z"))).toBe(today);
    expect(day(new Date("2026-12-17T03:00:00Z"))).toBe(shift(today, 1));
    expect(() => saveReport(approved(), employee, own, today, full(), true, new Date("2026-12-17T02:59:59.999Z"))).not.toThrow();
    expect(() => saveReport(approved(), employee, own, today, full(), true, new Date("2026-12-17T03:00:00Z"))).toThrow("próprio dia");
  });
  it("blocks future drafts and submissions", () => {
    const date = shift(today, 1);
    const s = approved(sample(), employee, own, date);
    for (const submit of [false, true])
      expect(() => saveReport(s, employee, own, date, full(), submit, now)).toThrow("próprio dia");
  });
  for (const period of ["Manhã", "Tarde", "Dia completo"] as Period[])
    it("validates the required periods: " + period, () => {
      expect(() => validatePayload(full(period), period)).not.toThrow();
      expect(() => validatePayload(full(period === "Dia completo" ? "Manhã" : "Dia completo"), period)).toThrow();
    });
  it("requires concrete content and safe references", () => {
    const p = full(); p.activities[0].result = "";
    expect(() => validatePayload(p, "Dia completo")).toThrow("resultado");
    const q = full(); q.hasBlocker = true;
    expect(() => validatePayload(q, "Dia completo")).toThrow("pendência");
    q.blocker = "Aguardando material"; q.activities[0].reference = "javascript:alert(1)";
    expect(() => validatePayload(q, "Dia completo")).toThrow("HTTP");
  });
  it("keeps original payload immutable and prevents overwrite", () => {
    const input = full(), s = saveReport(approved(), employee, own, today, input, true, now);
    input.activities[0].result = "Mutação externa";
    expect(s.reports[0].original?.payload.activities[0].result).toBe("Entrega concluída");
    expect(() => saveReport(s, employee, own, today, full(), false, now)).toThrow("sobrescrito");
  });
  it("preserves the overdue status when a justification is added", () => {
    const s = approved();
    const later = new Date("2026-12-17T15:00:00Z");
    const noted = appendOwnNote(s, employee, own, today, "Justificativa", later);
    const r = noted.reports[0];
    expect(r.original).toBeUndefined();
    expect(submissionStatus(r.occurrence, r, later)).toBe("Não entregue no prazo");
    expect(r.notes[0].kind).toBe("Justificativa de atraso");
  });
  it("allows direct leader validation without RH revalidation or self approval", () => {
    const s = saveReport(approved(), employee, own, today, full(), true, now);
    const id = key(own, today);
    expect(() => reviewReport(s, employee, id, "approve", "", now)).toThrow("autovalidação");
    expect(() => reviewReport(s, rh, id, "approve", "", now)).toThrow("etapa");
    const validated = reviewReport(s, leader, id, "approve", "", now);
    expect(reviewStatus(validated.reports[0])).toBe("Validado");
    expect(() => reviewReport(validated, leader, id, "approve", "", now)).toThrow("etapa");
  });
  it("requires director review for a leadership report", () => {
    const s = saveReport(approved(sample(), leader, lead), leader, lead, today, full(), true, now);
    const id = key(lead, today);
    expect(reviewStatus(s.reports[0], s.people[1])).toBe("Aguardando Diretoria");
    expect(() => reviewReport(s, rh, id, "approve", "", now)).toThrow("etapa");
    expect(reviewStatus(reviewReport(s, director, id, "approve", "", now).reports[0])).toBe("Validado");
  });
  it("preserves original during clarification and subsequent review", () => {
    let s = saveReport(approved(), employee, own, today, full(), true, now);
    const id = key(own, today), original = structuredClone(s.reports[0].original);
    s = reviewReport(s, leader, id, "clarify", "Qual versão?", now);
    expect(reviewStatus(s.reports[0])).toBe("Ajustes solicitados");
    expect(() => reviewReport(s, leader, id, "approve", "", now)).toThrow("Revisão");
    s = appendOwnNote(s, employee, own, today, "Primeira versão", new Date("2026-12-17T15:00:00Z"));
    expect(s.reports[0].original).toEqual(original);
    expect(s.reports[0].notes.at(-1)?.kind).toBe("Complementação");
    expect(reviewStatus(s.reports[0])).toBe("Aguardando liderança");
  });
  it("projects own and team records and rejects cross-organization operations", () => {
    const s = approved();
    expect(project(s, employee).people.map(p => p.id)).toEqual([own]);
    expect(project(s, leader).people.map(p => p.id)).toEqual([own, lead]);
    expect(() => saveReport(s, employee, other, today, full(), true, now)).toThrow("escopo");
    expect(() => project(s, { ...rh, org: "other-org" })).toThrow("Organização");
    expect(() => request(s, { ...employee, org: "other-org" })).toThrow("Organização");
  });
  it("versions rules without modifying existing reports", () => {
    let s = saveReport(approved(), employee, own, today, full(), true, now);
    const old = structuredClone(s.reports[0]);
    s = editRules(s, rh, "Nova regra", now);
    expect(s.rules).toHaveLength(1);
    expect(s.reports[0]).toEqual(old);
    s = request(s, employee, own, shift(today, 1));
    expect(occurrence(s, own, shift(today, 1))?.rule).toBe(s.rules[0].id);
    expect(() => editRules(s, employee, "Não autorizado", now)).toThrow("Somente RH");
  });
});
