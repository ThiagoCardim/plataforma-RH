"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/fields";
import { uid, dateNow, type Contract } from "../career/model";
import type { PerformanceState, Category, Campaign } from "./model";
export function CategoryEditor({
  state,
  initial,
  save,
}: {
  state: PerformanceState;
  initial?: Category;
  save: (c: Category) => boolean;
}) {
  const [c, set] = useState<Category>(() =>
    initial
      ? structuredClone(initial)
      : {
          id: uid(),
          name: "",
          kind: "Operacional",
          sector: state.areas[0].id,
          contracts: ["CLT", "Estágio", "PJ"],
          badge: "",
          criteria: "Consultar Políticas Internas.",
          enabled: true,
        },
  );
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save(c);
      }}
    >
      <p className="rounded-xl bg-accent p-4 text-sm leading-6">
        Categorias operacionais exigem um setor. Cultura é exclusiva de CLT e
        Estágio; lideranças têm categoria independente. Alterações valem para
        novas preparações; reconhecimentos já registrados preservam a categoria
        original.
      </p>
      <label className="block text-sm">
        Nome da categoria
        <Input
          required
          value={c.name}
          onChange={(e) => set({ ...c, name: e.target.value })}
        />
      </label>
      <label className="block text-sm">
        Natureza do reconhecimento
        <Select
          aria-label="Natureza do reconhecimento"
          value={c.kind}
          onChange={(e) => {
            const kind = e.target.value as Category["kind"];
            set({
              ...c,
              kind,
              sector: kind === "Operacional" ? state.areas[0].id : "",
              contracts:
                kind === "Operacional"
                  ? c.contracts
                  : c.contracts.filter((x) => x !== "PJ"),
            });
          }}
        >
          <option>Operacional</option>
          <option>Comportamental</option>
          <option>Liderança</option>
        </Select>
      </label>
      {c.kind === "Operacional" && (
        <label className="block text-sm">
          Setor obrigatório da categoria
          <Select
            aria-label="Setor obrigatório da categoria"
            value={c.sector}
            onChange={(e) => set({ ...c, sector: e.target.value })}
          >
            {state.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </label>
      )}
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-2 text-sm font-semibold">Elegibilidade</legend>
        {(["CLT", "Estágio", "PJ"] as Contract[]).map((x) => (
          <label key={x} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={c.contracts.includes(x)}
              disabled={c.kind !== "Operacional" && x === "PJ"}
              onChange={(e) =>
                set({
                  ...c,
                  contracts: e.target.checked
                    ? [...c.contracts, x]
                    : c.contracts.filter((v) => v !== x),
                })
              }
            />
            {x}
          </label>
        ))}
      </fieldset>
      <label className="block text-sm">
        Nome do selo colecionável
        <Input
          required
          value={c.badge}
          onChange={(e) => set({ ...c, badge: e.target.value })}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={c.enabled}
          onChange={(e) => set({ ...c, enabled: e.target.checked })}
        />
        Categoria ativa para novas preparações
      </label>
      <Button type="submit">Salvar categoria</Button>
    </form>
  );
}
export function CampaignEditor({
  initial,
  save,
}: {
  state: PerformanceState;
  initial?: Campaign;
  save: (c: Campaign) => boolean;
}) {
  const [c, set] = useState<Campaign>(() =>
    initial
      ? structuredClone(initial)
      : {
          id: uid(),
          name: "",
          year: Number(dateNow().slice(0, 4)),
          semester: 1,
          prize: "Consultar Políticas Internas.",
          tie: "Empate compartilhado",
          tieOrder: [],
          points: 1,
        },
  );
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        save(c);
      }}
    >
      <label className="text-sm sm:col-span-2">
        Nome
        <Input
          required
          value={c.name}
          onChange={(e) => set({ ...c, name: e.target.value })}
        />
      </label>
      <label className="text-sm">
        Ano
        <Input
          type="number"
          min="2020"
          max="2100"
          required
          value={c.year}
          onChange={(e) => set({ ...c, year: Number(e.target.value) })}
        />
      </label>
      <label className="text-sm">
        Semestre
        <Select
          value={c.semester}
          onChange={(e) =>
            set({ ...c, semester: Number(e.target.value) as 1 | 2 })
          }
        >
          <option value="1">1º semestre</option>
          <option value="2">2º semestre</option>
        </Select>
      </label>
      <Button type="submit">Salvar campanha</Button>
    </form>
  );
}
