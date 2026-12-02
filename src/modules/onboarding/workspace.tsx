"use client";
import { RecruitmentOffboarding } from "@/modules/recruitment/offboarding-bridge";
import { type State as RecruitmentState } from "@/modules/recruitment/model";
import { RecruitmentAdmissions } from "@/modules/recruitment/handoff";
import { OnboardingCulture } from "@/modules/culture/manual";
import type { CultureState } from "@/modules/culture/model";
import { AcademyReferences } from "@/modules/academy/links";
import type { Scope as AcademyScope } from "@/modules/career/model";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Upload } from "@/modules/academy/components";
import { FileCard } from "@/modules/documents/file-card";
import { initialRegistry, type Registry } from "@/modules/people/registry";
import type { DocumentsContext } from "@/modules/people/document-scope";
import { loadLocalDemo } from "@/modules/local-demo/use-local-demo";
import { journeyPeople, type JourneyPerson } from "./people-directory";
import {
  Plus,
  Search,
  SlidersHorizontal,
  Users,
  Clock3,
  CheckCircle2,
  Layers,
  GripVertical,
  MoreHorizontal,
  CalendarDays,
  RotateCcw,
  Archive,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { useLocalDemo } from "@/modules/local-demo/use-local-demo";
import {
  type State,
  type Termination,
  type Scope,
  type Process,
  type Template,
  type Stage,
  type Contract,
  project,
  progress,
  overdue,
  compose,
  defaultDuration,
  canManage,
  canComplete,
  newStage,
} from "./model";
import { Modal, Meter, StageEditor, StageContents } from "./components";
const onboardingTracks = [
  ["institutional", "Trilha institucional", "RH"],
  ["technical", "Trilha técnica", "Liderança"],
] as const;
const dates = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
const stageDate = (p: Process, s: Stage) =>
  new Date(new Date(p.start + "T12:00:00").getTime() + s.days * 86400000)
    .toISOString()
    .slice(0, 10);
export function OnboardingWorkspace({
  initial,
  scope,
  academyScope,
  initialCulture,
  initialRecruitment,
  peopleContext,
}: {
  initial: State;
  peopleContext?: DocumentsContext;
  scope: Scope;
  academyScope?: AcademyScope;
  initialCulture?: CultureState;
  initialRecruitment?: RecruitmentState;
}) {
  const offboarding = scope.journey === "offboarding";
  const title = offboarding ? "Offboarding" : "Onboarding";
  const listTab = "Acompanhamento";
  const modelTab = "Templates";
  const tracks = (
    offboarding
      ? ([
          ["institutional", "Trilha RH", "RH"],
          ["technical", "Trilha operacional", "Liderança"],
        ] as const)
      : onboardingTracks
  ).filter(
    ([kind]) => !offboarding || scope.mode !== "leader" || kind === "technical",
  );
  const firstTrack =
    offboarding && scope.mode !== "rh" ? "technical" : "institutional";
  const {
    value: state,
    setValue: set,
    ready,
    error,
  } = useLocalDemo(scope.key, initial, (s) => project(s, scope));
  const [tab, setTab] = useState("Acompanhamento");
  const [view, setView] = useState("kanban");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [templateQuery, setTemplateQuery] = useState("");
  const [situation, setSituation] = useState("");
  const [notice, setNotice] = useState("");
  const [directory, setDirectory] = useState<JourneyPerson[]>([]);
  const [configuredSectors, setConfiguredSectors] = useState<string[]>([]);
  const [directoryReady, setDirectoryReady] = useState(false);
  useEffect(() => {
    if (!peopleContext) return;
    let alive = true;
    const refresh = () =>
      loadLocalDemo<Registry>(peopleContext.storageKey)
        .then((saved) => {
          if (alive) {
            const registry = saved ?? initialRegistry(peopleContext.org);
            setConfiguredSectors(
              registry.settings.sectors
                .filter((s) => s.active)
                .map((s) => s.name),
            );
            if (scope.mode === "rh")
              setDirectory(journeyPeople(registry, peopleContext.org));
            setDirectoryReady(true);
          }
        })
        .catch(() => {
          if (alive)
            setNotice("Não foi possível abrir a base local de Colaboradores.");
        });
    refresh();
    window.addEventListener("focus", refresh);
    const changed = (event: Event) => {
      if ((event as CustomEvent).detail?.key === peopleContext.storageKey)
        refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    return () => {
      alive = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("youcon-local-demo-saved", changed);
    };
  }, [peopleContext, scope.mode]);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("");
  const [contract, setContract] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [track, setTrack] = useState<"institutional" | "technical">(firstTrack);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    stage: Stage;
    template?: string;
    process?: string;
    track: "institutional" | "technical";
  } | null>(null);
  const [creating, setCreating] = useState(false);
  const [phaseAction, setPhaseAction] = useState<{
    id: string;
    action: string;
  } | null>(null);
  const [phaseName, setPhaseName] = useState("");
  const [phaseColor, setPhaseColor] = useState("#fb923c");
  const [transfer, setTransfer] = useState("");
  const [phaseError, setPhaseError] = useState("");
  const [confirmation, setConfirmation] = useState<{
    title: string;
    run: () => void;
  } | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const rh = scope.mode === "rh";
  const professional = scope.mode === "professional";
  const process = state.processes.find((p) => p.id === selected);
  const template = state.templates.find((t) => t.id === templateId);
  const visible = state.processes.filter(
    (p) =>
      (!query ||
        p.name
          .toLocaleLowerCase("pt-BR")
          .includes(query.toLocaleLowerCase("pt-BR"))) &&
      (!configuredSectors.includes(sector) || p.sector === sector) &&
      (!contract || p.contract === contract) &&
      (!situation ||
        (situation === "done"
          ? p.archived || p.column === "done"
          : situation === "archived"
            ? p.archived
            : !p.archived && p.column !== "done")),
  );
  const active = visible.filter((p) => !p.archived && p.column !== "done");
  const allStages = (p: Process) => [...p.institutional, ...p.technical];
  const pending = (p: Process) =>
    allStages(p)
      .flatMap((s) => s.tasks)
      .filter((t) => t.required && !t.done).length;
  const late = active.filter((p) => allStages(p).some((s) => overdue(p, s)));
  function update(
    fn: (s: State) => State,
    text: string,
    id?: string,
    eventTrack?: Template["track"],
  ) {
    const event = {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      actor: scope.name,
      text,
      process: id,
      track: eventTrack,
    };
    set((s) => ({ ...fn(s), events: [event, ...s.events] }));
    setNotice(text);
  }
  function updateProcess(
    p: Process,
    patch: Partial<Process>,
    text: string,
    eventTrack?: Template["track"],
  ) {
    update(
      (s) => ({
        ...s,
        processes: s.processes.map((x) =>
          x.id === p.id ? { ...x, ...patch } : x,
        ),
      }),
      text,
      p.id,
      eventTrack,
    );
  }
  function move(id: string, column: string) {
    const p = state.processes.find((p) => p.id === id);
    if (!rh || !p || p.archived || !state.columns.some((c) => c.id === column))
      return;
    if (column === "done" && pending(p)) {
      setNotice(
        "Conclua as atividades obrigatórias das duas trilhas antes de finalizar.",
      );
      return;
    }
    if (p.column === column) return;
    updateProcess(
      p,
      { column },
      `${p.name} movido para ${state.columns.find((c) => c.id === column)?.name}.`,
    );
  }
  function patchStage(
    p: Process,
    kind: typeof track,
    stage: Stage,
    completion = false,
  ) {
    const old = p[kind].find((s) => s.id === stage.id);
    if (
      offboarding &&
      scope.mode === "leader" &&
      (old?.owner !== "Liderança" ||
        stage.owner !== "Liderança" ||
        kind !== "technical")
    )
      return;
    if (
      !old ||
      !(completion
        ? canComplete(scope, p, kind, old)
        : canManage(scope, p, kind))
    )
      return;
    updateProcess(
      p,
      { [kind]: p[kind].map((s) => (s.id === stage.id ? stage : s)) },
      `${completion ? "Atividades atualizadas" : "Etapa editada"}: ${stage.name} · ${kind === "technical" ? (offboarding ? "trilha operacional" : "trilha técnica") : offboarding ? "trilha RH" : "trilha institucional"}.`,
      kind,
    );
  }
  function saveTemplate(t: Template, text: string) {
    t = { ...t, sector: "Todos", job: "Todos" };
    const previous = state.templates.find((x) => x.id === t.id);
    if (previous && previous.name !== t.name)
      t = {
        ...t,
        previousNames: [...(previous.previousNames ?? []), previous.name],
      };
    if (scope.mode === "leader")
      t = {
        ...t,
        status: t.status === "Rascunho" ? "Rascunho" : "Em revisão",
      };
    if (
      !rh &&
      (scope.mode !== "leader" ||
        t.track !== "technical" ||
        t.leader !== scope.user)
    )
      return;
    update(
      (s) => ({
        ...s,
        templates: s.templates.some((x) => x.id === t.id)
          ? s.templates.map((x) => (x.id === t.id ? t : x))
          : [t, ...s.templates],
      }),
      text,
    );
  }
  function createTemplate() {
    const t: Template = {
      id: crypto.randomUUID(),
      name: offboarding
        ? "Novo modelo de offboarding"
        : "Novo modelo de onboarding",
      termination: offboarding ? "Voluntário" : undefined,
      track: rh ? "institutional" : "technical",
      contract: "CLT",
      sector: "Todos",
      job: "Todos",
      leader: scope.user,
      status: "Rascunho",
      version: 1,
      stages: [
        {
          ...newStage(offboarding),
          ...(offboarding && rh ? { owner: "RH" as const } : {}),
        },
      ],
    };
    saveTemplate(t, "Modelo demonstrativo criado.");
    setTemplateId(t.id);
  }
  if (!ready) return <p role="status">Carregando sua demonstração local…</p>;
  return (
    <div
      data-journey-workspace
      className="relative w-full min-w-0 max-w-full space-y-3 overflow-x-clip"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-[11px] text-muted-foreground">
          Dados fictícios · Salvos neste navegador. Sem alterações de contratos
          ou acessos reais.
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setConfirmation({
                title:
                  "Restaurar os exemplos? As alterações locais serão descartadas.",
                run: () => {
                  set(initial);
                  setSelected(null);
                  setTemplateId(null);
                  setNotice("Demonstração restaurada neste navegador.");
                },
              });
            }}
          >
            <RotateCcw />
            Restaurar demonstração
          </Button>
        </div>
      </div>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Onboarding e Offboarding
          </h1>
          <div className="mt-2 flex gap-1.5">
            <Button
              asChild
              size="sm"
              variant={!offboarding ? "default" : "outline"}
            >
              <Link href="/onboarding-offboarding">Onboarding</Link>
            </Button>
            {(scope.mode !== "professional" ||
              scope.simulatedProfessionalOffboarding) && (
              <Button
                asChild
                size="sm"
                variant={offboarding ? "default" : "outline"}
              >
                <Link href="/offboarding">Offboarding</Link>
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {rh && (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus />
              {offboarding ? "Novo offboarding" : "Novo onboarding"}
            </Button>
          )}
        </div>
      </header>
      <nav
        aria-label={`Abas do ${title.toLowerCase()}`}
        className="flex gap-1 overflow-x-auto border-b pb-1"
      >
        {[listTab, modelTab].map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "secondary" : "ghost"}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </nav>
      {notice && (
        <p className="text-xs text-emerald-800" role="status">
          {notice}
        </p>
      )}
      {offboarding && academyScope?.rh && initialRecruitment && (
        <RecruitmentOffboarding
          initial={initialRecruitment}
          scope={academyScope}
          target={state}
          change={set}
        />
      )}
      {!offboarding && academyScope?.rh && (
        <RecruitmentAdmissions
          scope={academyScope}
          target={state}
          change={set}
        />
      )}
      {tab === listTab && (
        <>
          <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              [
                Users,
                active.length,
                "Jornadas em andamento",
                "bg-orange-50 text-orange-700",
              ],
              [
                Clock3,
                late.length,
                "Com prazos pendentes",
                "bg-rose-50 text-rose-700",
              ],
              [
                CheckCircle2,
                visible.filter((p) => p.archived || p.column === "done").length,
                "Jornadas concluídas",
                "bg-emerald-50 text-emerald-700",
              ],
              [
                Layers,
                active.length
                  ? Math.round(
                      active.reduce((n, p) => n + progress(allStages(p)), 0) /
                        active.length,
                    )
                  : 0,
                "Progresso médio (%)",
                "bg-violet-50 text-violet-700",
              ],
            ].map(([Icon, n, label, color]) => {
              const I = Icon as typeof Users;
              return (
                <article
                  className="rounded-xl border bg-card px-3 py-2.5"
                  key={String(label)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {String(label)}
                    </span>
                    <span className={`rounded-lg p-1.5 ${color}`}>
                      <I size={15} />
                    </span>
                  </div>
                  <p className="mt-0.5 text-2xl font-semibold tracking-tight">
                    {String(n)}
                  </p>
                </article>
              );
            })}
          </section>
        </>
      )}
      {tab === listTab && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <label className="relative min-w-0 flex-1">
              <Search
                size={14}
                className="absolute top-3 left-3 text-muted-foreground"
              />
              <Input
                aria-label="Buscar profissional"
                className="h-9 pl-9"
                placeholder="Nome do profissional…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <Button
              size="sm"
              variant={filtersOpen ? "secondary" : "outline"}
              aria-expanded={filtersOpen}
              aria-controls="journey-filters"
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <SlidersHorizontal />
              Filtros
              {[sector, contract, situation].filter(Boolean).length > 0 && (
                <span className="rounded bg-orange-100 px-1.5 text-xs text-orange-800">
                  {[sector, contract, situation].filter(Boolean).length}
                </span>
              )}
            </Button>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={view === "kanban" ? "default" : "outline"}
                onClick={() => setView("kanban")}
              >
                Kanban
              </Button>
              <Button
                size="sm"
                variant={view === "list" ? "default" : "outline"}
                onClick={() => setView("list")}
              >
                Lista
              </Button>
            </div>
          </div>
          {filtersOpen && (
            <div
              id="journey-filters"
              className="grid gap-2 rounded-xl border bg-card p-3 sm:grid-cols-3"
            >
              <label className="text-xs">
                Setor
                <Select
                  aria-label="Filtrar setor"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                >
                  <option value="">Todos os setores</option>
                  {configuredSectors.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </Select>
              </label>
              <label className="text-xs">
                Vínculo
                <Select
                  aria-label="Filtrar vínculo"
                  value={contract}
                  onChange={(e) => setContract(e.target.value)}
                >
                  <option value="">Todos os vínculos</option>
                  {["CLT", "Estágio", "PJ"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </Select>
              </label>
              <label className="text-xs">
                Situação
                <Select
                  aria-label="Filtrar situação"
                  value={situation}
                  onChange={(e) => setSituation(e.target.value)}
                >
                  <option value="">Todas</option>
                  <option value="active">Em andamento</option>
                  <option value="done">Concluídos</option>
                  <option value="archived">Arquivados</option>
                </Select>
              </label>
            </div>
          )}
        </div>
      )}
      {tab === listTab && (
        <>
          {view === "list" && (
            <div className="space-y-3">
              {visible.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelected(p.id);
                    setTrack(firstTrack);
                  }}
                  className="flex w-full flex-wrap items-center gap-4 rounded-2xl border bg-white p-5 text-left"
                >
                  <Avatar name={p.name} />
                  <div className="flex-1">
                    <h2 className="font-semibold">{p.name}</h2>
                    <p className="text-sm">
                      {p.sector} · {p.contract}
                    </p>
                  </div>
                  <Badge>
                    {p.archived
                      ? "Arquivado"
                      : p.column === "done"
                        ? "Concluído"
                        : state.columns.find((c) => c.id === p.column)?.name}
                  </Badge>
                  <span className="text-sm">{progress(allStages(p))}%</span>
                </button>
              ))}
              {!visible.length && <Empty text="Nenhum processo encontrado." />}
            </div>
          )}
          {view === "kanban" && (
            <div
              className="flex w-full max-w-full items-start gap-3 overflow-x-auto pb-2"
              aria-label="Quadro Kanban"
            >
              {state.columns.map((column) => {
                const cards = visible.filter((p) =>
                  p.archived ? column.id === "done" : p.column === column.id,
                );
                return (
                  <section
                    key={column.id}
                    data-column={column.id}
                    style={{ borderTopColor: column.color }}
                    aria-label={column.name}
                    className={`min-h-96 min-w-[260px] flex-1 shrink-0 rounded-xl border border-t-[3px] bg-stone-100/80 p-2 ${drag ? "border-dashed" : ""}`}
                    onDragOver={(e) => {
                      if (rh) e.preventDefault();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      move(e.dataTransfer.getData("text/plain"), column.id);
                      setDrag(null);
                    }}
                  >
                    <header className="mb-2 flex items-center justify-between gap-1 px-1 py-1">
                      <h2 className="flex items-center gap-2 text-sm font-semibold">
                        {column.name}
                        <span className="rounded-md bg-white px-2 py-0.5 text-xs text-muted-foreground">
                          {cards.length}
                        </span>
                      </h2>
                      {rh && (
                        <details className="relative">
                          <summary
                            aria-label={`Opções da fase ${column.name}`}
                            className="cursor-pointer list-none rounded p-1"
                          >
                            <MoreHorizontal size={18} />
                          </summary>
                          <div className="absolute right-0 z-20 grid min-w-48 rounded-xl border bg-card p-1 shadow-lg">
                            {[
                              "Renomear fase",
                              "Alterar cor",
                              "Mover para esquerda",
                              "Mover para direita",
                              "Criar nova fase",
                              "Excluir fase",
                            ].map((action) => (
                              <Button
                                key={action}
                                size="sm"
                                variant="ghost"
                                className="justify-start"
                                disabled={
                                  (action === "Excluir fase" &&
                                    column.id === "done") ||
                                  (action === "Mover para esquerda" &&
                                    state.columns[0].id === column.id) ||
                                  (action === "Mover para direita" &&
                                    state.columns.at(-1)?.id === column.id)
                                }
                                onClick={(e) => {
                                  e.currentTarget
                                    .closest("details")
                                    ?.removeAttribute("open");
                                  if (action.startsWith("Mover")) {
                                    const columns = [...state.columns];
                                    const i = columns.findIndex(
                                        (c) => c.id === column.id,
                                      ),
                                      j =
                                        i +
                                        (action.endsWith("esquerda") ? -1 : 1);
                                    if (j < 0 || j >= columns.length) return;
                                    [columns[i], columns[j]] = [
                                      columns[j],
                                      columns[i],
                                    ];
                                    update(
                                      (s) => ({ ...s, columns }),
                                      "Fase reordenada.",
                                    );
                                    return;
                                  }
                                  setPhaseName(
                                    action === "Criar nova fase"
                                      ? ""
                                      : column.name,
                                  );
                                  setPhaseColor(column.color);
                                  setTransfer("");
                                  setPhaseError("");
                                  setPhaseAction({ id: column.id, action });
                                }}
                              >
                                {action}
                              </Button>
                            ))}
                          </div>
                        </details>
                      )}
                    </header>
                    <div className="space-y-3">
                      {cards.map((p) => (
                        <article
                          key={p.id}
                          draggable={rh && !p.archived}
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", p.id);
                            setDrag(p.id);
                          }}
                          onDragEnd={() => setDrag(null)}
                          className="rounded-xl border bg-card p-3 shadow-sm transition-shadow hover:shadow-md"
                        >
                          <div className="mb-2 flex items-start justify-between gap-2">
                            <Badge>{p.contract}</Badge>
                            {rh && (
                              <GripVertical
                                aria-label="Arrastar card"
                                size={16}
                                className="cursor-grab text-muted-foreground"
                              />
                            )}
                          </div>
                          <button
                            onClick={() => {
                              setSelected(p.id);
                              setTrack(firstTrack);
                            }}
                            className="mb-2 flex w-full items-center gap-2 text-left"
                          >
                            <Avatar name={p.name} />
                            <div>
                              <h3 className="text-sm font-semibold hover:text-primary">
                                {p.name}
                              </h3>
                              <p className="mt-1 text-[11px] text-muted-foreground">
                                {p.job} · {p.sector}
                              </p>
                            </div>
                          </button>
                          <div className="space-y-3">
                            {tracks.map(([kind, label]) => (
                              <div key={kind}>
                                <p className="mb-1.5 flex justify-between text-[11px] text-muted-foreground">
                                  <span>{label}</span>
                                  <span>{progress(p[kind])}%</span>
                                </p>
                                <Meter
                                  value={progress(p[kind])}
                                  color={
                                    kind === "technical"
                                      ? "bg-violet-400"
                                      : "bg-orange-400"
                                  }
                                />
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 flex justify-between gap-2 border-t pt-3 text-[10px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <CalendarDays size={12} />
                              {dates(p.start)} · {p.duration} dias
                            </span>
                            <span
                              className={
                                allStages(p).some((s) => overdue(p, s))
                                  ? "text-rose-700"
                                  : ""
                              }
                            >
                              {pending(p)} pendências
                            </span>
                          </div>
                          {rh && (
                            <Select
                              aria-label={`Mover ${p.name}`}
                              disabled={p.archived}
                              className="mt-3 text-xs"
                              value={p.column}
                              onChange={(e) => move(p.id, e.target.value)}
                            >
                              {state.columns.map((c) => (
                                <option value={c.id} key={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </Select>
                          )}
                        </article>
                      ))}
                      {!cards.length && (
                        <p className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                          {rh
                            ? "Solte uma jornada aqui"
                            : "Nenhuma jornada nesta fase"}
                        </p>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
      {tab === modelTab && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <label className="relative block">
                <Search
                  size={15}
                  className="absolute left-3 top-3 text-muted-foreground"
                />
                <Input
                  className="h-9 w-full pl-9 sm:w-80"
                  aria-label="Buscar templates"
                  placeholder="Buscar template pelo nome…"
                  value={templateQuery}
                  onChange={(e) => setTemplateQuery(e.target.value)}
                />
              </label>
            </div>
            {!professional && (
              <Button size="sm" onClick={createTemplate}>
                <Plus />
                Criar modelo
              </Button>
            )}
          </div>
          {professional ? (
            <Empty text="Seus templates são definidos pelo RH e pela liderança. Consulte suas atividades em Acompanhamento." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {state.templates
                .filter((t) =>
                  t.name
                    .toLocaleLowerCase("pt-BR")
                    .includes(templateQuery.toLocaleLowerCase("pt-BR")),
                )
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setNotice("");
                      setTemplateId(t.id);
                    }}
                    className="rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary"
                  >
                    <div className="mb-2 flex justify-between">
                      <span
                        className={`rounded-lg p-2 ${t.track === "technical" ? "bg-violet-50 text-violet-600" : "bg-orange-50 text-orange-600"}`}
                      >
                        <Layers size={20} />
                      </span>
                      <Badge>{t.status}</Badge>
                    </div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {t.track === "technical"
                        ? offboarding
                          ? "Trilha operacional"
                          : "Trilha técnica"
                        : offboarding
                          ? "Trilha RH"
                          : "Trilha institucional"}{" "}
                      · v{t.version}
                    </p>
                    <h3 className="mt-2 text-base font-semibold">{t.name}</h3>
                    <p className="mt-3 text-xs text-muted-foreground">
                      {t.contract}
                      {t.termination && ` · ${t.termination}`}
                    </p>
                    <p className="mt-3 border-t pt-2 text-xs">
                      {t.stages.length} etapas{" "}
                      <span className="float-right text-primary">
                        Editar modelo →
                      </span>
                    </p>
                  </button>
                ))}
            </div>
          )}
        </>
      )}
      {process && (
        <Modal
          title={`Jornada de ${process.name}`}
          close={() => {
            setSelected(null);
            setEditing(null);
          }}
        >
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar name={process.name} />
              <div>
                <h3 className="text-xl font-semibold">{process.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {process.contract} · {process.sector} · {process.job}
                  {process.termination && ` · ${process.termination}`}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Início {dates(process.start)} · {process.duration} dias ·{" "}
                  {process.leaderName}
                </p>
              </div>
            </div>
            <Badge>{pending(process)} obrigatórias pendentes</Badge>
          </div>
          {!offboarding && academyScope && initialCulture && (
            <OnboardingCulture
              key={process.id}
              scope={academyScope}
              initial={initialCulture}
              ownProcess={process.user === academyScope.user}
            />
          )}
          {!offboarding && academyScope && (
            <AcademyReferences
              scope={academyScope}
              kind="onboarding"
              target={process.id}
            />
          )}
          {rh && (
            <div className="mb-5 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
              <label className="text-xs">
                Duração da jornada (dias)
                <DurationInput
                  key={process.id}
                  value={process.duration}
                  onCommit={(n) => {
                    if (n !== process.duration)
                      updateProcess(
                        process,
                        { duration: n },
                        `Duração de ${process.name} ajustada para ${n} dias.`,
                      );
                  }}
                />
              </label>
              <p className="self-center text-xs leading-5 text-muted-foreground">
                {offboarding
                  ? "Prazos demonstrativos e personalizáveis; não são orientação legal ou contratual. Marcar tarefas não desliga pessoas, não cancela contratos e não revoga acessos."
                  : "CLT: padrão 90 dias · Estágio: padrão 60 dias · PJ: duração combinada. Os prazos das etapas são contados a partir do início."}
              </p>
            </div>
          )}
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            {tracks.map(([kind, label, owner]) => (
              <button
                key={kind}
                onClick={() => setTrack(kind)}
                className={`rounded-xl border p-4 text-left ${track === kind ? "border-primary bg-accent" : "bg-card"}`}
              >
                <p className="flex justify-between text-sm font-semibold">
                  {label}
                  <span>{progress(process[kind])}%</span>
                </p>
                <p className="my-2 text-xs text-muted-foreground">
                  {owner} · {process[kind].length} etapas autorizadas
                </p>
                <Meter
                  value={progress(process[kind])}
                  color={
                    kind === "technical" ? "bg-violet-400" : "bg-orange-400"
                  }
                />
              </button>
            ))}
          </div>
          {editing?.process === process.id ? (
            <StageEditor
              offboarding={offboarding}
              operationalOnly={offboarding && !rh}
              administrativeOnly={
                offboarding && editing.track === "institutional"
              }
              key={editing.stage.id}
              initial={editing.stage}
              cancel={() => setEditing(null)}
              save={(s) => {
                patchStage(process, editing.track, s);
                setEditing(null);
              }}
            />
          ) : (
            <div className="space-y-4">
              {process[track].map((s, i) => {
                const allowed =
                  !process.archived &&
                  process.column !== "done" &&
                  canComplete(scope, process, track, s);
                return (
                  <details
                    key={s.id}
                    open={i === 0}
                    className="group overflow-hidden rounded-xl border bg-card"
                  >
                    <summary className="cursor-pointer p-5">
                      <span className="text-sm font-semibold">
                        {i + 1}. {s.name}
                      </span>
                      <span className="ml-3 text-xs text-muted-foreground">
                        {s.owner} · até {dates(stageDate(process, s))}
                      </span>
                      {overdue(process, s) && (
                        <span className="ml-2 text-xs text-rose-700">
                          Prazo pendente
                        </span>
                      )}
                    </summary>
                    <div className="space-y-4 border-t p-5">
                      <div className="flex items-center justify-between">
                        <Badge>{progress([s])}% da etapa</Badge>
                        {canManage(scope, process, track) &&
                          !process.archived &&
                          process.column !== "done" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setEditing({
                                  stage: s,
                                  process: process.id,
                                  track,
                                })
                              }
                            >
                              Editar etapa
                            </Button>
                          )}
                      </div>
                      {s.tasks.map((t) => (
                        <label
                          key={t.id}
                          className="flex items-start gap-3 rounded-lg bg-muted/50 p-3 text-sm"
                        >
                          <input
                            className="mt-1"
                            type="checkbox"
                            disabled={!allowed}
                            checked={t.done}
                            onChange={(e) =>
                              patchStage(
                                process,
                                track,
                                {
                                  ...s,
                                  tasks: s.tasks.map((x) =>
                                    x.id === t.id
                                      ? { ...x, done: e.target.checked }
                                      : x,
                                  ),
                                },
                                true,
                              )
                            }
                          />
                          <span
                            className={
                              t.done ? "text-muted-foreground line-through" : ""
                            }
                          >
                            {t.title}
                            {t.required && (
                              <span className="ml-2 text-[10px] text-primary">
                                Obrigatória
                              </span>
                            )}
                          </span>
                        </label>
                      ))}
                      {allowed && (
                        <Upload
                          label="Adicionar evidência"
                          onFile={(file) =>
                            patchStage(
                              process,
                              track,
                              {
                                ...s,
                                evidence: [
                                  ...(s.evidence ?? []),
                                  {
                                    ...file,
                                    author: scope.name,
                                    at: new Date().toISOString(),
                                  },
                                ],
                              },
                              true,
                            )
                          }
                        />
                      )}
                      {s.evidence?.map((file) => (
                        <FileCard key={file.id} file={file} />
                      ))}
                      <StageContents
                        stage={s}
                        editable={allowed}
                        onChange={(next) =>
                          patchStage(process, track, next, true)
                        }
                      />
                    </div>
                  </details>
                );
              })}
              {!process[track].length && (
                <Empty text="Não há atividades autorizadas para você nesta trilha." />
              )}
              {canManage(scope, process, track) &&
                !process.archived &&
                process.column !== "done" && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      const s = newStage(offboarding);
                      if (offboarding && track === "institutional")
                        s.owner = "RH";
                      updateProcess(
                        process,
                        { [track]: [...process[track], s] },
                        `Etapa adicionada à jornada de ${process.name}.`,
                      );
                      setEditing({ stage: s, process: process.id, track });
                    }}
                  >
                    <Plus />
                    Adicionar etapa
                  </Button>
                )}
            </div>
          )}
          {rh && !process.archived && (
            <Button
              className="mt-5"
              variant="outline"
              onClick={() => {
                if (pending(process)) {
                  setNotice("Existem atividades obrigatórias pendentes.");
                  return;
                }
                updateProcess(
                  process,
                  { archived: true, column: "done" },
                  `Jornada de ${process.name} concluída e arquivada.`,
                );
                setSelected(null);
              }}
            >
              <Archive />
              Concluir e arquivar jornada
            </Button>
          )}
        </Modal>
      )}
      {template && !professional && (
        <Modal
          title="Editor de modelo"
          close={() => {
            setTemplateId(null);
            setEditing(null);
          }}
        >
          {editing?.template === template.id ? (
            <StageEditor
              offboarding={offboarding}
              operationalOnly={offboarding && !rh}
              administrativeOnly={
                offboarding && editing.track === "institutional"
              }
              key={editing.stage.id}
              initial={editing.stage}
              cancel={() => setEditing(null)}
              save={(stage) => {
                saveTemplate(
                  {
                    ...template,
                    version: template.version + 1,
                    status: "Em revisão",
                    stages: template.stages.map((s) =>
                      s.id === stage.id ? stage : s,
                    ),
                  },
                  `Etapa do modelo ${template.name} atualizada; nova revisão necessária.`,
                );
                setEditing(null);
              }}
            />
          ) : (
            <div className="space-y-5">
              <p className="rounded-xl bg-accent p-4 text-xs leading-5">
                {offboarding
                  ? "Modelos operacionais precisam de aprovação do RH."
                  : "Modelos técnicos precisam de aprovação do RH."}{" "}
                Alterações criam uma nova revisão e não modificam processos em
                andamento.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs sm:col-span-2">
                  Nome do modelo
                  <Input
                    aria-label="Nome do modelo"
                    value={template.name}
                    onChange={(e) =>
                      saveTemplate(
                        {
                          ...template,
                          name: e.target.value,
                          status: "Rascunho",
                        },
                        "Nome do modelo atualizado.",
                      )
                    }
                  />
                </label>
                <label className="text-xs">
                  Trilha
                  <Select
                    aria-label="Trilha do modelo"
                    disabled={!rh}
                    value={template.track}
                    onChange={(e) =>
                      saveTemplate(
                        {
                          ...template,
                          track: e.target.value as Template["track"],
                          status: "Rascunho",
                        },
                        "Trilha do modelo alterada.",
                      )
                    }
                  >
                    <option value="institutional">
                      {offboarding ? "RH" : "Institucional"}
                    </option>
                    <option value="technical">
                      {offboarding ? "Operacional" : "Técnica"}
                    </option>
                  </Select>
                </label>
                <label className="text-xs">
                  Vínculo
                  <Select
                    aria-label="Vínculo do modelo"
                    value={template.contract}
                    onChange={(e) =>
                      saveTemplate(
                        {
                          ...template,
                          contract: e.target.value as Contract,
                          status: "Rascunho",
                        },
                        "Vínculo do modelo alterado.",
                      )
                    }
                  >
                    {["CLT", "Estágio", "PJ"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                </label>
              </div>
              {offboarding && (
                <label className="block text-xs">
                  Tipo de desligamento
                  <Select
                    aria-label="Tipo de desligamento do modelo"
                    value={template.termination ?? "Voluntário"}
                    onChange={(e) =>
                      saveTemplate(
                        {
                          ...template,
                          termination: e.target.value as Termination,
                          status: "Rascunho",
                        },
                        "Tipo de desligamento do modelo atualizado.",
                      )
                    }
                  >
                    <option>Voluntário</option>
                    <option>Involuntário</option>
                  </Select>
                </label>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold">Etapas do modelo</h3>
                <Badge>
                  {template.status} · v{template.version}
                </Badge>
              </div>
              {template.stages.map((s, i) => (
                <div
                  className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4"
                  key={s.id}
                >
                  <div className="min-w-40 flex-1">
                    <p className="text-sm font-semibold">
                      {i + 1}. {s.name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {s.owner} · dia {s.days} · {s.tasks.length} atividades
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!i}
                    aria-label={`Subir etapa ${i + 1}`}
                    onClick={() => {
                      const stages = [...template.stages];
                      [stages[i - 1], stages[i]] = [stages[i], stages[i - 1]];
                      saveTemplate(
                        {
                          ...template,
                          stages,
                          status: "Em revisão",
                          version: template.version + 1,
                        },
                        "Etapas reordenadas.",
                      );
                    }}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setEditing({
                        stage: s,
                        template: template.id,
                        track: template.track,
                      })
                    }
                  >
                    Editar etapa
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Excluir etapa ${i + 1}`}
                    onClick={() =>
                      saveTemplate(
                        {
                          ...template,
                          stages: template.stages.filter((x) => x.id !== s.id),
                          status: "Em revisão",
                          version: template.version + 1,
                        },
                        "Etapa removida do modelo.",
                      )
                    }
                  >
                    <X size={14} />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                onClick={() =>
                  saveTemplate(
                    {
                      ...template,
                      stages: [
                        ...template.stages,
                        {
                          ...newStage(offboarding),
                          ...(offboarding && template.track === "institutional"
                            ? { owner: "RH" as const }
                            : {}),
                        },
                      ],
                      status: "Em revisão",
                      version: template.version + 1,
                    },
                    "Etapa adicionada ao modelo.",
                  )
                }
              >
                <Plus />
                Adicionar etapa ao modelo
              </Button>
              {notice && (
                <p role="status" className="my-3 text-sm text-orange-800">
                  {notice}
                </p>
              )}
              <footer className="flex flex-wrap gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    const t = {
                      ...structuredClone(template),
                      id: crypto.randomUUID(),
                      name: `${template.name} · cópia`,
                      previousNames: [],
                      leader: scope.user,
                      status: "Rascunho" as const,
                      version: 1,
                    };
                    saveTemplate(t, "Modelo duplicado como rascunho.");
                    setTemplateId(t.id);
                  }}
                >
                  Duplicar modelo
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    saveTemplate(
                      { ...template, status: "Em revisão" },
                      "Modelo enviado à revisão do RH.",
                    )
                  }
                >
                  Enviar para revisão
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const aliases = [
                      template.name,
                      ...(template.previousNames ?? []),
                    ];
                    const used = state.processes.some(
                      (p) =>
                        p.sourceTemplateIds?.includes(template.id) ||
                        (!p.sourceTemplateIds &&
                          p.sources.some(
                            (src) =>
                              aliases.some((n) => src.startsWith(n + " · v")) ||
                              !state.templates.some((t) =>
                                [t.name, ...(t.previousNames ?? [])].some((n) =>
                                  src.startsWith(n + " · v"),
                                ),
                              ),
                          )),
                    );
                    if (used) {
                      setNotice(
                        "Este template está associado a processos. A exclusão não é permitida.",
                      );
                      return;
                    }
                    setConfirmation({
                      title: "Excluir este template não utilizado?",
                      run: () => {
                        update(
                          (s) => ({
                            ...s,
                            templates: s.templates.filter(
                              (t) => t.id !== template.id,
                            ),
                          }),
                          "Template excluído.",
                        );
                        setTemplateId(null);
                      },
                    });
                  }}
                >
                  Excluir template
                </Button>
                {rh && (
                  <Button
                    onClick={() => {
                      if (!template.name.trim() || !template.stages.length) {
                        setNotice(
                          "Informe nome e ao menos uma etapa para aprovar o modelo.",
                        );
                        return;
                      }
                      saveTemplate(
                        { ...template, status: "Aprovado" },
                        `RH aprovou o modelo ${template.name}.`,
                      );
                    }}
                  >
                    Aprovar modelo
                  </Button>
                )}
              </footer>
            </div>
          )}
        </Modal>
      )}
      {creating && (
        <Modal
          title={offboarding ? "Novo offboarding" : "Novo onboarding"}
          close={() => setCreating(false)}
        >
          <NewProcess
            people={directory}
            ready={directoryReady}
            state={state}
            scope={scope}
            save={(p) => {
              if (!rh) return;
              update(
                (s) => ({ ...s, processes: [p, ...s.processes] }),
                `Jornada de ${p.name} criada com modelos aprovados.`,
                p.id,
              );
              setCreating(false);
              setTab(listTab);
              setSelected(p.id);
            }}
          />
        </Modal>
      )}
      {confirmation && (
        <Modal title={confirmation.title} close={() => setConfirmation(null)}>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmation(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                confirmation.run();
                setConfirmation(null);
              }}
            >
              Confirmar
            </Button>
          </div>
        </Modal>
      )}
      {phaseAction && rh && (
        <Modal title={phaseAction.action} close={() => setPhaseAction(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const { id, action } = phaseAction;
              if (action === "Excluir fase") {
                if (id === "done") return;
                const cards = state.processes.filter((p) => p.column === id);
                if (
                  cards.length &&
                  !state.columns.some((c) => c.id === transfer && c.id !== id)
                ) {
                  setPhaseError("Selecione a fase de destino.");
                  return;
                }
                if (transfer === "done" && cards.some((p) => pending(p) > 0)) {
                  setPhaseError(
                    "Há atividades obrigatórias pendentes. Selecione outra fase.",
                  );
                  return;
                }
                update(
                  (s) => ({
                    ...s,
                    columns: s.columns.filter((c) => c.id !== id),
                    processes: s.processes.map((p) =>
                      p.column === id ? { ...p, column: transfer } : p,
                    ),
                  }),
                  "Fase excluída; registros preservados.",
                );
              } else if (action === "Alterar cor")
                update(
                  (s) => ({
                    ...s,
                    columns: s.columns.map((c) =>
                      c.id === id ? { ...c, color: phaseColor } : c,
                    ),
                  }),
                  "Cor da fase alterada.",
                );
              else {
                if (!phaseName.trim()) return;
                update(
                  (s) => ({
                    ...s,
                    columns:
                      action === "Criar nova fase"
                        ? s.columns.flatMap((c) =>
                            c.id === id
                              ? [
                                  c,
                                  {
                                    id: crypto.randomUUID(),
                                    name: phaseName.trim(),
                                    color: phaseColor,
                                  },
                                ]
                              : [c],
                          )
                        : s.columns.map((c) =>
                            c.id === id ? { ...c, name: phaseName.trim() } : c,
                          ),
                  }),
                  "Fase salva.",
                );
              }
              setPhaseAction(null);
            }}
          >
            {phaseAction.action === "Excluir fase" ? (
              <>
                <p>
                  Excluir esta fase? Os registros dos processos serão
                  preservados.
                </p>
                {state.processes.some((p) => p.column === phaseAction.id) && (
                  <label className="block text-sm">
                    Transferir cards para
                    <Select
                      value={transfer}
                      onChange={(e) => setTransfer(e.target.value)}
                      required
                    >
                      <option value="">Selecionar fase</option>
                      {state.columns
                        .filter((c) => c.id !== phaseAction.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </Select>
                  </label>
                )}
              </>
            ) : phaseAction.action === "Alterar cor" ? (
              <label>
                Cor da fase
                <input
                  aria-label="Cor da fase"
                  type="color"
                  value={phaseColor}
                  onChange={(e) => setPhaseColor(e.target.value)}
                />
              </label>
            ) : (
              <label>
                Nome da fase
                <Input
                  aria-label="Nome da fase"
                  required
                  value={phaseName}
                  onChange={(e) => setPhaseName(e.target.value)}
                />
              </label>
            )}
            {phaseError && <p role="alert">{phaseError}</p>}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPhaseAction(null)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                {phaseAction.action === "Excluir fase"
                  ? "Excluir fase"
                  : "Salvar"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-orange-100 bg-gradient-to-br from-orange-50 to-amber-100 text-xs font-semibold text-orange-800">
      {name
        .split(" ")
        .map((s) => s[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      {text}
    </p>
  );
}
function NewProcess({
  state,
  scope,
  save,
  people,
  ready,
}: {
  state: State;
  scope: Scope;
  save: (p: Process) => void;
  people: JourneyPerson[];
  ready: boolean;
}) {
  const offboarding = scope.journey === "offboarding";
  const [personId, setPerson] = useState("");
  const person = people.find((p) => p.id === personId);
  const [termination, setTermination] = useState<Termination>("Voluntário");
  const [institutionalId, setInstitutional] = useState("");
  const [technicalId, setTechnical] = useState("");
  const [start, setStart] = useState(new Date().toISOString().slice(0, 10));
  const [duration, setDuration] = useState(offboarding ? "30" : "90");
  const [error, setError] = useState("");
  const applicable = state.templates.filter(
    (t) =>
      person &&
      t.status === "Aprovado" &&
      t.contract === person.contract &&
      (!offboarding || t.termination === termination),
  );
  const candidates = (track: Template["track"]) =>
    applicable.filter((t) => t.track === track);
  const institution =
    candidates("institutional").find((t) => t.id === institutionalId) ??
    candidates("institutional")[0];
  const technical =
    candidates("technical").find((t) => t.id === technicalId) ??
    candidates("technical")[0];
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!person || !institution || !technical) {
          setError(
            "Selecione o profissional e dois templates aprovados aplicáveis.",
          );
          return;
        }
        if (
          state.processes.some(
            (p) =>
              p.personId === person.id && !p.archived && p.column !== "done",
          )
        ) {
          setError(
            "Este profissional já possui um processo em andamento neste fluxo.",
          );
          return;
        }
        try {
          if (
            !start ||
            !duration.trim() ||
            Number(duration) < 1 ||
            Number(duration) > 730
          )
            throw Error("Confira o início e a duração.");
          const tracks = compose(
            [institution, technical].map((t) => ({
              ...t,
              sector: "Todos",
              job: "Todos",
            })),
            person.contract,
            person.sector,
            person.job,
            offboarding ? termination : undefined,
          );
          save({
            ...tracks,
            id: crypto.randomUUID(),
            personId: person.id,
            sourceTemplateIds: [institution.id, technical.id],
            name: person.name,
            user: person.id,
            leader: person.leader || scope.user,
            leaderName: person.leaderName || "Supervisor a definir",
            sector: person.sector,
            job: person.job,
            contract: person.contract,
            termination: offboarding ? termination : undefined,
            start,
            duration: Number(duration),
            column: state.columns[0].id,
            archived: false,
          });
        } catch (err) {
          setError((err as Error).message);
        }
      }}
    >
      <label className="block text-sm">
        Profissional
        <Select
          aria-label="Profissional da base de Colaboradores"
          value={personId}
          disabled={!ready}
          onChange={(e) => {
            setPerson(e.target.value);
            setInstitutional("");
            setTechnical("");
            const selected = people.find((p) => p.id === e.target.value);
            if (selected)
              setDuration(
                String(offboarding ? 30 : defaultDuration(selected.contract)),
              );
          }}
        >
          <option value="">
            {ready ? "Selecionar" : "Carregando Colaboradores…"}
          </option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.contract} · {p.sector}
            </option>
          ))}
        </Select>
      </label>
      {person && (
        <p className="text-sm">
          {person.contract} · {person.sector}
          {person.job ? " · " + person.job : ""}
        </p>
      )}
      {offboarding && (
        <label className="block text-sm">
          Tipo de desligamento
          <Select
            aria-label="Tipo de desligamento"
            value={termination}
            onChange={(e) => setTermination(e.target.value as Termination)}
          >
            <option>Voluntário</option>
            <option>Involuntário</option>
          </Select>
        </label>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {(["institutional", "technical"] as const).map((track) => (
          <label key={track} className="text-sm">
            {track === "institutional"
              ? "Template institucional"
              : "Template técnico"}
            <Select
              aria-label={
                track === "institutional"
                  ? "Template institucional"
                  : "Template técnico"
              }
              value={
                (track === "institutional" ? institution : technical)?.id ?? ""
              }
              onChange={(e) =>
                (track === "institutional" ? setInstitutional : setTechnical)(
                  e.target.value,
                )
              }
            >
              <option value="">Selecionar</option>
              {candidates(track).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · v{t.version}
                </option>
              ))}
            </Select>
          </label>
        ))}
        <label className="text-sm">
          Data de início
          <Input
            aria-label="Data de início"
            type="date"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Duração em dias
          <Input
            aria-label="Duração em dias"
            type="number"
            min={1}
            max={730}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </label>
      </div>
      {person && (!institution || !technical) && (
        <p className="text-sm text-orange-800">
          Crie ou aprove templates para este vínculo, setor e cargo antes de
          iniciar.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={!ready || !person || !institution || !technical}
      >
        Iniciar processo
      </Button>
    </form>
  );
}

function DurationInput({
  value,
  onCommit,
}: {
  value: number;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  return (
    <Input
      aria-label="Duração da jornada"
      type="number"
      min={1}
      max={730}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const n = Number(draft);
        if (draft.trim() && Number.isInteger(n) && n >= 1 && n <= 730)
          onCommit(n);
        else setDraft(String(value));
      }}
    />
  );
}
