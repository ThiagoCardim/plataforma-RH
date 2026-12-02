"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Pencil,
  ArrowUpRight,
  Route,
  Users,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { Modal } from "../onboarding/components";
import { initialRegistry, type Registry, current } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import {
  loadLocalDemo,
  updateLocalDemoPair,
} from "../local-demo/use-local-demo";
import { admin, brl, type Scope } from "./model";
import {
  type Plan,
  type Level,
  type SalaryRange,
  type Evolution,
  planKey,
  demoPlan,
  initializePlan,
  publicPlan,
  saveLevel,
  saveRange,
  registerEvolution,
  decideEvolution,
  reopenEvolution,
  implementEvolution,
  monthlyDifference,
} from "./path-model";
import { CareerOverview, AscendingPath } from "./path-visuals";
import {
  LevelForm,
  LevelContent,
  RangeForm,
  EvolutionForm,
} from "./path-forms";
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
type Dialog =
  | { kind: "level"; value: Level; editing: boolean }
  | { kind: "range"; value: SalaryRange }
  | { kind: "evolution"; value?: Evolution }
  | { kind: "evolution-detail"; id: string }
  | { kind: "delete-level"; value: Level }
  | { kind: "delete-range"; id: string }
  | { kind: "implement"; id: string }
  | null;
