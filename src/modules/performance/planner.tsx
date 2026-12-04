"use client";
import { useState } from "react";
import { Plus, ArrowUp, ArrowDown, Copy, Pencil, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Modal } from "../onboarding/components";
import { periodLabel } from "@/components/ui/period-select";
import {
  initialLeaderGoals,
  newLeaderGoal,
  type LeaderGoal,
} from "./leader-goals-model";
import type { MonthlyState } from "./monthly-model";
import type { Scope } from "../career/model";
import type { MonthlyAct } from "./monthly-forms";
import {
  savePlannedGoal,
  changePlannedGoal,
  reusePlanning,
} from "./planning-model";
export function Planner({
  state,
  scope,
  person,
  month,
  act,
  goal,
}: {
  state: MonthlyState;
  scope: Scope;
  person: string;
  month: string;
  act: MonthlyAct;
  goal?: LeaderGoal;
}) {
  const [draft, set] = useState<LeaderGoal>(),
    [edit, setEdit] = useState<string>(),
    [weeks, setWeeks] = useState<number[]>([1]),
    [reuse, setReuse] = useState("");
  const rows = (state.goalResults ?? [])
    .filter(
      (r) => r.person === person && r.start.startsWith(month) && !r.removed,
    )
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const goals = goal ? [goal] : [],
    prior = [
      ...new Set(
        (state.goalResults ?? [])
          .filter(
            (r) =>
              r.person === person && !r.removed && !r.start.startsWith(month),
          )
          .map((r) => r.start.slice(0, 7)),
      ),
    ]
      .sort()
      .reverse();
  return (
    <>
      {!goal && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              setEdit(undefined);
              set({
                ...newLeaderGoal(),
                start: month + "-01",
                end: month + "-28",
              });
              setWeeks([1]);
            }}
          >
            <Plus />
            Adicionar meta
          </Button>
          {prior.length > 0 && (
            <>
              <Select
                className="w-auto min-w-56"
                value={reuse}
                onChange={(e) => setReuse(e.target.value)}
                aria-label="Planejamento anterior"
              >
                <option value="">Reutilizar planejamento</option>
                {prior.map((m) => (
                  <option key={m} value={m}>
                    {periodLabel(m)}
                  </option>
                ))}
              </Select>
              <Button
                size="sm"
                variant="outline"
                disabled={!reuse}
                onClick={() =>
                  act((s) => reusePlanning(s, scope, person, reuse, month))
                }
              >
                Reutilizar
              </Button>
            </>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {goals.map((g) => (
          <div key={g.id} className="flex flex-wrap items-center gap-0.5">
            <Button
              size="icon"
              className="size-7"
              variant="ghost"
              aria-label={`Editar ${g.name}`}
              onClick={() => {
                setEdit(g.id);
                set(g);
                setWeeks(
                  rows
                    .filter((r) => r.goal.id === g.id)
                    .map(
                      (r) =>
                        Math.floor((Number(r.start.slice(-2)) - 1) / 7) + 1,
                    ),
                );
              }}
            >
              <Pencil size={14} />
            </Button>
            {(["up", "down", "duplicate", "remove"] as const).map((a, i) => {
              const Icon = [ArrowUp, ArrowDown, Copy, Trash2][i];
              return (
                <Button
                  key={a}
                  size="icon"
                  className="size-7"
                  variant="ghost"
                  aria-label={`${["Subir", "Descer", "Duplicar", "Remover"][i]} ${g.name}`}
                  onClick={() =>
                    act((s) =>
                      changePlannedGoal(s, scope, person, month, g.id, a),
                    )
                  }
                >
                  <Icon size={14} />
                </Button>
              );
            })}
          </div>
        ))}
      </div>
      {draft && (
        <Modal
          title={edit ? "Editar meta da competência" : "Adicionar meta"}
          close={() => set(undefined)}
        >
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await act((s) =>
                  savePlannedGoal(s, scope, person, month, draft, weeks, edit),
                )
              )
                set(undefined);
            }}
          >
            {!edit && (
              <label className="text-sm sm:col-span-2">
                Biblioteca
                <Select
                  aria-label="Meta da biblioteca"
                  onChange={(e) => {
                    const g = initialLeaderGoals(state).find(
                      (g) => g.id === e.target.value,
                    );
                    if (g) set(structuredClone(g));
                  }}
                >
                  <option value="">Criar atividade específica</option>
                  {initialLeaderGoals(state).map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            <label className="text-sm sm:col-span-2">
              Nome
              <Input
                required
                value={draft.name}
                onChange={(e) => set({ ...draft, name: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Frequência
              <Select
                value={draft.frequency}
                onChange={(e) =>
                  set({
                    ...draft,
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
              Indicador
              <Select
                value={draft.measure ?? "Quantitativo"}
                onChange={(e) =>
                  set({
                    ...draft,
                    measure: e.target.value as LeaderGoal["measure"],
                  })
                }
              >
                <option>Quantitativo</option>
                <option>Percentual</option>
                <option>Qualitativo</option>
              </Select>
            </label>
            <label className="text-sm">
              Quantidade prevista
              <Input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={draft.quantity}
                onChange={(e) =>
                  set({ ...draft, quantity: Number(e.target.value) })
                }
              />
            </label>
            <label className="text-sm">
              Peso
              <Input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={draft.weight}
                onChange={(e) =>
                  set({ ...draft, weight: Number(e.target.value) })
                }
              />
            </label>
            <fieldset className="flex flex-wrap gap-3 sm:col-span-2">
              <legend className="mb-2 text-sm">Semanas de execução</legend>
              {Array.from(
                {
                  length: Math.ceil(
                    new Date(
                      Number(month.slice(0, 4)),
                      Number(month.slice(5)),
                      0,
                    ).getDate() / 7,
                  ),
                },
                (_, i) => i + 1,
              ).map((w) => (
                <label key={w} className="text-sm">
                  <input
                    type="checkbox"
                    checked={weeks.includes(w)}
                    onChange={(e) =>
                      setWeeks(
                        e.target.checked
                          ? [...weeks, w]
                          : weeks.filter((x) => x !== w),
                      )
                    }
                  />{" "}
                  Semana {w}
                </label>
              ))}
            </fieldset>
            <label className="text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.evidence}
                onChange={(e) => set({ ...draft, evidence: e.target.checked })}
              />{" "}
              Exigir evidência
            </label>
            {edit && (
              <p className="text-sm sm:col-span-2">
                Uma nova versão será criada, preservando os resultados
                anteriores.
              </p>
            )}
            <Button type="submit">Salvar planejamento</Button>
          </form>
        </Modal>
      )}
    </>
  );
}
