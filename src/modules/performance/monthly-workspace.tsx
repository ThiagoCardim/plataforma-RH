"use client";
import { filterWall } from "./wall-filters";
import { TeamTemplates } from "./team-templates";
import { useState } from "react";
import {
  CalendarDays,
  TrendingUp,
  Users,
  FileCheck2,
  Target,
  Settings2,
  Plus,
  Copy,
  Pencil,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/fields";
import { Modal } from "../onboarding/components";
import { admin, uid, assert, dateNow, type Scope } from "../career/model";
import type { PerformanceState } from "./model";
import { saveResponsibility, stopResponsibility } from "./model";
import {
  initialLeaderGoals,
  saveLeaderGoal,
  deleteLeaderGoal,
  type LeaderGoal,
} from "./leader-goals-model";
import { useMonthly, type MonthlyContext } from "./monthly-store";
import {
  type MonthlyTemplate,
  type MonthlyEvaluation,
  month,
  monthlyMayEdit,
  saveMonthlyModel,
  goalScore,
  linkParticipant,
  createMonthlyEvaluation,
} from "./monthly-model";
import { EvolutionChart, average, grade } from "./monthly-charts";
import {
  MonthlyEvaluationForm,
  MonthlyModelForm,
  LeaderGoalForm,
} from "./monthly-forms";
import {
  ProfessionalWallCard,
  ProfessionalDossier,
  WallPhoto,
  SectorRanking,
  LinkWallMember,
} from "./wall-components";
import { LeadershipPanel } from "./monthly-leaders";
import { IntegrationEditor, type BridgeTargets } from "./integration-editor";
import { EntityForm } from "../career/components";
export function MonthlyWorkspace({
  scope,
  initial,
  context,
  bridgeTargets,
  initialTab,
}: {
  scope: Scope;
  initial: PerformanceState;
  context: MonthlyContext;
  bridgeTargets?: BridgeTargets;
  initialTab?: string;
}) {
  const local = useMonthly(initial, scope, context),
    { state, act } = local,
    management = admin(scope);
  const [tab, setTab] = useState(
      initialTab === "Lideranças" &&
        (admin(scope) || (scope.leader && scope.contract !== "PJ"))
        ? admin(scope)
          ? "Lideranças"
          : "Minha Avaliação"
        : "Visão Geral",
    ),
    [query, setQuery] = useState(""),
    [sector, setSector] = useState(""),
    [m, setMonth] = useState(month()),
    [archived, setArchived] = useState(false),
    [person, setPerson] = useState<string>(),
    [evaluation, setEvaluation] = useState<string>(),
    [model, setModel] = useState<MonthlyTemplate>(),
    [goal, setGoal] = useState<LeaderGoal>(),
    [deleteGoal, setDeleteGoal] = useState<LeaderGoal>(),
    [leader, setLeader] = useState<string>(),
    [deadline, setDeadline] = useState<string>(),
    [bridge, setBridge] = useState<string>(),
    [responsibility, setResponsibility] = useState(false),
    [configuration, setConfiguration] = useState<"individual" | "leaders">(),
    [filtersOpen, setFiltersOpen] = useState(false),
    [analysisMonth, setAnalysisMonth] = useState(month(-1)),
    [linking, setLinking] = useState<"individual" | "leaders">(),
    [contract, setContract] = useState(""),
    [status, setStatus] = useState(""),
    [kind, setKind] = useState(""),
    [minimum, setMinimum] = useState(""),
    [maximum, setMaximum] = useState(""),
    [sort, setSort] = useState("alpha");
  const tabs = management
    ? ["Visão Geral", "Avaliações Individuais", "Lideranças"]
    : scope.leader && scope.contract !== "PJ"
      ? ["Visão Geral", "Avaliação da Equipe", "Minha Avaliação"]
      : ["Visão Geral", "Minha Avaliação"];
  const teamView =
    tab === "Avaliações Individuais" || tab === "Avaliação da Equipe";
  const own = state.people.find((p) => p.user === scope.user);
  const people = filterWall(
    state.people.filter(
      (p) =>
        (state.participants?.includes(p.id) || (archived && p.archived)) &&
        (archived || !p.archived) &&
        (management || p.user !== scope.user),
    ),
    state,
    m,
    { query, sector, contract, status, kind, minimum, maximum, sort },
  );
  const published = state.evaluations.filter(
    (e) =>
      e.status === "Publicada" &&
      state.people.some((p) => p.id === e.person && !p.archived),
  );
  const current = state.evaluations.filter((e) => e.cycle.start.startsWith(m));
  const periodPublished = published.filter((e) =>
    e.cycle.start.startsWith(analysisMonth),
  );
  const pending = state.evaluations
    .filter((e) => e.cycle.start.startsWith(analysisMonth))
    .filter(
      (e) =>
        e.status !== "Publicada" &&
        monthlyMayEdit(
          state,
          scope,
          state.people.find((p) => p.id === e.person)!,
        ),
    );
  const e = state.evaluations.find((e) => e.id === evaluation) as
    MonthlyEvaluation | undefined;
  const p = state.people.find((p) => p.id === person),
    linked = state.evaluations.find((e) => e.id === bridge);
  const leaders = state.people.filter(
    (p) =>
      (state.leadershipParticipants?.includes(p.id) ||
        (archived && p.archived)) &&
      p.isLeader &&
      (management || p.user === scope.user) &&
      p.contract !== "PJ" &&
      (archived || !p.archived),
  );
  const goals = initialLeaderGoals(state);
  function navigate(t: string) {
    setTab(
      !management && t === "Avaliações Individuais"
        ? scope.leader && scope.contract !== "PJ"
          ? "Avaliação da Equipe"
          : "Minha Avaliação"
        : !management && t === "Lideranças"
          ? "Minha Avaliação"
          : t,
    );
    setPerson(undefined);
    setSector("");
    setQuery("");
    setFiltersOpen(false);
    setConfiguration(undefined);
  }
  if (!local.ready)
    return (
      <p role={local.error ? "alert" : "status"}>
        {local.error || "Carregando avaliações…"}
      </p>
    );
  const feedback = local.error ? (
    <p
      role="alert"
      className="rounded-xl bg-rose-50 p-3 text-sm text-destructive"
    >
      {local.error}
    </p>
  ) : null;
  return (
    <div
      data-monthly-performance
      aria-busy={local.busy}
      className="min-w-0 space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">
          {scope.contract === "PJ" && !management
            ? "Qualidade das Entregas"
            : "Avaliação de Desempenho"}
        </h1>
        <span className="rounded-full border bg-white px-3 py-1 text-xs">
          Demonstração local
        </span>
      </header>
      <nav
        className={`grid ${tabs.length === 3 ? "grid-cols-3" : "grid-cols-2"} gap-1 rounded-xl border bg-white p-1`}
        aria-label="Abas de desempenho"
      >
        {tabs.map((t) => (
          <Button
            size="sm"
            key={t}
            variant={tab === t ? "default" : "ghost"}
            aria-pressed={tab === t}
            className="min-w-0 whitespace-normal"
            onClick={() => navigate(t)}
          >
            {t}
          </Button>
        ))}
      </nav>
      {local.notice && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[100] rounded-xl bg-stone-900 px-4 py-3 text-sm text-white shadow-lg"
        >
          {local.notice}
        </div>
      )}
      {!e &&
        !model &&
        !goal &&
        !deleteGoal &&
        !leader &&
        !linked &&
        !responsibility &&
        !configuration &&
        !linking &&
        feedback}
      {tab !== "Minha Avaliação" && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              aria-expanded={filtersOpen}
              aria-controls="performance-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal />
              Filtros
            </Button>
            <label className="relative flex min-w-0 items-center rounded-xl border bg-white shadow-sm">
              <CalendarDays
                size={18}
                className="pointer-events-none absolute left-3 text-primary"
              />
              <select
                aria-label="Mês de análise"
                className="h-10 w-[235px] max-w-full rounded-xl bg-transparent pl-10 pr-8 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={tab === "Visão Geral" ? analysisMonth : m}
                onChange={(event) => {
                  if (tab === "Visão Geral")
                    setAnalysisMonth(event.target.value);
                  else setMonth(event.target.value);
                }}
              >
                {Array.from(
                  new Set([
                    tab === "Visão Geral" ? analysisMonth : m,
                    ...Array.from({ length: 49 }, (_, i) => month(i - 36)),
                  ]),
                )
                  .sort()
                  .reverse()
                  .map((value) => (
                    <option key={value} value={value}>
                      {new Intl.DateTimeFormat("pt-BR", {
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      })
                        .format(new Date(value + "-01T12:00:00Z"))
                        .replace(/^./, (letter) => letter.toUpperCase())}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          {management && tab !== "Visão Geral" && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                aria-label={
                  tab === "Lideranças"
                    ? "Configurar lideranças"
                    : "Configurar avaliações"
                }
                onClick={() =>
                  setConfiguration(
                    tab === "Lideranças" ? "leaders" : "individual",
                  )
                }
              >
                <Settings2 />
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  setLinking(tab === "Lideranças" ? "leaders" : "individual")
                }
              >
                <Plus />
                {tab === "Lideranças"
                  ? "Adicionar liderança"
                  : "Adicionar profissional"}
              </Button>
            </div>
          )}
          {teamView &&
            (management || (scope.leader && scope.contract !== "PJ")) && (
              <TeamTemplates state={state} scope={scope} act={act} />
            )}
        </div>
      )}
      {filtersOpen && tab !== "Minha Avaliação" && (
        <div
          id="performance-filters"
          className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3"
        >
          {tab !== "Visão Geral" && (management || scope.leader) && (
            <Input
              type="search"
              aria-label="Buscar profissional"
              className="w-56"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar profissional"
            />
          )}
          {tab !== "Visão Geral" && (management || scope.leader) && (
            <>
              <Select
                aria-label="Setor"
                className="h-11 w-full min-w-48 pr-8 sm:w-56"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
              >
                <option value="">Todos os setores</option>
                {state.areas
                  .filter((a) =>
                    state.people.some((p) => p.sector === a.id && !p.archived),
                  )
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </Select>
              {management && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={archived}
                    onChange={(e) => setArchived(e.target.checked)}
                  />
                  Incluir cadastros anteriores
                </label>
              )}
            </>
          )}
          {teamView && (
            <>
              <Select
                className="w-full sm:w-40"
                aria-label="Vínculo"
                value={contract}
                onChange={(e) => setContract(e.target.value)}
              >
                <option value="">Todos os vínculos</option>
                {["CLT", "Estágio", "PJ"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
              <Select
                className="w-full sm:w-48"
                aria-label="Situação da avaliação"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">Todas as situações</option>
                {["Publicada", "Rascunho", "Pendente", "Sem avaliação"].map(
                  (v) => (
                    <option key={v}>{v}</option>
                  ),
                )}
              </Select>
              <Select
                className="w-full sm:w-52"
                aria-label="Tipo de avaliação"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                <option value="">Todos os tipos</option>
                <option value="Operacional">Técnica</option>
                <option>Comportamental</option>
              </Select>
              <Input
                className="w-28"
                type="number"
                min="0"
                max="10"
                step="0.1"
                aria-label="Nota mínima"
                placeholder="Nota mín."
                value={minimum}
                onChange={(e) => setMinimum(e.target.value)}
              />
              <Input
                className="w-28"
                type="number"
                min="0"
                max="10"
                step="0.1"
                aria-label="Nota máxima"
                placeholder="Nota máx."
                value={maximum}
                onChange={(e) => setMaximum(e.target.value)}
              />
              <Select
                className="w-full sm:w-64"
                aria-label="Ordenação"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="alpha">Ordem alfabética</option>
                <option value="technical-desc">Técnica · maior nota</option>
                <option value="technical-asc">Técnica · menor nota</option>
                <option value="behavior-desc">
                  Comportamental · maior nota
                </option>
                <option value="behavior-asc">
                  Comportamental · menor nota
                </option>
              </Select>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setQuery("");
                  setSector("");
                  setContract("");
                  setStatus("");
                  setKind("");
                  setMinimum("");
                  setMaximum("");
                  setSort("alpha");
                }}
              >
                Limpar filtros
              </Button>
            </>
          )}
        </div>
      )}
      {tab === "Visão Geral" && (
        <>
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-stone-950 via-stone-900 to-orange-950 px-5 py-6 text-white sm:px-7">
            <svg
              viewBox="0 0 480 200"
              className="absolute right-0 top-0 h-full max-w-[55%] opacity-40"
              aria-hidden="true"
            >
              <path
                d="M0 190H80V150H170V108H260V60H350V20H480"
                fill="none"
                stroke="#f97316"
                strokeWidth="3"
              />
              <path
                d="M30 190L145 130L260 95L385 25L475 5"
                fill="none"
                stroke="#fed7aa"
                strokeWidth="2"
              />
              {[80, 170, 260, 350].map((x, i) => (
                <circle key={x} cx={x} cy={150 - i * 42} r="5" fill="#fb923c" />
              ))}
            </svg>
            <div className="relative max-w-xl">
              <TrendingUp size={25} className="mb-3 text-orange-300" />
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Cada entrega constrói
                <br />
                um novo caminho.
              </h2>
              <p className="mt-3 text-sm text-stone-200">
                Resultados claros. Conversas que desenvolvem.
              </p>
            </div>
          </section>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              {
                name: "Avaliações pendentes",
                value: pending.length,
                icon: FileCheck2,
                tab: "Avaliações Individuais",
              },
              {
                name:
                  scope.contract === "PJ" && !management
                    ? "Qualidade das Entregas"
                    : "Técnica",
                value:
                  grade(
                    average(
                      periodPublished.filter(
                        (e) => e.template.kind === "Operacional",
                      ),
                    ),
                  ) + " / 10",
                icon: TrendingUp,
                tab: "Avaliações Individuais",
              },
              ...(scope.contract !== "PJ" || management
                ? [
                    {
                      name: "Comportamental",
                      value:
                        grade(
                          average(
                            periodPublished.filter(
                              (e) => e.template.kind === "Comportamental",
                            ),
                          ),
                        ) + " / 10",
                      icon: Users,
                      tab: "Avaliações Individuais",
                    },
                  ]
                : []),
              {
                name: "Resultados publicados",
                value: periodPublished.length,
                icon: FileCheck2,
                tab: "Avaliações Individuais",
              },
            ].map(({ name, value, icon: Icon, tab: target }) => (
              <button
                key={name}
                onClick={() => navigate(target)}
                className="flex items-center justify-between rounded-2xl border bg-white p-4 text-left shadow-sm transition-colors hover:border-orange-300"
              >
                <div>
                  <p className="text-xs">{name}</p>
                  <strong className="mt-2 block text-2xl">{value}</strong>
                </div>
                <Icon size={23} className="text-primary" />
              </button>
            ))}
          </div>
          <div className="grid items-stretch gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,1fr)]">
            <EvolutionChart
              serviceOnly={scope.contract === "PJ" && !management}
              rows={published.filter(
                (e) => e.cycle.start.slice(0, 7) <= analysisMonth,
              )}
              title="Evolução mensal"
            />
            <SectorRanking state={state} period={analysisMonth} />
          </div>
        </>
      )}
      {tab === "Minha Avaliação" && own && (
        <div className="space-y-6">
          <ProfessionalDossier
            key={own.id}
            person={own}
            state={state}
            initialMonth={m}
            period={m}
            onPeriodChange={setMonth}
            inlineDetails
            scope={scope}
            open={(id) => setEvaluation(id)}
          />
          {scope.leader && scope.contract !== "PJ" && own.isLeader && (
            <section className="space-y-3 border-t pt-5">
              <h2 className="text-lg font-semibold">
                Meu desempenho como liderança
              </h2>
              <LeadershipPanel
                state={state}
                scope={scope}
                person={own.id}
                act={act}
                period={m}
                onPeriodChange={setMonth}
              />
            </section>
          )}
        </div>
      )}
      {tab === "Minha Avaliação" && !own && (
        <p className="rounded-xl border bg-white p-4 text-sm">
          Nenhuma avaliação disponível para seu cadastro.
        </p>
      )}
      {teamView && (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {people.map((p) => (
              <ProfessionalWallCard
                key={p.id}
                person={p}
                rows={current.filter((e) => e.person === p.id)}
                open={() => setPerson(p.id)}
              />
            ))}
          </div>
          {!people.length && (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm">
              Nenhum profissional neste mural.
            </p>
          )}
        </>
      )}
      {tab === "Lideranças" &&
        (management || (scope.leader && scope.contract !== "PJ")) && (
          <>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {leaders
                .filter(
                  (p) =>
                    (!sector || p.sector === sector) &&
                    (!query ||
                      p.name
                        .toLocaleLowerCase("pt-BR")
                        .includes(query.toLocaleLowerCase("pt-BR"))),
                )
                .map((p) => {
                  const r = (state.goalResults ?? []).filter(
                    (r) => r.person === p.id && r.start.startsWith(m),
                  );
                  return (
                    <button
                      key={p.id}
                      onClick={() => setLeader(p.id)}
                      className="rounded-2xl border bg-white p-5 text-left shadow-sm hover:border-orange-300"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <WallPhoto person={p} />
                        <Target className="text-primary" />
                      </div>
                      <h3 className="font-semibold">{p.name}</h3>
                      <p className="text-xs">{p.sector}</p>
                      <strong className="mt-4 block text-3xl">
                        {grade(goalScore(r))}%
                      </strong>
                      <p className="text-xs">
                        Cumprimento das metas ·{" "}
                        {r.filter((r) => r.actual !== null).length}/{r.length}{" "}
                        registros
                      </p>
                    </button>
                  );
                })}
            </div>
            {!leaders.length && (
              <p className="rounded-xl border p-6 text-sm">
                Nenhuma liderança disponível.
              </p>
            )}
          </>
        )}
      {configuration && management && (
        <Modal
          title={
            configuration === "individual"
              ? "Configurar avaliações"
              : "Configurar lideranças"
          }
          close={() => setConfiguration(undefined)}
        >
          {feedback}
          <div className="space-y-4">
            {configuration === "individual" ? (
              <>
                {" "}
                <section className="rounded-2xl border bg-white p-4">
                  <h2 className="mb-4 text-base font-semibold">
                    Modelos e critérios mensais
                  </h2>
                  <div className="grid gap-3 md:grid-cols-2">
                    {state.monthly?.models.map((t) => (
                      <article key={t.id} className="rounded-xl border p-4">
                        <h3 className="font-semibold">{t.name}</h3>
                        <p className="my-2 text-xs">
                          {t.criteria.length} critérios · versão {t.version} ·
                          notas de 0 a 10
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setModel(t)}
                        >
                          <Pencil />
                          Editar modelo
                        </Button>
                      </article>
                    ))}
                  </div>
                  <form
                    className="mt-4 flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void act((s) => {
                        const day = Number(deadline ?? s.monthly!.deadline);
                        assert(
                          Number.isInteger(day) && day >= 1 && day <= 31,
                          "Informe um prazo de 1 a 31.",
                        );
                        return {
                          ...s,
                          monthly: { ...s.monthly!, deadline: day },
                        };
                      });
                    }}
                  >
                    <label className="text-sm">
                      Dia limite no mês seguinte
                      <Input
                        aria-label="Dia limite"
                        className="w-32"
                        type="number"
                        min="1"
                        max="31"
                        value={deadline ?? state.monthly?.deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                      />
                    </label>
                    <Button type="submit" size="sm" variant="outline">
                      Salvar prazo
                    </Button>
                    <p className="text-xs">Aplicado aos próximos ciclos.</p>
                  </form>
                </section>
              </>
            ) : (
              <>
                <section className="rounded-2xl border bg-white p-4">
                  <header className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold">
                      Biblioteca de metas
                    </h2>
                    <Button
                      size="sm"
                      onClick={() =>
                        setGoal({
                          id: uid(),
                          name: "",
                          description: "",
                          kind: "Geral",
                          leaders: leaders.map((p) => p.id),
                          frequency: "Mensal",
                          quantity: 1,
                          weight: 1,
                          evidence: false,
                          start: month() + "-01",
                          end: month().slice(0, 4) + "-12-31",
                        })
                      }
                    >
                      <Plus />
                      Nova meta
                    </Button>
                  </header>
                  <div className="space-y-2">
                    {goals.map((g) => (
                      <article
                        key={g.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                      >
                        <div>
                          <h3 className="text-sm font-semibold">{g.name}</h3>
                          <p className="text-xs">
                            {g.kind} · {g.frequency} · Previsto {g.quantity} ·
                            Peso {g.weight}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setGoal(g)}
                          >
                            <Pencil />
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setGoal({
                                ...structuredClone(g),
                                id: uid(),
                                name: g.name + " · cópia",
                              })
                            }
                          >
                            <Copy />
                            Duplicar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteGoal(g)}
                          >
                            <Trash2 />
                            Excluir
                          </Button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
                <details className="rounded-2xl border bg-white p-4">
                  <summary className="cursor-pointer text-sm font-semibold">
                    Acompanhamentos já cadastrados
                  </summary>
                  <div className="mt-3 space-y-2">
                    {state.responsibilities.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
                      >
                        <span className="text-sm">
                          {r.name} ·{" "}
                          {state.people.find((p) => p.id === r.person)?.name} ·{" "}
                          {r.frequency}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={
                            !state.people.some((p) => p.id === r.person)
                          }
                          onClick={() => setLeader(r.person)}
                        >
                          Abrir acompanhamento
                        </Button>
                        {!r.endedOn && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              act((s) =>
                                stopResponsibility(s, scope, r.id, dateNow()),
                              )
                            }
                          >
                            Encerrar recorrência
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setResponsibility(true)}
                    >
                      Nova responsabilidade
                    </Button>
                  </div>
                </details>
              </>
            )}
          </div>
        </Modal>
      )}
      {linking && management && (
        <Modal
          title={
            linking === "individual"
              ? "Adicionar profissional"
              : "Adicionar liderança"
          }
          close={() => setLinking(undefined)}
        >
          {feedback}
          <LinkWallMember
            state={state}
            leadership={linking === "leaders"}
            save={async (id) => {
              const ok = await act(
                (s) => linkParticipant(s, scope, id, linking === "leaders"),
                "Cadastro vinculado ao mural.",
              );
              if (ok) setLinking(undefined);
              return ok;
            }}
          />
        </Modal>
      )}
      {p && (
        <Modal title={`Ficha de ${p.name}`} close={() => setPerson(undefined)}>
          <ProfessionalDossier
            key={p.id}
            person={p}
            state={state}
            initialMonth={m}
            create={(kind, reference) => {
              void act((s) =>
                createMonthlyEvaluation(s, scope, p.id, reference, kind),
              );
            }}
            scope={scope}
            open={(id) => setEvaluation(id)}
          />
        </Modal>
      )}
      {e && (
        <Modal
          title={
            state.people.find((p) => p.id === e.person)?.contract === "PJ"
              ? "Qualidade das Entregas"
              : "Avaliação individual"
          }
          close={() => setEvaluation(undefined)}
        >
          {feedback}
          <MonthlyEvaluationForm
            key={e.id + e.template.id + e.template.version}
            evaluation={e}
            state={state}
            scope={scope}
            act={act}
          />
          {!e.monthly &&
            bridgeTargets &&
            management &&
            state.people.find((p) => p.id === e.person)?.contract !== "PJ" && (
              <Button
                className="mt-3"
                variant="outline"
                onClick={() => {
                  setEvaluation(undefined);
                  setBridge(e.id);
                }}
              >
                Consultar vínculos com PDI e reconhecimento
              </Button>
            )}
        </Modal>
      )}
      {model && management && (
        <Modal title="Configurar modelo" close={() => setModel(undefined)}>
          {feedback}
          <MonthlyModelForm
            initial={model}
            save={async (t) => {
              const ok = await act((s) => saveMonthlyModel(s, scope, t));
              if (ok) setModel(undefined);
              return ok;
            }}
          />
        </Modal>
      )}
      {goal && management && (
        <Modal title="Configurar meta" close={() => setGoal(undefined)}>
          {feedback}
          <LeaderGoalForm
            initial={goal}
            state={state}
            save={async (g) => {
              const ok = await act((s) =>
                saveLeaderGoal(s, scope, {
                  ...g,
                  leaders:
                    g.kind === "Geral"
                      ? s.people
                          .filter(
                            (p) =>
                              p.isLeader && !p.archived && p.contract !== "PJ",
                          )
                          .map((p) => p.id)
                      : g.leaders,
                }),
              );
              if (ok) setGoal(undefined);
              return ok;
            }}
          />
        </Modal>
      )}
      {deleteGoal && (
        <Modal title="Excluir meta?" close={() => setDeleteGoal(undefined)}>
          {feedback}
          <p className="mb-4 text-sm">
            Os resultados e as versões já utilizadas serão preservados.
          </p>
          <Button
            onClick={async () => {
              if (await act((s) => deleteLeaderGoal(s, scope, deleteGoal.id)))
                setDeleteGoal(undefined);
            }}
          >
            Confirmar exclusão
          </Button>
        </Modal>
      )}
      {leader && (
        <Modal
          wide
          title="Painel da liderança"
          close={() => setLeader(undefined)}
        >
          {feedback}
          <LeadershipPanel
            state={state}
            scope={scope}
            person={leader}
            act={act}
            initialMonth={month()}
          />
        </Modal>
      )}
      {responsibility && (
        <Modal
          title="Nova responsabilidade"
          close={() => setResponsibility(false)}
        >
          {feedback}
          <EntityForm
            fields={[
              {
                key: "person",
                label: "Liderança",
                type: "select",
                options: leaders.map((p) => ({ value: p.id, label: p.name })),
              },
              { key: "name", label: "Nome" },
              { key: "criterion", label: "Expectativa", type: "textarea" },
              { key: "start", label: "Início", type: "date" },
              { key: "end", label: "Fim", type: "date" },
              {
                key: "frequency",
                label: "Periodicidade",
                type: "select",
                options: [
                  "Semanal",
                  "Quinzenal",
                  "Mensal",
                  "Personalizada",
                ].map((value) => ({ value, label: value })),
              },
              { key: "interval", label: "Intervalo em dias", type: "number" },
            ]}
            initial={{
              person: leaders[0]?.id ?? "",
              name: "",
              criterion: "",
              start: month() + "-01",
              end: month().slice(0, 4) + "-12-31",
              frequency: "Semanal",
              interval: "7",
            }}
            save={(d) => {
              void act((s) =>
                saveResponsibility(s, scope, {
                  id: uid(),
                  person: d.person,
                  name: d.name,
                  criterion: d.criterion,
                  start: d.start,
                  end: d.end,
                  frequency: d.frequency as "Semanal",
                  interval: Number(d.interval),
                }),
              ).then((ok) => {
                if (ok) setResponsibility(false);
              });
              return false;
            }}
          />
        </Modal>
      )}
      {linked && bridgeTargets && (
        <Modal
          title="Vínculos de desenvolvimento"
          close={() => setBridge(undefined)}
        >
          <IntegrationEditor
            state={state}
            scope={scope}
            evaluation={linked}
            initial={bridgeTargets}
            done={() => setBridge(undefined)}
          />
        </Modal>
      )}
    </div>
  );
}
