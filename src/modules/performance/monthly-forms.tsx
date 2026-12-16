"use client";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
import { applyTeamTemplate } from "./planning-model";
import { useState } from "react";
import { Plus, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import { uid, type Scope } from "../career/model";
import {
  type MonthlyTemplate,
  type MonthlyState,
  type MonthlyEvaluation,
  monthlyMayEdit,
  serviceCompatible,
  serviceDimensions,
  monthlyScore,
  saveMonthlyEvaluation,
} from "./monthly-model";
import { type LeaderGoal, newLeaderGoal } from "./leader-goals-model";
import { grade } from "./monthly-charts";
import type { Answer } from "./model";
export type MonthlyAct = (
  fn: (s: MonthlyState) => MonthlyState,
  message?: string,
) => Promise<boolean>;
export function MonthlyModelForm({
  initial,
  save,
}: {
  initial: MonthlyTemplate;
  save: (t: MonthlyTemplate) => Promise<boolean>;
}) {
  const [draft, set] = useState(() => structuredClone(initial));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save(draft);
      }}
    >
      <label className="block text-sm">
        Nome do modelo
        <Input
          required
          value={draft.name}
          onChange={(e) => set({ ...draft, name: e.target.value })}
        />
      </label>
      <div className="space-y-2">
        {draft.criteria.map((cr, i) => (
          <div
            key={cr.id}
            className="flex flex-wrap items-end gap-2 rounded-xl border p-3"
          >
            <label className="min-w-40 flex-1 text-xs">
              Critério
              <Input
                required
                value={cr.name}
                onChange={(e) =>
                  set({
                    ...draft,
                    criteria: draft.criteria.map((c) =>
                      c.id === cr.id
                        ? {
                            ...c,
                            name: e.target.value,
                            question: e.target.value,
                            dimension: draft.serviceOnly
                              ? c.dimension
                              : e.target.value,
                          }
                        : c,
                    ),
                  })
                }
              />
            </label>
            {draft.serviceOnly && (
              <label className="min-w-48 flex-1 text-xs">
                Dimensão da entrega
                <Select
                  value={cr.dimension}
                  onChange={(e) =>
                    set({
                      ...draft,
                      criteria: draft.criteria.map((c) =>
                        c.id === cr.id
                          ? { ...c, dimension: e.target.value }
                          : c,
                      ),
                    })
                  }
                >
                  {serviceDimensions.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
              </label>
            )}
            <label className="w-20 text-xs">
              Peso
              <Input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={cr.weight}
                onChange={(e) =>
                  set({
                    ...draft,
                    criteria: draft.criteria.map((c) =>
                      c.id === cr.id
                        ? { ...c, weight: Number(e.target.value) }
                        : c,
                    ),
                  })
                }
              />
            </label>
            {[-1, 1].map((direction) => (
              <Button
                key={direction}
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`${direction === -1 ? "Subir" : "Descer"} critério ${cr.name}`}
                disabled={
                  i + direction < 0 || i + direction >= draft.criteria.length
                }
                onClick={() => {
                  const criteria = [...draft.criteria];
                  [criteria[i], criteria[i + direction]] = [
                    criteria[i + direction],
                    criteria[i],
                  ];
                  set({ ...draft, criteria });
                }}
              >
                {direction === -1 ? <ArrowUp /> : <ArrowDown />}
              </Button>
            ))}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Excluir critério ${cr.name}`}
              disabled={draft.criteria.length < 2}
              onClick={() =>
                set({
                  ...draft,
                  criteria: draft.criteria.filter((c) => c.id !== cr.id),
                })
              }
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          set({
            ...draft,
            criteria: [
              ...draft.criteria,
              {
                id: uid(),
                name: "Novo critério",
                dimension: draft.serviceOnly
                  ? serviceDimensions[0]
                  : "Novo critério",
                question: "Novo critério",
                weight: 1,
                target: 10,
                direction: "Maior é melhor",
                unit: "Nota",
              },
            ],
          })
        }
      >
        <Plus />
        Adicionar critério
      </Button>
      <p className="text-xs">
        Notas de 0 a 10. Alterações serão usadas nos próximos ciclos.
      </p>
      <Button type="submit">Salvar modelo</Button>
    </form>
  );
}
export function MonthlyEvaluationForm({
  evaluation: e,
  state,
  scope,
  act,
}: {
  evaluation: MonthlyEvaluation;
  state: MonthlyState;
  scope: Scope;
  act: MonthlyAct;
}) {
  const [answers, setAnswers] = useState<Answer[]>(() =>
      structuredClone(e.answers),
    ),
    [text, setText] = useState({
      observations: e.observations ?? "",
      strengths: e.strengths ?? "",
      improvements: e.improvements ?? "",
      feedback: e.feedback ?? "",
    }),
    [reference, setReference] = useState(e.cycle.start.slice(0, 7));
  const p = state.people.find((p) => p.id === e.person)!,
    editable =
      !!e.monthly &&
      e.status !== "Publicada" &&
      monthlyMayEdit(state, scope, p);
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between rounded-2xl bg-stone-900 p-5 text-white">
        <div>
          <p className="text-xs">
            {periodLabel(e.cycle.start.slice(0, 7))} · {e.status}
          </p>
          <h3 className="mt-1 text-xl font-semibold">{p.name}</h3>
          <p className="text-sm text-orange-200">
            {e.template.kind === "Operacional"
              ? p.contract === "PJ"
                ? "Qualidade das Entregas"
                : "Avaliação técnica"
              : e.template.kind === "Liderança"
                ? "Avaliação de liderança (histórico)"
                : "Avaliação comportamental"}
          </p>
        </div>
        <strong className="text-3xl">
          {grade(monthlyScore({ ...e, answers }))}
          <span className="text-sm font-normal"> / 10</span>
        </strong>
      </header>
      {editable && (
        <label className="block text-sm">
          Template de avaliação
          <Select
            aria-label="Template de avaliação"
            value={e.template.id}
            onChange={(event) =>
              act((s) => applyTeamTemplate(s, scope, e.id, event.target.value))
            }
          >
            <option value={e.template.id}>{e.template.name}</option>
            {[
              ...(state.monthly?.models ?? []),
              ...(state.teamModels ?? []).filter((t) => t.owner === p.leader),
            ]
              .filter(
                (t) =>
                  t.kind === e.template.kind &&
                  t.id !== e.template.id &&
                  t.contracts.includes(p.contract) &&
                  (p.contract !== "PJ" || serviceCompatible(t)),
              )
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · v{t.version}
                </option>
              ))}
          </Select>
        </label>
      )}
      {editable && (
        <PeriodSelect
          required
          value={reference}
          onChange={setReference}
          label="Mês e ano de referência"
        />
      )}
      {(e.cycle as { due?: string }).due && (
        <p className="text-xs">Prazo: {(e.cycle as { due?: string }).due}</p>
      )}
      {p.contract === "PJ" && (
        <p className="text-xs">
          Avaliação exclusiva dos serviços contratados, sem critérios culturais
          ou de jornada.
        </p>
      )}
      {e.template.criteria.map((cr) => {
        const a = answers.find((a) => a.criterion === cr.id);
        return (
          <div
            key={cr.id}
            className="flex items-center justify-between gap-3 rounded-xl border p-3"
          >
            <div>
              <strong className="text-sm">{cr.name}</strong>
              <p className="text-xs">Peso {cr.weight}</p>
              {(a?.justification || a?.evidence) && (
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer">
                    Observações e evidências
                  </summary>
                  <p className="mt-1 whitespace-pre-wrap">{a.justification}</p>
                  <p className="mt-1 whitespace-pre-wrap">{a.evidence}</p>
                </details>
              )}
            </div>
            {editable ? (
              <Input
                type="number"
                className="w-24"
                min="0"
                max="10"
                step="0.1"
                aria-label={`Nota ${cr.name}`}
                value={a?.value ?? ""}
                onChange={(event) =>
                  setAnswers(
                    answers.map((x) =>
                      x.criterion === cr.id
                        ? {
                            ...x,
                            value:
                              event.target.value === ""
                                ? null
                                : Number(event.target.value),
                          }
                        : x,
                    ),
                  )
                }
              />
            ) : (
              <strong>{grade(a?.value ?? null)}</strong>
            )}
          </div>
        );
      })}
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          [
            "strengths",
            p.contract === "PJ"
              ? "Pontos fortes das entregas"
              : "Pontos fortes",
          ],
          [
            "improvements",
            p.contract === "PJ"
              ? "Oportunidades de melhoria nos serviços"
              : "Oportunidades de melhoria",
          ],
        ].map(([field, label]) => (
          <label key={field} className="text-sm">
            {label}
            {editable ? (
              <Textarea
                aria-label={label}
                value={text[field as keyof typeof text]}
                onChange={(event) =>
                  setText({ ...text, [field]: event.target.value })
                }
              />
            ) : (
              <p className="mt-1 whitespace-pre-wrap rounded-lg bg-stone-50 p-3 text-sm">
                {text[field as keyof typeof text] || "Não informado."}
              </p>
            )}
          </label>
        ))}
      </div>
      {editable && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() =>
              act(
                (s) =>
                  saveMonthlyEvaluation(
                    s,
                    scope,
                    e.id,
                    answers,
                    text,
                    false,
                    reference,
                  ),
                "Rascunho salvo.",
              )
            }
          >
            Salvar rascunho
          </Button>
          <Button
            onClick={() =>
              act(
                (s) =>
                  saveMonthlyEvaluation(
                    s,
                    scope,
                    e.id,
                    answers,
                    text,
                    true,
                    reference,
                  ),
                "Avaliação disponibilizada ao profissional.",
              )
            }
          >
            Finalizar e disponibilizar
          </Button>
        </div>
      )}
    </div>
  );
}
export function LeaderGoalForm({
  initial,
  save,
}: {
  initial?: LeaderGoal;
  state: MonthlyState;
  save: (g: LeaderGoal) => Promise<boolean>;
}) {
  const [g, set] = useState(() => structuredClone(initial ?? newLeaderGoal()));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save({ ...g, description: g.description || g.name });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Nome
          <Input
            required
            value={g.name}
            onChange={(e) => set({ ...g, name: e.target.value })}
          />
        </label>
      </div>
      <label className="block text-sm">
        Descrição
        <Textarea
          value={g.description}
          onChange={(e) => set({ ...g, description: e.target.value })}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">
          Indicador
          <Select
            value={g.measure ?? "Quantitativo"}
            onChange={(e) =>
              set({
                ...g,
                measure: e.target.value as LeaderGoal["measure"],
                quantity: e.target.value === "Qualitativo" ? 10 : g.quantity,
              })
            }
          >
            <option>Quantitativo</option>
            <option>Qualitativo</option>
            <option>Percentual</option>
          </Select>
        </label>
        <label className="text-sm">
          Periodicidade
          <Select
            value={g.frequency}
            onChange={(e) =>
              set({
                ...g,
                frequency: e.target.value as LeaderGoal["frequency"],
              })
            }
          >
            <option>Semanal</option>
            <option>Quinzenal</option>
            <option>Mensal</option>
          </Select>
        </label>
        <label className="text-sm">
          Quantidade prevista
          <Input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={g.quantity}
            onChange={(e) => set({ ...g, quantity: Number(e.target.value) })}
          />
        </label>
        <label className="text-sm">
          Peso
          <Input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={g.weight}
            onChange={(e) => set({ ...g, weight: Number(e.target.value) })}
          />
        </label>
        <label className="text-sm">
          Início
          <Input
            type="date"
            required
            value={g.start}
            onChange={(e) => set({ ...g, start: e.target.value })}
          />
        </label>
        <label className="text-sm">
          Fim
          <Input
            type="date"
            required
            value={g.end}
            onChange={(e) => set({ ...g, end: e.target.value })}
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={g.evidence}
          onChange={(e) => set({ ...g, evidence: e.target.checked })}
        />
        Exigir evidência
      </label>
      <Button type="submit">Salvar meta</Button>
    </form>
  );
}
