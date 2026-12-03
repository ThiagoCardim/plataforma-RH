"use client";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
import { WeeklyMatrix } from "./weekly-matrix";
import { WallPhoto } from "./wall-components";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import { Modal } from "../onboarding/components";
import { admin, dateNow, type Scope } from "../career/model";
import {
  goalScore,
  saveGoalResult,
  type MonthlyState,
  type GoalResult,
} from "./monthly-model";
import { grade } from "./monthly-charts";
import type { MonthlyAct } from "./monthly-forms";
import { completeOccurrence, addDiary } from "./model";
export function LeadershipPanel({
  state,
  scope,
  person,
  act,
  initialMonth,
}: {
  state: MonthlyState;
  scope: Scope;
  person: string;
  act: MonthlyAct;
  initialMonth?: string;
}) {
  const [m, setMonth] = useState(() => initialMonth ?? dateNow().slice(0, 7)),
    [frequency, setFrequency] = useState(""),
    [edit, setEdit] = useState<GoalResult>(),
    [actual, setActual] = useState(""),
    [evidence, setEvidence] = useState(""),
    [note, setNote] = useState(""),
    [diary, setDiary] = useState("");
  const [legacy, setLegacy] = useState<string>(),
    [legacyEvidence, setLegacyEvidence] = useState(""),
    [legacyFeedback, setLegacyFeedback] = useState(""),
    [legacyError, setLegacyError] = useState("");
  const p = state.people.find((p) => p.id === person)!,
    records = (state.goalResults ?? []).filter(
      (r) =>
        r.person === person &&
        r.start.startsWith(m) &&
        (!frequency || r.goal.frequency === frequency),
    ),
    history = (state.goalResults ?? []).filter(
      (r) => r.person === person && r.actual !== null,
    );
  const months = [...new Set(history.map((r) => r.start.slice(0, 7)))]
    .sort()
    .slice(-6);
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-stone-900 p-5 text-white">
        <div className="flex items-center gap-3">
          <WallPhoto
            person={p}
            photo={state.leaderPhotos?.[person]}
            className="size-14"
          />
          <div>
            <p className="text-xs text-orange-200">Desempenho da liderança</p>
            <h3 className="text-xl font-semibold">{p.name}</h3>
            <p className="text-xs">
              {p.sector} · {periodLabel(m)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <strong className="text-3xl">{grade(goalScore(records))}%</strong>
          <p className="text-xs">Cumprimento das metas registradas</p>
        </div>
      </header>
      {admin(scope) && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs">
            Foto da liderança
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="mt-1 block text-xs"
              onChange={(event) => {
                const f = event.target.files?.[0];
                if (!f) return;
                if (
                  f.size > 2 * 1024 * 1024 ||
                  !["image/png", "image/jpeg", "image/webp"].includes(f.type)
                ) {
                  event.target.setCustomValidity(
                    "Use JPG, PNG ou WebP de até 2 MB.",
                  );
                  event.target.reportValidity();
                  return;
                }
                event.target.setCustomValidity("");
                const reader = new FileReader();
                reader.onload = () =>
                  void act((s) => ({
                    ...s,
                    leaderPhotos: {
                      ...s.leaderPhotos,
                      [person]: String(reader.result),
                    },
                  }));
                reader.readAsDataURL(f);
              }}
            />
          </label>
          {state.leaderPhotos?.[person] && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                act((s) => ({
                  ...s,
                  leaderPhotos: Object.fromEntries(
                    Object.entries(s.leaderPhotos ?? {}).filter(
                      ([id]) => id !== person,
                    ),
                  ),
                }))
              }
            >
              Remover foto
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <PeriodSelect value={m} onChange={setMonth} />
        <Select
          aria-label="Frequência das metas"
          className="w-60 min-w-60"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value)}
        >
          <option value="">Todas as frequências</option>
          <option>Semanal</option>
          <option>Quinzenal</option>
          <option>Mensal</option>
        </Select>
      </div>
      <WeeklyMatrix
        state={state}
        scope={scope}
        person={person}
        month={m}
        act={act}
      />
      <section className="rounded-xl border bg-white p-4">
        <h4 className="mb-4 text-sm font-semibold">Evolução dos resultados</h4>
        {!months.length ? (
          <p className="text-sm">
            Registre resultados para acompanhar a evolução.
          </p>
        ) : (
          <div className="flex h-36 items-end gap-3">
            {months.map((month) => {
              const value = goalScore(
                history.filter((r) => r.start.startsWith(month)),
              );
              return (
                <div
                  className="flex flex-1 flex-col items-center justify-end gap-1"
                  key={month}
                >
                  <strong className="text-xs">{grade(value)}%</strong>
                  <div
                    className="w-full max-w-12 rounded-t bg-gradient-to-t from-orange-700 to-orange-300"
                    style={{ height: Math.max(3, (value ?? 0) * 0.9) }}
                  />
                  <span className="text-xs">
                    {month.slice(5)}/{month.slice(2, 4)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <div className="space-y-2">
        {records
          .filter(
            (r) =>
              !r.matrix &&
              !records.some((x) => x.matrix && x.goal.id === r.goal.id),
          )
          .map((r) => (
            <article
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3"
            >
              <div className="min-w-40 flex-1">
                <h4 className="text-sm font-semibold">{r.goal.name}</h4>
                <p className="text-xs">
                  {r.start} a {r.end} · {r.goal.frequency} · Peso{" "}
                  {r.goal.weight}
                </p>
                <p className="mt-1 text-xs">
                  Previsto: {r.goal.quantity} · Realizado: {r.actual ?? "—"}
                  {r.goal.measure === "Qualitativo" ? " · escala 0 a 10" : ""}
                </p>
                {r.note && <p className="mt-2 text-sm">{r.note}</p>}
                {r.evidence && (
                  <p className="mt-1 text-xs">
                    Evidência:{" "}
                    {r.evidence.startsWith("blob:") ? (
                      <a
                        href={r.evidence}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Visualizar arquivo
                      </a>
                    ) : (
                      r.evidence
                    )}
                  </p>
                )}
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEdit(r);
                  setActual(r.actual === null ? "" : String(r.actual));
                  setEvidence(r.evidence);
                  setNote(r.note);
                }}
              >
                Registrar resultado
              </Button>
            </article>
          ))}
        {!records.length && (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm">
            Nenhuma meta neste período.
          </p>
        )}
      </div>
      {(state.occurrences.some((o) => o.person === person) ||
        state.diary.some((d) => d.person === person)) && (
        <details className="rounded-xl border bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold">
            Acompanhamentos anteriores
          </summary>
          {state.occurrences
            .filter((o) => o.person === person && o.due.startsWith(m))
            .map((o) => (
              <div className="my-3 rounded-lg border p-3" key={o.id}>
                <p className="text-sm">
                  {o.name} · {o.due} · {o.done ? "Concluída" : "Pendente"}
                </p>
                <p className="text-xs">
                  {o.evidence} {o.feedback}
                </p>
                {admin(scope) && !o.cancelled && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setLegacy(o.id);
                      setLegacyEvidence(o.evidence);
                      setLegacyFeedback(o.feedback);
                      setLegacyError("");
                    }}
                  >
                    Atualizar atividade
                  </Button>
                )}
              </div>
            ))}
          {admin(scope) &&
            state.diary
              .filter((d) => d.person === person)
              .map((d) => (
                <p key={d.id} className="mt-2 text-sm">
                  {d.date} · {d.type} · {d.text}
                </p>
              ))}
        </details>
      )}
      {admin(scope) && (
        <section className="space-y-2 rounded-xl border bg-white p-4">
          <h4 className="text-sm font-semibold">Diário confidencial</h4>
          <Textarea
            aria-label="Registro confidencial"
            value={diary}
            onChange={(e) => setDiary(e.target.value)}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              if (
                await act((s) =>
                  addDiary(s, scope, {
                    person,
                    date: dateNow(),
                    type: "Diário confidencial",
                    text: diary,
                  }),
                )
              )
                setDiary("");
            }}
          >
            Registrar acompanhamento
          </Button>
        </section>
      )}
      {legacy && (
        <Modal
          title="Atividade da liderança"
          close={() => setLegacy(undefined)}
        >
          <div className="space-y-3">
            {legacyError && (
              <p role="alert" className="text-sm text-destructive">
                {legacyError}
              </p>
            )}
            <label className="block text-sm">
              Evidência
              <Textarea
                value={legacyEvidence}
                onChange={(e) => setLegacyEvidence(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Feedback
              <Textarea
                value={legacyFeedback}
                onChange={(e) => setLegacyFeedback(e.target.value)}
              />
            </label>
            <Button
              onClick={async () => {
                const current = state.occurrences.find((o) => o.id === legacy)!;
                if (!current.done && !legacyEvidence.trim()) {
                  setLegacyError("Informe a evidência de conclusão.");
                  return;
                }
                if (
                  await act((s) =>
                    completeOccurrence(
                      s,
                      scope,
                      legacy,
                      !current.done,
                      legacyEvidence,
                      legacyFeedback,
                    ),
                  )
                )
                  setLegacy(undefined);
              }}
            >
              {state.occurrences.find((o) => o.id === legacy)?.done
                ? "Reabrir atividade"
                : "Concluir atividade"}
            </Button>
          </div>
        </Modal>
      )}
      {edit && (
        <Modal
          title="Registrar resultado da meta"
          close={() => setEdit(undefined)}
        >
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await act((s) =>
                  saveGoalResult(
                    s,
                    scope,
                    edit.id,
                    Number(actual),
                    evidence,
                    note,
                  ),
                )
              )
                setEdit(undefined);
            }}
          >
            <h3 className="font-semibold">{edit.goal.name}</h3>
            <label className="block text-sm">
              Quantidade realizada
              {edit.goal.measure === "Qualitativo" ? " (0 a 10)" : ""}
              <Input
                required
                type="number"
                min="0"
                max={edit.goal.measure === "Qualitativo" ? 10 : undefined}
                step="0.1"
                value={actual}
                onChange={(e) => setActual(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Evidência{edit.goal.evidence ? " (obrigatória)" : ""}
              <Textarea
                required={edit.goal.evidence}
                value={evidence}
                onChange={(e) => setEvidence(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Adicionar arquivo
              <input
                type="file"
                className="mt-1 block w-full text-sm"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f && f.size <= 10 * 1024 * 1024)
                    setEvidence(URL.createObjectURL(f));
                  else if (f) {
                    e.target.setCustomValidity("Use arquivos de até 10 MB.");
                    e.target.reportValidity();
                  }
                }}
              />
            </label>
            <label className="block text-sm">
              Observações e feedback
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <Button type="submit">Salvar resultado</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
