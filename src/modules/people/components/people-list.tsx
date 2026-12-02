"use client";
import Link from "next/link";
import { useState } from "react";
import { LayoutGrid, List, Plus, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePeopleDemo } from "./demo-provider";
import { Photo, Choice, Panel } from "./registry-ui";
import { PeopleSettings } from "./settings";
import { current, latest, status, types, type PersonRecord } from "../registry";
import { normalize, peoplePath } from "../model";
export function PeopleList() {
  const { people, settings } = usePeopleDemo();
  const [tab, setTab] = useState("Colaboradores");
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [type, setType] = useState("");
  const [situation, setSituation] = useState("Ativo");
  const active = people.filter((p) => current(p));
  const rows = people.filter((p) => {
    const e = latest(p);
    return (
      normalize(p.name + " " + p.displayName).includes(normalize(search)) &&
      (!sector || e?.department === sector) &&
      (!type || e?.type === type) &&
      (!situation || status(p) === situation)
    );
  });
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title">Colaboradores</h1>
        <Button asChild>
          <Link href={`${peoplePath}/nova`}>
            <Plus size={16} />
            Novo cadastro
          </Link>
        </Button>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Colaboradores">
        {["Colaboradores", "Organograma", "Configurações"].map((t) => (
          <Button
            key={t}
            variant={tab === t ? "default" : "outline"}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </nav>
      {tab === "Configurações" ? (
        <PeopleSettings />
      ) : tab === "Organograma" ? (
        <OrgChart />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["", "Profissionais ativos", active.length],
              ...Object.entries(types).map(([t, label]) => [
                t,
                label,
                active.filter((p) => current(p)?.type === t).length,
              ]),
            ].map(([t, label, count]) => (
              <button
                key={t}
                onClick={() => {
                  setType(String(t));
                  setSituation("Ativo");
                  setSector("");
                  setSearch("");
                }}
                className={`rounded-2xl border bg-white p-5 text-left transition hover:border-orange-400 ${type === t && situation === "Ativo" ? "border-orange-300" : ""}`}
              >
                <span className="text-sm">{label}</span>
                <strong className="mt-2 block text-3xl font-semibold">
                  {count}
                </strong>
              </button>
            ))}
          </div>
          <Panel>
            <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="grid gap-2 text-sm">
                Buscar
                <Input
                  value={search}
                  placeholder="Nome"
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <Choice
                label="Setor"
                value={sector}
                onChange={setSector}
                options={[
                  ...new Set([
                    ...settings.sectors.map((s) => s.name),
                    ...people.map((p) => latest(p)?.department ?? ""),
                  ]),
                ]
                  .filter(Boolean)
                  .map((v) => ({ value: v, label: v }))}
              />
              <Choice
                label="Vínculo"
                value={type}
                onChange={setType}
                options={Object.entries(types).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
              <Choice
                label="Situação"
                value={situation}
                onChange={setSituation}
                options={["Ativo", "Inativo", "Programado"].map((v) => ({
                  value: v,
                  label: v,
                }))}
              />
              <div className="flex gap-2">
                <Button
                  variant={view === "list" ? "default" : "outline"}
                  aria-label="Visualização em lista"
                  onClick={() => setView("list")}
                >
                  <List size={18} />
                </Button>
                <Button
                  variant={view === "cards" ? "default" : "outline"}
                  aria-label="Visualização em cards"
                  onClick={() => setView("cards")}
                >
                  <LayoutGrid size={18} />
                </Button>
              </div>
            </div>
          </Panel>
          <div
            className={
              view === "cards"
                ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                : "space-y-3"
            }
          >
            {rows.map((p) => (
              <Link
                key={p.id}
                href={`${peoplePath}/${p.id}`}
                className={`group flex gap-4 rounded-2xl border bg-white p-5 transition hover:border-orange-300 hover:shadow-sm ${view === "cards" ? "flex-col" : ""}`}
              >
                <Photo person={p} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold group-hover:text-orange-600">
                    {p.displayName || p.name}
                  </h2>
                  <p className="mt-1 text-sm">
                    {latest(p)?.type === "clt"
                      ? latest(p)?.position
                      : types[latest(p)!.type]}
                  </p>
                  <p className="mt-2 text-xs">
                    {latest(p)?.department} · {types[latest(p)!.type]}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs ${status(p) === "Ativo" ? "bg-emerald-50 text-emerald-800" : "bg-stone-100"}`}
                  >
                    {status(p)}
                  </span>
                  <ArrowUpRight size={16} />
                </div>
              </Link>
            ))}
          </div>
          {!rows.length && <Panel>Nenhum colaborador encontrado.</Panel>}
        </>
      )}
    </div>
  );
}
function OrgChart() {
  const { people } = usePeopleDemo();
  const active = people.filter((p) => current(p));
  const [sector, setSector] = useState("");
  const matches = (p: PersonRecord): boolean =>
    !sector ||
    latest(p)?.department === sector ||
    active.some((x) => latest(x)?.leaderId === p.id && matches(x));
  function branch(p: PersonRecord, visited: Set<string>, depth = 0) {
    if (visited.has(p.id) || depth > 30) return null;
    const next = new Set(visited).add(p.id);
    const children = active.filter(
      (x) => latest(x)?.leaderId === p.id && matches(x),
    );
    return (
      <li key={p.id} className="py-2">
        <Link
          href={`${peoplePath}/${p.id}`}
          className="inline-flex max-w-full items-center gap-4 rounded-2xl border bg-white p-4 hover:border-orange-300"
        >
          <Photo person={p} />
          <div>
            <p className="font-semibold">{p.displayName || p.name}</p>
            <p className="text-sm">
              {latest(p)?.type === "clt"
                ? latest(p)?.position
                : types[latest(p)!.type]}
            </p>
            <span className="text-xs text-orange-700">
              {latest(p)?.department} · {children.length} na equipe
            </span>
          </div>
        </Link>
        {children.length > 0 && (
          <ul className="ml-5 mt-2 border-l-2 border-orange-100 pl-4 sm:ml-10 sm:pl-8">
            {children.map((c) => branch(c, next, depth + 1))}
          </ul>
        )}
      </li>
    );
  }
  return (
    <div className="space-y-5">
      <div className="max-w-xs">
        <Choice
          label="Setor"
          value={sector}
          onChange={setSector}
          options={[...new Set(active.map((p) => latest(p)!.department))].map(
            (v) => ({ value: v, label: v }),
          )}
        />
      </div>
      <Panel>
        <ul>
          {active
            .filter(
              (p) =>
                !active.some((x) => x.id === latest(p)?.leaderId) && matches(p),
            )
            .map((p) => branch(p, new Set()))}
        </ul>
        {!active.length && <p>Nenhum colaborador ativo.</p>}
      </Panel>
    </div>
  );
}
