"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Registry } from "../people/registry";
import { brl } from "./model";
import type { Level, Plan, SalaryRange } from "./path-model";
import { RangeForm } from "./path-forms";
export function LevelSalary({
  level,
  plan,
  registry,
  save,
  remove,
}: {
  level: Level;
  plan: Plan;
  registry: Registry;
  save: (r: SalaryRange) => Promise<void>;
  remove: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<SalaryRange | null>(null),
    [confirm, setConfirm] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const ranges = plan.ranges.filter((r) => r.levelId === level.id);
  return (
    <section className="mt-5 space-y-3 border-t pt-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">
          {level.intern ? "Bolsas-auxílio" : "Faixas salariais"}
        </h3>
        <Button
          size="sm"
          variant="outline"
          disabled={!registry.settings.sectors.some((s) => s.active)}
          onClick={() => {
            setError("");
            setEditing({
              id: crypto.randomUUID(),
              levelId: level.id,
              sectorId:
                level.sectorId ??
                registry.settings.sectors.find((s) => s.active)?.id ??
                "",
              positionId: "",
              hours: level.intern ? 4 : undefined,
              min: 0,
              reference: 0,
              max: 0,
            });
          }}
        >
          Cadastrar faixa
        </Button>
      </header>
      <p className="text-xs text-muted-foreground">
        Valores demonstrativos. Faixas independentes por setor, cargo e jornada.
      </p>
      {editing ? (
        <div className="rounded-xl border bg-card p-4">
          <RangeForm
            initial={editing}
            registry={registry}
            plan={{
              ...plan,
              levels: plan.levels.filter((l) => l.id === level.id),
            }}
            save={async (r) => {
              await save(r);
              setEditing(null);
            }}
          />
          <Button
            className="mt-2"
            size="sm"
            variant="ghost"
            onClick={() => setEditing(null)}
          >
            Cancelar edição da faixa
          </Button>
        </div>
      ) : (
        ranges.map((r) => {
          const fraction =
            r.max === r.min
              ? 50
              : (100 * (r.reference - r.min)) / (r.max - r.min);
          return (
            <article key={r.id} className="rounded-xl border bg-card p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {registry.settings.sectors.find((s) => s.id === r.sectorId)
                    ?.name ?? "Setor anterior"}{" "}
                  ·{" "}
                  {level.intern
                    ? `Estágio ${r.hours}h`
                    : (registry.settings.positions.find(
                        (p) => p.id === r.positionId,
                      )?.name ?? "Cargo anterior")}
                </span>
                <div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditing(r)}
                  >
                    Editar faixa
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setConfirm(r.id);
                      setError("");
                    }}
                  >
                    Excluir faixa
                  </Button>
                </div>
              </div>
              <div
                role="img"
                aria-label={`Faixa: mínimo ${brl(r.min)}, referência ${brl(r.reference)}, máximo ${brl(r.max)}`}
                className="relative my-4 h-2 rounded-full bg-gradient-to-r from-orange-100 via-orange-300 to-orange-600"
              >
                <span
                  className="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-4 border-white bg-stone-900 shadow"
                  style={{ left: `${fraction}%` }}
                />
              </div>
              <dl className="grid grid-cols-3 gap-2 text-xs">
                {[
                  [r.min, "Mínimo"],
                  [r.reference, "Referência"],
                  [r.max, "Máximo"],
                ].map(([n, label]) => (
                  <div key={String(label)}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="mt-1 font-semibold tabular-nums">
                      {brl(n as number)}
                    </dd>
                  </div>
                ))}
              </dl>
              {confirm === r.id && (
                <div className="mt-3 rounded-lg bg-orange-50 p-3 text-sm">
                  <p>
                    Excluir esta faixa? Nenhuma remuneração cadastrada será
                    alterada.
                  </p>
                  {error && <p role="alert">{error}</p>}
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirm(null)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await remove(r.id);
                          setConfirm(null);
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Confirmar exclusão
                    </Button>
                  </div>
                </div>
              )}
            </article>
          );
        })
      )}
      {!editing && !ranges.length && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Nenhuma faixa cadastrada para este nível.
        </p>
      )}
    </section>
  );
}