export function CareerWorkspace({
  scope,
  peopleContext,
}: {
  scope: Scope;
  peopleContext: DocumentsContext;
}) {
  const management = admin(scope),
    key = planKey(scope);
  const [data, setData] = useState<{ registry: Registry; plan: Plan } | null>(
      null,
    ),
    [loadingError, setLoadingError] = useState("");
  const [tab, setTab] = useState("Visão Geral"),
    [path, setPath] = useState<Level["path"]>("technical"),
    [sectorId, setSector] = useState(""),
    [requestedSector, setRequestedSector] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null),
    [query, setQuery] = useState(""),
    [salarySector, setSalarySector] = useState(""),
    [status, setStatus] = useState(""),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const version = useRef(0),
    alive = useRef(true);
  const reload = useCallback(async () => {
    const request = ++version.current;
    try {
      const [saved, storedRegistry] = await Promise.all([
        loadLocalDemo<Plan>(key),
        loadLocalDemo<Registry>(peopleContext.storageKey),
      ]);
      const registry = storedRegistry ?? initialRegistry(peopleContext.org);
      let plan = initializePlan(
        saved ?? demoPlan(registry, scope.org, management),
        registry,
      );
      if (!management) plan = publicPlan(plan);
      if (alive.current && request === version.current) {
        setData({
          registry: management
            ? registry
            : { ...registry, people: [], settingsHistory: [] },
          plan,
        });
        setLoadingError("");
      }
    } catch {
      if (alive.current)
        setLoadingError(
          "Não foi possível abrir os dados locais. Recarregue a página para tentar novamente.",
        );
    }
  }, [key, peopleContext.storageKey, peopleContext.org, scope.org, management]);
  useEffect(() => {
    alive.current = true;
    void Promise.resolve().then(reload);
    const changed = (e: Event) => {
      if (
        [key, peopleContext.storageKey].includes((e as CustomEvent).detail?.key)
      )
        void reload();
    };
    window.addEventListener("focus", reload);
    window.addEventListener("youcon-local-demo-saved", changed);
    return () => {
      alive.current = false;
      window.removeEventListener("focus", reload);
      window.removeEventListener("youcon-local-demo-saved", changed);
    };
  }, [reload, key, peopleContext.storageKey]);
  async function persist(
    mutation: (plan: Plan, registry: Registry) => [Plan, Registry],
    message: string,
  ) {
    if (!data || !management || peopleContext.org !== scope.org)
      throw Error("Ação indisponível neste perfil.");
    setBusy(true);
    setError("");
    try {
      await updateLocalDemoPair(
        key,
        peopleContext.storageKey,
        data.plan,
        data.registry,
        (p, r) => mutation(initializePlan(p, r), r),
      );
      await reload();
      setNotice(message);
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  const run = (
    mutation: (plan: Plan, registry: Registry) => [Plan, Registry],
    message: string,
  ) => {
    void persist(mutation, message).catch(() => {});
  };
  function open(value: Dialog) {
    setDialog(value);
    setError("");
    setNotice("");
  }
  if (!data)
    return (
      <div
        role={loadingError ? "alert" : "status"}
        className="rounded-xl border bg-card p-6 text-sm"
      >
        {loadingError || "Carregando Plano de Carreira…"}
      </div>
    );
  const { registry, plan } = data;
  const sectors = registry.settings.sectors.filter((s) => s.active);
  const activeSector =
    sectors.find((s) => s.id === sectorId) ??
    (!requestedSector ? sectors[0] : undefined);
  const levels = plan.levels.filter(
    (l) => !l.archived && (management || l.published),
  );
  const trackLevels = levels.filter(
    (l) =>
      l.path === path &&
      (path === "leadership" || l.sectorId === activeSector?.id),
  );
  const tabs = management
    ? [
        "Visão Geral",
        "Trilhas de Carreira",
        "Cargos e Salários",
        "Evoluções e Reajustes",
      ]
    : ["Visão Geral", "Trilhas de Carreira"];
  const selectedEvolution =
    dialog && "id" in dialog
      ? plan.evolutions.find((e) => e.id === dialog.id)
      : undefined;
  function explore(name: string) {
    setPath(name === "Liderança" ? "leadership" : "technical");
    const source = sectors.find((s) => normalize(s.name) === normalize(name));
    setSector(source?.id ?? "");
    setRequestedSector(name === "Liderança" ? "" : source ? "" : name);
    setTab("Trilhas de Carreira");
    setNotice("");
    setError("");
  }
  function newLevel() {
    const level: Level = {
      id: crypto.randomUUID(),
      sectorId: path === "leadership" ? null : (activeSector?.id ?? null),
      path,
      name: "",
      order: Math.max(-1, ...trackLevels.map((l) => l.order)) + 1,
      intern: false,
      description: "",
      responsibilities: "",
      competencies: "",
      autonomy: "",
      complexity: "",
      development: "",
      published: false,
    };
    open({ kind: "level", value: level, editing: true });
  }
  function move(level: Level, direction: -1 | 1) {
    run((p, r) => {
      const group = p.levels
        .filter(
          (l) =>
            !l.archived &&
            l.path === level.path &&
            l.sectorId === level.sectorId,
        )
        .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
      const i = group.findIndex((l) => l.id === level.id),
        j = i + direction;
      if (j < 0 || j >= group.length) return [p, r];
      [group[i], group[j]] = [group[j], group[i]];
      const order = new Map(group.map((l, i) => [l.id, i]));
      return [
        {
          ...p,
          levels: p.levels.map((l) =>
            order.has(l.id) ? { ...l, order: order.get(l.id)! } : l,
          ),
        },
        r,
      ];
    }, "Ordem dos níveis atualizada.");
  }
  const filteredRanges = plan.ranges.filter(
    (range) =>
      (!salarySector || range.sectorId === salarySector) &&
      normalize(
        [
          registry.settings.sectors.find((s) => s.id === range.sectorId)?.name,
          registry.settings.positions.find((p) => p.id === range.positionId)
            ?.name,
          plan.levels.find((l) => l.id === range.levelId)?.name,
        ].join(" "),
      ).includes(normalize(query)),
  );
  return (
    <div data-career-workspace className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Plano de Carreira
        </h1>
        <span className="text-[11px] text-muted-foreground">
          Demonstração local · Dados fictícios neste navegador
        </span>
      </header>
      <nav
        aria-label="Abas do Plano de Carreira"
        className="flex gap-1 overflow-x-auto border-b pb-1"
      >
        {tabs.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "secondary" : "ghost"}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              setError("");
              setNotice("");
            }}
          >
            {t}
          </Button>
        ))}
      </nav>
      {loadingError && (
        <p role="alert" className="text-sm text-destructive">
          {loadingError}
        </p>
      )}
      {!dialog && error && (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {tab === "Visão Geral" && <CareerOverview explore={explore} />}
      {tab === "Trilhas de Carreira" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(
                [
                  { id: "technical", name: "Carreira técnica", icon: Route },
                  {
                    id: "leadership",
                    name: "Carreira de liderança",
                    icon: Users,
                  },
                ] as const
              ).map(({ id, name, icon: Icon }) => (
                <Button
                  key={id}
                  size="sm"
                  variant={path === id ? "default" : "outline"}
                  aria-pressed={path === id}
                  onClick={() => {
                    setPath(id);
                    setRequestedSector("");
                  }}
                >
                  <Icon />
                  {name}
                </Button>
              ))}
            </div>
            {path === "technical" && (
              <label className="flex items-center gap-2 text-sm">
                Setor
                <Select
                  aria-label="Setor da trilha"
                  className="h-9 w-auto"
                  value={activeSector?.id ?? ""}
                  onChange={(e) => {
                    setSector(e.target.value);
                    setRequestedSector("");
                  }}
                >
                  {!activeSector && <option value="">Selecionar setor</option>}
                  {sectors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {path === "leadership"
                ? "Liderança"
                : (activeSector?.name ?? requestedSector)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Caminhos distintos, igualmente valorizados. Ambos podem incluir
              atividades operacionais.
            </p>
          </div>
          {path === "technical" && !activeSector ? (
            <section className="rounded-xl border border-dashed bg-card p-6">
              <h3 className="font-semibold">
                {requestedSector || "Setor"} ainda não está cadastrado
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Os setores desta página são os mesmos de Colaboradores.
              </p>
              {management && (
                <Button asChild className="mt-3" size="sm" variant="outline">
                  <Link href="/gente-gestao/pessoas">
                    Abrir Colaboradores
                    <ArrowUpRight />
                  </Link>
                </Button>
              )}
            </section>
          ) : (
            <AscendingPath
              levels={trackLevels}
              management={management}
              select={(value) => open({ kind: "level", value, editing: false })}
              edit={(value) => open({ kind: "level", value, editing: true })}
              move={move}
              remove={(value) => open({ kind: "delete-level", value })}
              newLevel={newLevel}
            />
          )}
        </>
      )}
      {management && tab === "Cargos e Salários" && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-44 flex-1">
              <Search
                size={15}
                className="absolute left-3 top-3 text-muted-foreground"
              />
              <Input
                aria-label="Buscar cargos e níveis"
                className="h-9 pl-9"
                placeholder="Buscar cargo ou nível…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <Select
              aria-label="Setor dos salários"
              className="h-9 w-auto"
              value={salarySector}
              onChange={(e) => setSalarySector(e.target.value)}
            >
              <option value="">Todos os setores</option>
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Button
              size="sm"
              disabled={!sectors.length}
              onClick={() =>
                open({
                  kind: "range",
                  value: {
                    id: crypto.randomUUID(),
                    sectorId: salarySector || sectors[0]?.id || "",
                    positionId: "",
                    levelId: "",
                    min: 0,
                    reference: 0,
                    max: 0,
                  },
                })
              }
            >
              <Plus />
              Nova faixa
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Valores fictícios e editáveis. Carreiras técnica e de liderança têm
            remunerações independentes.
          </p>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="bg-muted/50 text-xs">
                <tr>
                  {[
                    "Setor",
                    "Cargo ou posição",
                    "Nível",
                    "Valor mínimo",
                    "Valor de referência",
                    "Valor máximo",
                    "Ações",
                  ].map((h) => (
                    <th key={h} className="px-3 py-2.5 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRanges.map((range) => {
                  const level = plan.levels.find((l) => l.id === range.levelId),
                    sector = registry.settings.sectors.find(
                      (s) => s.id === range.sectorId,
                    );
                  return (
                    <tr key={range.id} className="border-t">
                      <td className="px-3 py-2">
                        {sector?.name ?? "Setor anterior"}
                        {sector && !sector.active && (
                          <span className="ml-1 text-xs text-muted-foreground">
                            (inativo)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {level?.intern
                          ? `Estágio · ${range.hours ?? "—"}h`
                          : (registry.settings.positions.find(
                              (p) => p.id === range.positionId,
                            )?.name ?? "Cargo anterior")}
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-medium">
                          {level?.name ?? "Nível anterior"}
                        </span>
                        <span className="ml-1 text-xs text-muted-foreground">
                          {level?.path === "leadership"
                            ? "Liderança"
                            : "Técnica"}
                        </span>
                      </td>
                      {[range.min, range.reference, range.max].map((n, i) => (
                        <td key={i} className="px-3 py-2 tabular-nums">
                          {brl(n)}
                        </td>
                      ))}
                      <td className="px-3 py-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Editar faixa ${level?.name} ${range.hours ?? ""}`}
                          onClick={() => open({ kind: "range", value: range })}
                        >
                          <Pencil />
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            open({ kind: "delete-range", id: range.id })
                          }
                        >
                          Excluir
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {!filteredRanges.length && (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-8 text-center text-muted-foreground"
                    >
                      Nenhuma faixa encontrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      {management && tab === "Evoluções e Reajustes" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Select
              aria-label="Situação das evoluções"
              className="h-9 w-auto"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">Todas as situações</option>
              {["Em análise", "Aprovado", "Reprovado", "Efetivado"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            {scope.rh && (
              <Button size="sm" onClick={() => open({ kind: "evolution" })}>
                <Plus />
                Nova evolução
              </Button>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {plan.evolutions
              .filter((e) => !status || e.status === status)
              .map((e) => {
                const delta = monthlyDifference(e);
                return (
                  <button
                    key={e.id}
                    onClick={() => open({ kind: "evolution-detail", id: e.id })}
                    className="rounded-xl border bg-card p-4 text-left transition hover:border-orange-300 hover:shadow-sm motion-reduce:transition-none"
                  >
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <Badge>{e.status}</Badge>
                      {e.demo && (
                        <span className="text-[10px] text-muted-foreground">
                          Exemplo fictício
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold">
                      {registry.people.find((p) => p.id === e.personId)?.name ??
                        e.personName}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {e.kind} · {e.planned.split("-").reverse().join("/")}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3 text-sm">
                      <span>{e.after.levelName}</span>
                      <ChevronRight size={16} />
                      <strong>{brl(e.after.amount)}</strong>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Diferença mensal:{" "}
                      {delta.amount === null ? "—" : brl(delta.amount)}
                      {delta.percent === null
                        ? ""
                        : ` · ${delta.percent.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`}
                    </p>
                  </button>
                );
              })}
          </div>
          {!plan.evolutions.filter((e) => !status || e.status === status)
            .length && (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              Nenhuma evolução nesta situação. O RH pode registrar uma nova
              análise.
            </p>
          )}
        </>
      )}
      {dialog?.kind === "level" && (
        <Modal
          title={`${dialog.editing ? "Editar" : "Conhecer"} nível · ${dialog.value.name || "Novo nível"}`}
          close={() => setDialog(null)}
        >
          {dialog.editing && management ? (
            <LevelForm
              initial={dialog.value}
              cancel={() => setDialog(null)}
              save={async (value) => {
                await persist(
                  (p, r) => [saveLevel(p, r, scope, value), r],
                  "Nível salvo.",
                );
                setDialog(null);
              }}
            />
          ) : (
            <>
              <LevelContent level={dialog.value} />
              {management && (
                <Button
                  className="mt-4"
                  size="sm"
                  variant="outline"
                  onClick={() => open({ ...dialog, editing: true })}
                >
                  Editar nível
                </Button>
              )}
            </>
          )}
        </Modal>
      )}
      {dialog?.kind === "range" && management && (
        <Modal
          title={`${plan.levels.find((l) => l.id === dialog.value.levelId)?.intern ? "Bolsa-auxílio" : "Faixa de remuneração"}`}
          close={() => setDialog(null)}
        >
          <RangeForm
            initial={dialog.value}
            registry={registry}
            plan={plan}
            save={async (value) => {
              await persist(
                (p, r) => [saveRange(p, r, scope, value), r],
                "Faixa salva.",
              );
              setDialog(null);
            }}
          />
        </Modal>
      )}
      {dialog?.kind === "evolution" && scope.rh && (
        <Modal
          title={dialog.value ? "Editar evolução" : "Nova evolução"}
          close={() => setDialog(null)}
        >
          <EvolutionForm
            initial={dialog.value}
            registry={registry}
            plan={plan}
            org={scope.org}
            save={async (value) => {
              await persist(
                (p, r) => [registerEvolution(p, r, scope, value), r],
                "Evolução enviada para análise da Diretoria.",
              );
              setDialog(null);
            }}
          />
        </Modal>
      )}
      {dialog?.kind === "evolution-detail" &&
        selectedEvolution &&
        management && (
          <Modal
            title={`Evolução · ${selectedEvolution.personName}`}
            close={() => setDialog(null)}
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge>{selectedEvolution.status}</Badge>
                <span className="text-sm">
                  {selectedEvolution.kind} ·{" "}
                  {selectedEvolution.planned.split("-").reverse().join("/")}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-xl border p-4">
                  <p className="mb-2 text-xs text-muted-foreground">
                    Situação atual na análise
                  </p>
                  <h3 className="font-semibold">
                    {selectedEvolution.before.type === "intern"
                      ? "Estágio"
                      : selectedEvolution.before.position}
                  </h3>
                  <p className="text-sm">
                    {selectedEvolution.before.department} ·{" "}
                    {selectedEvolution.before.terms.careerLevel ??
                      "Nível não informado"}
                  </p>
                  <strong className="mt-2 block">
                    {brl(selectedEvolution.currentAmount)}
                  </strong>
                </section>
                <section className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
                  <p className="mb-2 text-xs text-muted-foreground">Proposta</p>
                  <h3 className="font-semibold">
                    {selectedEvolution.after.positionName}
                  </h3>
                  <p className="text-sm">
                    {selectedEvolution.after.sectorName} ·{" "}
                    {selectedEvolution.after.levelName}
                    {selectedEvolution.after.hours &&
                      ` · ${selectedEvolution.after.hours}h`}
                  </p>
                  <strong className="mt-2 block">
                    {brl(selectedEvolution.after.amount)}
                  </strong>
                </section>
              </div>
              <p className="rounded-lg bg-muted p-3 text-sm">
                Diferença mensal:{" "}
                <strong>
                  {brl(monthlyDifference(selectedEvolution).amount ?? 0)}
                </strong>{" "}
                ·{" "}
                {monthlyDifference(selectedEvolution).percent?.toLocaleString(
                  "pt-BR",
                  { maximumFractionDigits: 2 },
                ) ?? "Não disponível"}
                {monthlyDifference(selectedEvolution).percent !== null
                  ? "%"
                  : ""}
              </p>
              <section>
                <h3 className="mb-1 text-sm font-semibold">Justificativa</h3>
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {selectedEvolution.reason}
                </p>
              </section>
              <details className="rounded-xl border p-3">
                <summary className="cursor-pointer text-sm">
                  Histórico da evolução
                </summary>
                <ol className="mt-3 space-y-2">
                  {selectedEvolution.events.map((e, i) => (
                    <li
                      key={i}
                      className="border-l-2 border-orange-200 pl-3 text-xs"
                    >
                      <p>{e.text}</p>
                      <p className="mt-1 text-muted-foreground">
                        {e.author} · {new Date(e.at).toLocaleString("pt-BR")}
                      </p>
                    </li>
                  ))}
                </ol>
              </details>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                {scope.rh &&
                  selectedEvolution.by === scope.user &&
                  selectedEvolution.status === "Em análise" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        open({ kind: "evolution", value: selectedEvolution })
                      }
                    >
                      Editar análise
                    </Button>
                  )}
                {scope.director &&
                  selectedEvolution.status === "Em análise" && (
                    <>
                      <Button
                        size="sm"
                        disabled={busy || selectedEvolution.by === scope.user}
                        variant="outline"
                        onClick={() =>
                          run(
                            (p, r) => [
                              decideEvolution(
                                p,
                                r,
                                scope,
                                selectedEvolution.id,
                                false,
                              ),
                              r,
                            ],
                            "Análise reprovada.",
                          )
                        }
                      >
                        Reprovar
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy || selectedEvolution.by === scope.user}
                        onClick={() =>
                          run(
                            (p, r) => [
                              decideEvolution(
                                p,
                                r,
                                scope,
                                selectedEvolution.id,
                                true,
                              ),
                              r,
                            ],
                            "Análise aprovada pela Diretoria.",
                          )
                        }
                      >
                        Aprovar
                      </Button>
                    </>
                  )}
                {scope.rh && selectedEvolution.status === "Aprovado" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run(
                        (p, r) => [
                          reopenEvolution(p, r, scope, selectedEvolution.id),
                          r,
                        ],
                        "Análise reaberta. A revisão exige nova aprovação.",
                      )
                    }
                  >
                    Reabrir para revisão
                  </Button>
                )}
                {scope.rh && selectedEvolution.status === "Aprovado" && (
                  <Button
                    size="sm"
                    onClick={() =>
                      open({ kind: "implement", id: selectedEvolution.id })
                    }
                  >
                    Efetivar demonstração
                  </Button>
                )}
                {selectedEvolution.status === "Efetivado" && (
                  <Button size="sm" asChild variant="outline">
                    <Link
                      href={`/gente-gestao/pessoas/${selectedEvolution.personId}`}
                    >
                      Abrir cadastro local
                      <ArrowUpRight />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </Modal>
        )}
      {(dialog?.kind === "delete-level" ||
        dialog?.kind === "delete-range" ||
        dialog?.kind === "implement") &&
        management && (
          <Modal
            title={
              dialog.kind === "implement"
                ? "Efetivar no cadastro local?"
                : dialog.kind === "delete-level"
                  ? "Excluir este nível?"
                  : "Excluir esta faixa?"
            }
            close={() => setDialog(null)}
          >
            <p className="mb-4 text-sm text-muted-foreground">
              {dialog.kind === "implement"
                ? "A posição, o nível e a remuneração serão atualizados apenas na Base Central deste navegador. O histórico será preservado."
                : dialog.kind === "delete-level"
                  ? "O nível sairá da trilha. Níveis associados a faixas, análises em aberto ou colaboradores devem ser preservados."
                  : "Esta faixa será removida. Nenhum salário de colaborador será alterado."}
            </p>
            {error && (
              <p role="alert" className="mb-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialog(null)}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => {
                  void persist(
                    (p, r) => {
                      if (dialog.kind === "implement") {
                        const next = implementEvolution(p, r, scope, dialog.id);
                        return [next.plan, next.registry];
                      }
                      if (dialog.kind === "delete-range")
                        return [
                          {
                            ...p,
                            ranges: p.ranges.filter((x) => x.id !== dialog.id),
                          },
                          r,
                        ];
                      const id = dialog.value.id;
                      if (
                        p.ranges.some((x) => x.levelId === id) ||
                        p.evolutions.some(
                          (e) =>
                            e.after.levelId === id &&
                            ["Em análise", "Aprovado"].includes(e.status),
                        ) ||
                        r.people.some(
                          (person) =>
                            current(person)?.terms.careerLevelId === id,
                        )
                      )
                        throw Error(
                          "Este nível está em uso. Preserve-o ou atualize suas associações antes de excluir.",
                        );
                      return [
                        {
                          ...p,
                          levels: p.levels.map((l) =>
                            l.id === id ? { ...l, archived: true } : l,
                          ),
                        },
                        r,
                      ];
                    },
                    dialog.kind === "implement"
                      ? "Evolução efetivada no cadastro local."
                      : "Registro removido.",
                  )
                    .then(() => setDialog(null))
                    .catch(() => {});
                }}
              >
                {dialog.kind === "implement"
                  ? "Confirmar efetivação"
                  : "Excluir"}
              </Button>
            </div>
          </Modal>
        )}
    </div>
  );
}
