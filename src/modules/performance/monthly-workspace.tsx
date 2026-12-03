"use client";
import { useState } from "react";
import {
  TrendingUp,
  Users,
  FileCheck2,
  Target,
  Settings2,
  ArrowUpRight,
  Plus,
  Copy,
  Pencil,
  Trash2,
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
  monthlyScore,
  saveMonthlyModel,
  goalScore,
} from "./monthly-model";
import {
  EvolutionChart,
  SectorComparison,
  average,
  grade,
} from "./monthly-charts";
import {
  MonthlyEvaluationForm,
  MonthlyModelForm,
  LeaderGoalForm,
} from "./monthly-forms";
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
        ? "Lideranças"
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
    [responsibility, setResponsibility] = useState(false);
  const tabs = management
    ? ["Visão Geral", "Avaliações Individuais", "Lideranças", "Configurações"]
    : scope.leader && scope.contract !== "PJ"
      ? ["Visão Geral", "Avaliações Individuais", "Lideranças"]
      : ["Visão Geral", "Avaliações Individuais"];
  const people = state.people.filter(
    (p) =>
      (archived || !p.archived) &&
      (!sector || p.sector === sector) &&
      (!query ||
        p.name
          .toLocaleLowerCase("pt-BR")
          .includes(query.toLocaleLowerCase("pt-BR"))),
  );
  const published = state.evaluations.filter(
    (e) =>
      e.status === "Publicada" &&
      state.people.some((p) => p.id === e.person && !p.archived),
  );
  const current = state.evaluations.filter((e) => e.cycle.start.startsWith(m));
  const pending = current.filter(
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
      p.isLeader &&
      (management || p.user === scope.user) &&
      p.contract !== "PJ" &&
      (archived || !p.archived),
  );
  const goals = initialLeaderGoals(state);
  function navigate(t: string) {
    setTab(t);
    setPerson(undefined);
    setSector("");
    setQuery("");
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
        <h1 className="page-title">Avaliação de Desempenho</h1>
        <span className="rounded-full border bg-white px-3 py-1 text-xs">
          Demonstração local
        </span>
      </header>
      <nav
        className="grid grid-cols-2 gap-1 rounded-xl border bg-white p-1 sm:grid-cols-4"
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
        feedback}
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
                name: "Técnica",
                value:
                  grade(
                    average(
                      published.filter(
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
                            published.filter(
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
                value: published.length,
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
          <div className="grid gap-4 xl:grid-cols-2">
            <EvolutionChart rows={published} />
            {management ? (
              <SectorComparison state={state} />
            ) : (
              <section className="rounded-2xl border bg-white p-4">
                <h3 className="mb-3 text-sm font-semibold">Acesso rápido</h3>
                {[
                  {
                    title: "Meus resultados",
                    target: "Avaliações Individuais",
                    icon: FileCheck2,
                  },
                  ...(scope.leader && scope.contract !== "PJ"
                    ? [
                        {
                          title: "Minhas metas de liderança",
                          target: "Lideranças",
                          icon: Target,
                        },
                      ]
                    : []),
                ].map(({ title, target, icon: Icon }) => (
                  <button
                    key={title}
                    onClick={() => navigate(target)}
                    className="mb-2 flex w-full items-center gap-3 rounded-xl border p-4 text-left hover:bg-orange-50"
                  >
                    <Icon size={22} className="text-primary" />
                    <span className="flex-1 text-sm font-semibold">
                      {title}
                    </span>
                    <ArrowUpRight size={16} />
                  </button>
                ))}
              </section>
            )}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border bg-white p-4">
              <h3 className="mb-3 text-sm font-semibold">
                {management || (scope.leader && scope.contract !== "PJ")
                  ? "Avaliações para acompanhar"
                  : "Meus últimos resultados"}
              </h3>
              {(management || (scope.leader && scope.contract !== "PJ")
                ? current.filter((e) => e.status !== "Publicada")
                : published
                    .slice()
                    .sort((a, b) => b.cycle.start.localeCompare(a.cycle.start))
              )
                .slice(0, 5)
                .map((e) => (
                  <button
                    key={e.id}
                    onClick={() => {
                      setPerson(e.person);
                      setEvaluation(e.id);
                    }}
                    className="flex w-full items-center justify-between gap-2 border-b py-3 text-left last:border-0 hover:text-primary"
                  >
                    <span className="text-sm font-medium">
                      {state.people.find((p) => p.id === e.person)?.name}
                      <span className="block text-xs font-normal">
                        {e.template.kind === "Operacional"
                          ? "Técnica"
                          : "Comportamental"}{" "}
                        · {e.cycle.name}
                      </span>
                    </span>
                    <span className="text-xs">
                      {e.status === "Publicada"
                        ? grade(monthlyScore(e))
                        : e.status}
                    </span>
                  </button>
                ))}
            </section>
            <section className="grid gap-2 rounded-2xl border bg-stone-50 p-4">
              {[
                { title: "Avaliações Individuais", icon: Users },
                ...(management || (scope.leader && scope.contract !== "PJ")
                  ? [{ title: "Lideranças", icon: Target }]
                  : []),
                ...(management
                  ? [{ title: "Configurações", icon: Settings2 }]
                  : []),
              ].map(({ title, icon: Icon }) => (
                <button
                  key={title}
                  onClick={() => navigate(title)}
                  className="flex items-center gap-3 rounded-xl border bg-white p-4 text-left transition-colors hover:border-orange-300"
                >
                  <Icon className="text-primary" />
                  <strong className="flex-1 text-sm">{title}</strong>
                  <ArrowUpRight size={17} />
                </button>
              ))}
            </section>
          </div>
        </>
      )}
      {tab === "Avaliações Individuais" && (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-2">
            {(management || (scope.leader && scope.contract !== "PJ")) && (
              <Input
                type="search"
                aria-label="Buscar profissional"
                className="w-60"
                placeholder="Buscar profissional"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            <Input
              aria-label="Mês de avaliação"
              type="month"
              className="w-40"
              value={m}
              onChange={(e) => setMonth(e.target.value)}
            />
            {management && (
              <>
                <Select
                  aria-label="Setor"
                  className="w-48"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                >
                  <option value="">Todos os setores</option>
                  {state.areas
                    .filter((a) =>
                      state.people.some(
                        (p) => p.sector === a.id && !p.archived,
                      ),
                    )
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </Select>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={archived}
                    onChange={(e) => setArchived(e.target.checked)}
                  />
                  Incluir cadastros anteriores
                </label>
              </>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {people.map((p) => {
              const rows = current.filter((e) => e.person === p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => setPerson(p.id)}
                  className="group rounded-2xl border bg-white p-4 text-left shadow-sm transition-colors hover:border-orange-300"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-orange-50 font-semibold text-primary">
                      {p.name
                        .split(" ")
                        .slice(0, 2)
                        .map((s) => s[0])
                        .join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold">
                        {p.name}
                      </h3>
                      <p className="text-xs">
                        {state.areas.find((a) => a.id === p.sector)?.name ??
                          p.sector}{" "}
                        · {p.contract}
                      </p>
                    </div>
                    <ArrowUpRight size={17} />
                  </div>
                  <div className="mt-4 grid gap-2">
                    {rows.map((e) => (
                      <div
                        key={e.id}
                        className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 text-xs"
                      >
                        <span>
                          {e.template.kind === "Comportamental"
                            ? "Comportamental"
                            : "Técnica"}
                        </span>
                        <strong>
                          {e.status === "Publicada"
                            ? grade(monthlyScore(e)) + " / 10"
                            : e.status}
                        </strong>
                      </div>
                    ))}
                    {!rows.length && (
                      <p className="text-xs">
                        Nenhum resultado disponível neste mês.
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
      {tab === "Lideranças" &&
        (management || (scope.leader && scope.contract !== "PJ")) && (
          <>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {leaders.map((p) => {
                const r = (state.goalResults ?? []).filter(
                  (r) => r.person === p.id && r.start.startsWith(month()),
                );
                return (
                  <button
                    key={p.id}
                    onClick={() => setLeader(p.id)}
                    className="rounded-2xl border bg-white p-5 text-left shadow-sm hover:border-orange-300"
                  >
                    <Target className="mb-3 text-primary" />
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
      {tab === "Configurações" && management && (
        <div className="space-y-4">
          <section className="rounded-2xl border bg-white p-4">
            <h2 className="mb-4 text-base font-semibold">
              Modelos e critérios mensais
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {state.monthly?.models.map((t) => (
                <article key={t.id} className="rounded-xl border p-4">
                  <h3 className="font-semibold">{t.name}</h3>
                  <p className="my-2 text-xs">
                    {t.criteria.length} critérios · versão {t.version} · notas
                    de 0 a 10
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
                  return { ...s, monthly: { ...s.monthly!, deadline: day } };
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
          <section className="rounded-2xl border bg-white p-4">
            <header className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Metas das lideranças</h2>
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
                      {g.kind} · {g.frequency} · Previsto {g.quantity} · Peso{" "}
                      {g.weight}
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
                    disabled={!state.people.some((p) => p.id === r.person)}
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
        </div>
      )}
      {p && (
        <Modal title={`Ficha de ${p.name}`} close={() => setPerson(undefined)}>
          <div className="space-y-4">
            <EvolutionChart
              rows={state.evaluations.filter(
                (e) => e.person === p.id && e.status === "Publicada",
              )}
            />
            <h3 className="font-semibold">Histórico de avaliações</h3>
            {state.evaluations
              .filter((e) => e.person === p.id)
              .slice()
              .sort((a, b) => b.cycle.start.localeCompare(a.cycle.start))
              .map((e) => (
                <button
                  key={e.id}
                  onClick={() => {
                    setPerson(undefined);
                    setEvaluation(e.id);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border bg-white p-3 text-left hover:border-orange-300"
                >
                  <span className="text-sm">
                    {e.cycle.name} ·{" "}
                    {e.template.kind === "Comportamental"
                      ? "Comportamental"
                      : "Técnica"}
                    <span className="block text-xs">
                      {e.status} · {e.template.name} v{e.template.version}
                    </span>
                  </span>
                  <strong>{grade(monthlyScore(e))}</strong>
                </button>
              ))}
          </div>
        </Modal>
      )}
      {e && (
        <Modal
          title="Avaliação individual"
          close={() => setEvaluation(undefined)}
        >
          {feedback}
          <MonthlyEvaluationForm
            key={e.id}
            evaluation={e}
            state={state}
            scope={scope}
            act={act}
          />
          {!e.monthly && bridgeTargets && management && (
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
        <Modal title="Painel da liderança" close={() => setLeader(undefined)}>
          {feedback}
          <LeadershipPanel
            state={state}
            scope={scope}
            person={leader}
            act={act}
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
