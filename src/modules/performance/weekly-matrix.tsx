"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/fields";
import { admin, dateNow, type Scope } from "../career/model";
import { prepareMatrix } from "./weekly-model";
import {
  goalScore,
  saveGoalResult,
  type GoalResult,
  type MonthlyState,
} from "./monthly-model";
import type { MonthlyAct } from "./monthly-forms";
import { grade } from "./monthly-charts";
export function WeeklyMatrix({
  state,
  scope,
  person,
  month,
  act,
}: {
  state: MonthlyState;
  scope: Scope;
  person: string;
  month: string;
  act: MonthlyAct;
}) {
  const [edit, setEdit] = useState<string>(),
    [actual, setActual] = useState(""),
    [expected, setExpected] = useState(""),
    [evidence, setEvidence] = useState(""),
    [note, setNote] = useState("");
  const prepared = useRef("");
  useEffect(() => {
    const key = person + month;
    if (prepared.current === key) return;
    prepared.current = key;
    void act((s) => prepareMatrix(s, scope, person, month));
  }, [act, scope, person, month]);
  const all = (state.goalResults ?? []).filter(
    (r) => r.person === person && r.start.startsWith(month),
  );
  const rows = all.filter(
    (r) => r.matrix || !all.some((x) => x.matrix && x.goal.id === r.goal.id),
  );
  const goals = [...new Set(rows.map((r) => r.goal.id))];
  const weeks = Math.ceil(
    new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate() /
      7,
  );
  const chosen = rows.find((r) => r.id === edit);
  function begin(r: GoalResult) {
    setEdit(r.id);
    setActual(r.actual === null ? "" : String(r.actual));
    setExpected(String(r.expected ?? r.goal.quantity));
    setEvidence(r.evidence);
    setNote(r.note);
  }
  const status = (r: GoalResult) =>
    r.start > dateNow()
      ? "Futura"
      : (r.expected ?? r.goal.quantity) === 0
        ? "Sem meta"
        : r.actual === null
          ? "Pendente"
          : r.actual >= (r.expected ?? r.goal.quantity)
            ? "Cumprida"
            : r.actual === 0
              ? "Não cumprida"
              : "Parcial";
  return (
    <section className="space-y-3 rounded-xl border bg-white p-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold">Acompanhamento semanal</h4>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            act(
              (s) => prepareMatrix(s, scope, person, month),
              "Matriz preparada.",
            )
          }
        >
          Preparar competência
        </Button>
      </header>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[650px] text-sm">
          <thead className="bg-stone-50">
            <tr>
              <th scope="col" className="p-2 text-left">
                Meta
              </th>
              {Array.from({ length: weeks }, (_, i) => (
                <th key={i} className="p-2">
                  Semana {i + 1}
                  <span className="block text-xs font-normal">
                    {i * 7 + 1}–
                    {Math.min(
                      i * 7 + 7,
                      new Date(
                        Number(month.slice(0, 4)),
                        Number(month.slice(5)),
                        0,
                      ).getDate(),
                    )}
                  </span>
                </th>
              ))}
              <th scope="col" className="p-2">
                Mês
              </th>
            </tr>
          </thead>
          <tbody>
            {goals.map((id) => {
              const group = rows.filter((r) => r.goal.id === id),
                g = group[0].goal;
              const totalExpected = group.reduce(
                  (n, r) => n + (r.expected ?? r.goal.quantity),
                  0,
                ),
                total = group
                  .filter((r) => r.actual !== null)
                  .reduce((n, r) => n + r.actual!, 0);
              return (
                <tr className="border-t" key={id}>
                  <th
                    scope="col"
                    className="max-w-40 p-2 text-left font-medium"
                  >
                    {g.name}
                    <span className="block text-xs font-normal">
                      {g.measure ?? "Quantitativo"} · Peso {g.weight}
                    </span>
                  </th>
                  {Array.from({ length: weeks }, (_, i) => {
                    const list = group.filter(
                      (r) =>
                        Math.floor((Number(r.start.slice(-2)) - 1) / 7) === i,
                    );
                    return (
                      <td className="p-1 align-top" key={i}>
                        {list.map((r) => (
                          <button
                            key={r.id}
                            onClick={() => begin(r)}
                            className={`w-full rounded-lg border p-2 text-left text-xs ${status(r) === "Cumprida" ? "border-emerald-200 bg-emerald-50" : status(r) === "Parcial" ? "border-amber-200 bg-amber-50" : status(r) === "Não cumprida" ? "border-rose-200 bg-rose-50" : "border-stone-100 bg-stone-50"}`}
                          >
                            <span className="block">
                              Meta <b>{r.expected ?? r.goal.quantity}</b>
                            </span>
                            <span className="block">
                              Realizado <b>{r.actual ?? "—"}</b>
                            </span>
                            <span className="mt-1 block">
                              {status(r)}
                              {r.validation ? " · Validado" : ""}
                            </span>
                          </button>
                        ))}
                      </td>
                    );
                  })}
                  <td className="p-2 text-center">
                    <strong>{grade(goalScore(group))}%</strong>
                    <span className="block text-xs">
                      {g.measure === "Percentual" || g.measure === "Qualitativo"
                        ? "Média ponderada"
                        : `${total} / ${totalExpected}`}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t bg-stone-50">
            <tr>
              <th scope="col" className="p-2 text-left">
                Desempenho
              </th>
              {Array.from({ length: weeks }, (_, i) => (
                <td key={i} className="p-2 text-center font-semibold">
                  {grade(
                    goalScore(
                      rows.filter(
                        (r) =>
                          Math.floor((Number(r.start.slice(-2)) - 1) / 7) === i,
                      ),
                    ),
                  )}
                  %
                </td>
              ))}
              <td className="p-2 text-center font-semibold text-primary">
                {grade(goalScore(rows))}%
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      {!rows.length && (
        <p className="text-sm">
          Prepare a competência para distribuir as metas configuradas.
        </p>
      )}
      {chosen && (
        <form
          className="grid gap-3 rounded-xl border border-orange-200 bg-orange-50/30 p-3 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await act((s) =>
                saveGoalResult(
                  s,
                  scope,
                  chosen.id,
                  Number(actual),
                  evidence,
                  note,
                  admin(scope) ? Number(expected) : undefined,
                ),
              )
            )
              setEdit(undefined);
          }}
        >
          <h5 className="font-semibold sm:col-span-2">
            {chosen.goal.name} · Semana{" "}
            {Math.floor((Number(chosen.start.slice(-2)) - 1) / 7) + 1}
          </h5>
          <label className="text-sm">
            Previsto
            <Input
              required
              type="number"
              min="0"
              step="0.01"
              disabled={!admin(scope)}
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
            />
          </label>
          <label className="text-sm">
            Realizado
            <Input
              required
              type="number"
              min="0"
              max={
                chosen.goal.measure === "Qualitativo"
                  ? 10
                  : chosen.goal.measure === "Percentual"
                    ? 100
                    : undefined
              }
              step="0.01"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
            />
          </label>
          <label className="text-sm">
            Evidências
            <Textarea
              required={chosen.goal.evidence}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
            />
          </label>
          <label className="text-sm">
            Observações
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit">Salvar resultado</Button>
            {admin(scope) && (
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  if (
                    await act(
                      (s) =>
                        saveGoalResult(
                          s,
                          scope,
                          chosen.id,
                          chosen.actual,
                          chosen.evidence,
                          chosen.note,
                          Number(expected),
                        ),
                      "Distribuição salva.",
                    )
                  )
                    setEdit(undefined);
                }}
              >
                Salvar distribuição
              </Button>
            )}
            {admin(scope) && (
              <Button
                type="button"
                disabled={!actual || (chosen.goal.evidence && !evidence.trim())}
                onClick={async () => {
                  if (
                    await act((s) =>
                      saveGoalResult(
                        s,
                        scope,
                        chosen.id,
                        Number(actual),
                        evidence,
                        note,
                        Number(expected),
                        true,
                      ),
                    )
                  )
                    setEdit(undefined);
                }}
              >
                Validar resultado
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEdit(undefined)}
            >
              Fechar
            </Button>
          </div>
          <details className="sm:col-span-2">
            <summary>Histórico de alterações e validações</summary>
            {chosen.validation && (
              <p className="text-sm">
                Validado por {chosen.validation.by} ·{" "}
                {new Date(chosen.validation.at).toLocaleString("pt-BR")}
              </p>
            )}
            {chosen.changes?.map((v, i) => (
              <p key={i} className="mt-2 text-xs">
                {new Date(v.at).toLocaleString("pt-BR")} · {v.by} · Previsto{" "}
                {v.expected} · Realizado {v.actual ?? "—"}
                {v.validated ? " · Validado" : ""} · {v.evidence} · {v.note}
              </p>
            ))}
          </details>
        </form>
      )}
    </section>
  );
}
