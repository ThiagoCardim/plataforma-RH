"use client";
import {
  useEffect,
  useState,
  useId,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  Plus,
  Filter,
  ArrowUp,
  ArrowDown,
  Trash2,
  Pencil,
  ArrowLeft,
  ChevronDown,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { Modal } from "../onboarding/components";
import { Portrait } from "../performance/ceremony";
import { Upload } from "../people/components/document-file-controls";
import { FileCard } from "../documents/file-card";
import { AcademyReferences } from "../academy/links";
import { EvaluationReferences } from "../development-links/references";
import { type AcademyState } from "../academy/model";
import { useLocalDemo, loadLocalDemo } from "../local-demo/use-local-demo";
import { type DocumentsContext } from "../people/document-scope";
import { initialRegistry, current, type Registry } from "../people/registry";
import { homePeople } from "../home-office/directory";
import { type Scope, type Person, admin, uid, dateNow } from "../career/model";
import {
  type PdiState,
  type Pdi,
  type PlanContent,
  progress,
  pdiProjection,
  mayEdit,
  mayPlanPerson,
  mayAct,
  addEvidence,
  feedback,
} from "./model";
import {
  activePlan,
  startOf,
  endOf,
  monthlyPending,
  pendingMonths,
  planDraft,
  approveDraft,
  submitAction,
  checkin,
  finish,
} from "./planning";

import {
  DevelopmentSummary,
  DevelopmentClosure,
  FollowupAgenda,
  ProgressRing,
} from "./panel-visuals";
import { PdiOverview } from "./overview";
import { PlanCard } from "./plan-card";
import { DevelopmentHistory } from "./history";
import { withVisualExamples } from "./visual-examples";

type DirectoryPerson = Person & { photo?: string; active?: boolean };
const date = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split("-").reverse().join("/") : v;
function Field({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const labelId = useId();
  return (
    <label
      className={`flex min-w-0 flex-col gap-1 text-sm ${wide ? "sm:col-span-2" : ""}`}
    >
      <span id={labelId}>{title}</span>
      {isValidElement(children)
        ? cloneElement(
            children as ReactElement<{ "aria-labelledby"?: string }>,
            { "aria-labelledby": labelId },
          )
        : children}
    </label>
  );
}
export function PdiWorkspace({
  initial,
  scope,
  peopleContext,
  sharedKey,
}: {
  initial: PdiState;
  scope: Scope;
  peopleContext?: DocumentsContext;
  sharedKey?: string;
}) {
  const local = useLocalDemo(
    sharedKey ?? `pdi-v1:${scope.key}`,
    initial,
    (s) => (sharedKey && s.org === scope.org ? s : pdiProjection(s, scope)),
  );
  const [directory, setDirectory] = useState<DirectoryPerson[] | null>(null),
    [directoryError, setDirectoryError] = useState("");
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        if (peopleContext) {
          const registry =
            (await loadLocalDemo<Registry>(peopleContext.storageKey)) ??
            initialRegistry(scope.org);
          const mapped = homePeople(registry, peopleContext, {
            ...scope,
            sandboxKey: sharedKey,
            mode: admin(scope)
              ? scope.rh
                ? "rh"
                : "director"
              : scope.leader
                ? "leader"
                : "professional",
          });
          const people = mapped
            .filter(
              (p) =>
                p.contract !== "PJ" &&
                (!!sharedKey ||
                  admin(scope) ||
                  p.user === scope.user ||
                  (scope.leader && p.leader === scope.user)),
            )
            .map((p) => {
              const source = registry.people.find(
                (x) =>
                  x.id === p.id ||
                  (p.user === scope.user && x.id === peopleContext.ownPersonId),
              );
              return {
                ...p,
                role: source ? (current(source)?.position ?? "") : "",
                photo: source?.photo,
                active: source ? !!current(source) : true,
              };
            });
          if (alive) setDirectory(people);
        }
        const academy = await loadLocalDemo<AcademyState>(
          `academy-v1:${scope.key}`,
        );
        if (alive)
          setCourses(
            (academy?.org === scope.org ? academy.courses : [])
              .filter((c) => c.published && c.state !== "Arquivado")
              .map((c) => ({ id: c.id, title: c.published!.title })),
          );
      } catch {
        if (alive)
          setDirectoryError(
            "Não foi possível carregar a Base de Colaboradores. Reabra a página.",
          );
      }
    };
    void refresh();
    const handler = () => void refresh();
    window.addEventListener("youcon-local-demo-saved", handler);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", handler);
    };
  }, [peopleContext, scope, sharedKey]);
  const fullState: PdiState = {
    ...local.value,
    people: directory
      ? [
          ...directory,
          ...local.value.people
            .filter((p) => !directory.some((x) => x.id === p.id))
            .map((p) => ({ ...p, active: false })),
        ]
      : local.value.people,
  };
  const illustratedState = withVisualExamples(fullState);
  const state = pdiProjection(illustratedState, scope);
  const people = (state.people as DirectoryPerson[]).filter(
    (p) => p.contract !== "PJ" && p.active !== false,
  );
  const own = people.find((p) => p.user === scope.user),
    management = admin(scope),
    manager = management || scope.leader;
  const tabs = management
    ? ["Visão Geral", "Planos de Desenvolvimento", "Histórico"]
    : scope.leader
      ? [
          "Visão Geral da Equipe",
          "PDI da Equipe",
          ...(scope.contract !== "PJ" ? ["Meu PDI"] : []),
        ]
      : ["Meu PDI", "Histórico"];
  const [tab, setTab] = useState(tabs[0]),
    [selected, setSelected] = useState<string | null>(null),
    [panelTab, setPanelTab] = useState("Resumo"),
    [showRecords, setShowRecords] = useState(false),
    [choosingPerson, setChoosingPerson] = useState(false),
    [newPerson, setNewPerson] = useState(""),
    [editing, setEditing] = useState<{
      id?: string;
      person: string;
      content: PlanContent;
    } | null>(null),
    [filters, setFilters] = useState(false),
    [sector, setSector] = useState(""),
    [query, setQuery] = useState(""),
    [contract, setContract] = useState(""),
    [status, setStatus] = useState(""),
    [metric, setMetric] = useState("");
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [comment, setComment] = useState(""),
    [review, setReview] = useState<string | null>(null),
    [monthly, setMonthly] = useState(false),
    [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);
  const [check, setCheck] = useState({
      month: dateNow().slice(0, 7),
      evolution: "",
      positives: "",
      difficulties: "",
      guidance: "",
      adjustments: "",
      next: dateNow(),
    }),
    [final, setFinal] = useState({
      assessment: "",
      results: "",
      competencies: "",
    });
  function act(fn: (s: PdiState) => PdiState, message = "Salvo.") {
    try {
      local.setValue(fn(illustratedState));
      setError("");
      setNotice(message);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  const personal = tab === "Meu PDI";
  const currentFor = (id: string) =>
    state.plans.find((p) => p.person === id && activePlan(p));
  const recentFor = (id: string) =>
    state.plans.find(
      (p) =>
        p.person === id &&
        ((!!status && p.status === status) ||
          (metric === "pending" && p.status === "Em aprovação")),
    ) ??
    currentFor(id) ??
    state.plans
      .filter((p) => p.person === id && p.status !== "Concluído")
      .sort((a, b) =>
        b.history.at(-1)!.at.localeCompare(a.history.at(-1)!.at),
      )[0];
  const ownPlan = own ? currentFor(own.id) : undefined;
  const selectedPlan = state.plans.find((p) => p.id === selected);
  const visiblePlan = personal
    ? selectedPlan?.published &&
      state.people.find((x) => x.id === selectedPlan.person)?.user ===
        scope.user
      ? selectedPlan
      : ownPlan
    : selectedPlan;
  const team = people.filter(
    (p) =>
      management ||
      (scope.leader && p.leader === scope.user && p.user !== scope.user),
  );
  const eligible = manager ? team : own ? [own] : [];
  const isSoon = (p: Pdi) =>
    activePlan(p) &&
    endOf(p) <=
      new Date(Date.parse(dateNow() + "T12:00:00Z") + 30 * 86400000)
        .toISOString()
        .slice(0, 10);
  const overdue = (p: Pdi) =>
    !!p.published &&
    p.status !== "Concluído" &&
    p.published.actions.some((a) => !a.done && a.due < dateNow());
  const eligiblePlans = state.plans.filter((p) =>
    eligible.some((x) => x.id === p.person),
  );
  const covered = eligible.filter((p) => currentFor(p.id)).length;
  const metrics = [
    [
      "Cobertura de PDI",
      `${eligible.length ? Math.round((covered / eligible.length) * 100) : 0}%`,
      "coverage",
    ],
    ["Profissionais elegíveis", eligible.length, "all"],
    ["Com PDI ativo", covered, "active"],
    ["Sem PDI ativo", eligible.length - covered, "missing"],
    [
      "Aguardando aprovação",
      eligiblePlans.filter((p) => p.status === "Em aprovação").length,
      "pending",
    ],
    ["Próximos do vencimento", eligiblePlans.filter(isSoon).length, "soon"],
    [
      "Ações atrasadas",
      eligiblePlans
        .flatMap((p) =>
          p.published && p.status !== "Concluído" ? p.published.actions : [],
        )
        .filter((a) => !a.done && a.due < dateNow()).length,
      "late",
    ],
    [
      "Acompanhamentos pendentes",
      eligiblePlans.flatMap(pendingMonths).length,
      "monthly",
    ],
  ] as const;
  const filtered = eligible.filter((p) => {
    const plan = recentFor(p.id);
    return (
      (!sector || p.sector === sector) &&
      (!contract || p.contract === contract) &&
      p.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) &&
      (!status ||
        (status === "Sem PDI ativo"
          ? !currentFor(p.id)
          : plan?.status === status)) &&
      (!metric ||
        metric === "all" ||
        metric === "coverage" ||
        (metric === "missing"
          ? !currentFor(p.id)
          : metric === "active"
            ? !!currentFor(p.id)
            : state.plans.some(
                (x) =>
                  x.person === p.id &&
                  (metric === "pending"
                    ? x.status === "Em aprovação"
                    : metric === "soon"
                      ? isSoon(x)
                      : metric === "late"
                        ? overdue(x)
                        : monthlyPending(x)),
              )))
    );
  });
  function openPlan(p: Pdi) {
    setSelected(p.id);
    setPanelTab("Resumo");
    setShowRecords(false);
    setComment("");
    setReview(null);
    setError("");
  }
  function edit(personId: string, p?: Pdi) {
    setEditing({
      id: p?.id,
      person: personId,
      content: structuredClone(
        p?.draft ??
          p?.published ?? {
            title: "Plano de desenvolvimento",
            objective: "",
            competencies: "",
            context: "",
            expected: "",
            start: dateNow(),
            end: "",
            actions: [],
          },
      ),
    });
    if (p) {
      setEditing({
        id: p.id,
        person: personId,
        content: {
          ...structuredClone(p.draft ?? p.published!),
          start: p.draft?.start ?? startOf(p),
          end: p.draft?.end ?? endOf(p),
        },
      });
    }
    setError("");
  }
  const planLabel = (p: Pdi) =>
    p.status === "Concluído"
      ? "Concluído"
      : activePlan(p)
        ? p.status === "Aprovado"
          ? "Ativo"
          : `Ativo · ${p.status}`
        : p.published
          ? startOf(p) > dateNow()
            ? "Programado"
            : "Vencido"
          : p.status;
  function dossier(p: Pdi) {
    const person = state.people.find((x) => x.id === p.person) as
      DirectoryPerson | undefined;
    const content =
      mayEdit(state, scope, p) || management
        ? (p.draft ?? p.published)
        : p.published;
    const canEdit = mayEdit(state, scope, p) && p.status !== "Concluído";
    const live = p.published;
    const canPrepare = mayEdit(state, scope, p);
    const PersonHeading = personal ? "h2" : "h1";
    return (
      <div className="space-y-4">
        {!personal && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelected(null);
              setShowRecords(false);
            }}
          >
            <ArrowLeft size={16} />
            Voltar à listagem
          </Button>
        )}
        <header className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 bg-gradient-to-br from-[#171918] via-[#292521] to-[#483021] p-4 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <Portrait
                name={person?.name ?? ""}
                photo={person?.photo ?? ""}
                className="size-16 shrink-0 rounded-2xl ring-2 ring-white/20"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <PersonHeading className="text-xl font-semibold">
                    {person?.name}
                  </PersonHeading>
                  <span className="rounded-full bg-white/10 px-2 py-1 text-xs">
                    {planLabel(p)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-stone-200">
                  {person?.sector} · {person?.contract}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {canEdit && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => edit(p.person, p)}
                  title="Editar PDI"
                  aria-label="Editar PDI"
                >
                  <Pencil size={15} />
                  Editar
                </Button>
              )}
              {(management || canPrepare) && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowRecords(!showRecords)}
                  aria-expanded={showRecords}
                >
                  Versões e registros
                </Button>
              )}
            </div>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_240px]">
            <div>
              <p className="font-medium">{content?.objective}</p>
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarDays size={15} />
                {date(content?.start ?? startOf(p))} a{" "}
                {date(content?.end ?? endOf(p))}
              </p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <ProgressRing value={progress(p)} />
              <span className="max-w-24 text-sm">
                {live?.actions.filter((a) => a.done).length ?? 0} de{" "}
                {live?.actions.length ?? content?.actions.length ?? 0} ações
                validadas
              </span>
            </div>
          </div>
        </header>
        <nav
          className="flex flex-wrap gap-1 border-b pb-2"
          aria-label="Seções do PDI"
        >
          {["Resumo", "Plano de ação", "Acompanhamentos", "Encerramento"].map(
            (t) => (
              <Button
                key={t}
                size="sm"
                variant={panelTab === t ? "default" : "ghost"}
                onClick={() => setPanelTab(t)}
              >
                {t}
              </Button>
            ),
          )}
        </nav>
        {!personal &&
          state.plans.filter((plan) => plan.person === p.person).length > 1 && (
            <Field title="Plano e período">
              <Select
                value={p.id}
                onChange={(event) => {
                  const plan = state.plans.find(
                    (x) => x.id === event.target.value,
                  );
                  if (plan) openPlan(plan);
                }}
              >
                {state.plans
                  .filter((x) => x.person === p.person)
                  .map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {date(plan.draft?.start ?? startOf(plan))} a{" "}
                      {date(plan.draft?.end ?? endOf(plan))} · {planLabel(plan)}
                    </option>
                  ))}
              </Select>
            </Field>
          )}
        {panelTab === "Resumo" && (
          <>
            <DevelopmentSummary plan={p} content={content} />
            <EvaluationReferences scope={scope} target="pdi" targetId={p.id} />
          </>
        )}
        {p.draft &&
          p.published &&
          p.status !== "Aprovado" &&
          (canEdit || management) && (
            <p role="status" className="rounded-xl border p-3">
              Revisão proposta: {p.status.toLowerCase()}. A versão aprovada foi
              preservada.
            </p>
          )}
        {panelTab === "Resumo" && scope.rh && p.status === "Em aprovação" && (
          <section className="space-y-2 rounded-xl border border-primary/30 bg-card p-3">
            <Field title="Parecer do RH">
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </Field>
            <div className="flex gap-2">
              <Button
                onClick={() =>
                  act(
                    (s) => approveDraft(s, scope, p.id, true, comment),
                    "Plano aprovado.",
                  )
                }
              >
                Aprovar plano
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  act(
                    (s) => approveDraft(s, scope, p.id, false, comment),
                    "Ajustes solicitados.",
                  )
                }
              >
                Solicitar ajustes
              </Button>
            </div>
          </section>
        )}
        {panelTab === "Plano de ação" && (
          <>
            <section className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">Etapas de desenvolvimento</h3>
                {canEdit && (
                  <Button
                    size="sm"
                    onClick={() => {
                      edit(p.person, p);
                      setEditing((previous) =>
                        previous
                          ? {
                              ...previous,
                              content: {
                                ...previous.content,
                                actions: [
                                  ...previous.content.actions,
                                  {
                                    id: uid(),
                                    title: "",
                                    due: previous.content.end ?? endOf(p),
                                    responsible: person?.name ?? scope.name,
                                    done: false,
                                    evidence: [],
                                  },
                                ],
                              },
                            }
                          : previous,
                      );
                    }}
                  >
                    <Plus size={15} />
                    Adicionar ação
                  </Button>
                )}
              </div>
              <div className="ml-3 space-y-3 border-l-2 border-orange-100 pl-5">
                {(management || canEdit
                  ? content?.actions
                  : live?.actions
                )?.map((a, index) => {
                  const liveAction = live?.actions.find((x) => x.id === a.id);
                  return (
                    <details
                      key={a.id}
                      className={`group/action relative rounded-xl border p-3 before:absolute before:-left-[27px] before:top-5 before:size-3 before:rounded-full before:border-2 before:border-white ${liveAction?.done ? "border-emerald-200 bg-emerald-50/40 before:bg-emerald-600" : "border-border bg-card before:bg-primary"}`}
                    >
                      <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-2 [&::-webkit-details-marker]:hidden">
                        <div>
                          <span className="mr-2 text-xs font-semibold text-primary">
                            Etapa {index + 1}
                          </span>
                          <strong>{a.title}</strong>
                          <p className="text-sm">Prazo: {date(a.due)}</p>
                        </div>
                        <Badge>
                          {liveAction?.done
                            ? "Validada"
                            : liveAction?.submittedAt
                              ? "Aguardando validação"
                              : a.due < dateNow()
                                ? "Atrasada"
                                : "Em andamento"}
                        </Badge>
                        <ChevronDown
                          size={16}
                          className="transition group-open/action:rotate-180"
                        />
                      </summary>
                      <div className="mt-3 space-y-3 border-t pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm">
                            <strong>Responsável:</strong>{" "}
                            {a.responsible || "A definir"}
                          </p>
                          {canEdit && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => edit(p.person, p)}
                            >
                              <Pencil size={14} />
                              Editar ação
                            </Button>
                          )}
                        </div>
                        {a.description && (
                          <p className="text-sm whitespace-pre-wrap">
                            {a.description}
                          </p>
                        )}
                        {a.expected && (
                          <p className="text-sm">
                            Resultado esperado: {a.expected}
                          </p>
                        )}
                        {a.course && (
                          <a
                            className="text-sm text-primary underline"
                            href="/youcon-academy"
                          >
                            Treinamento:{" "}
                            {courses.find((c) => c.id === a.course)?.title ??
                              "YouCon Academy"}
                          </a>
                        )}
                        {liveAction && (
                          <details>
                            <summary className="cursor-pointer text-sm font-medium">
                              Comentários e evidências (
                              {liveAction.evidence.length})
                            </summary>
                            <div className="mt-2 space-y-2">
                              {liveAction.evidence.map((e) => (
                                <div
                                  className="rounded-lg border p-2"
                                  key={e.id}
                                >
                                  <p className="text-sm">
                                    {e.by} ·{" "}
                                    {new Date(e.at).toLocaleDateString("pt-BR")}
                                  </p>
                                  <p>{e.text}</p>
                                  {e.file && <FileCard file={e.file} />}
                                </div>
                              ))}
                              {activePlan(p) &&
                                mayAct(state, scope, p) &&
                                !liveAction.done && (
                                  <>
                                    <Upload
                                      label="Adicionar evidência"
                                      onFile={(file) =>
                                        act(
                                          (s) =>
                                            addEvidence(
                                              s,
                                              scope,
                                              p.id,
                                              a.id,
                                              "",
                                              "",
                                              file,
                                            ),
                                          "Evidência anexada.",
                                        )
                                      }
                                    />
                                    <form
                                      className="flex gap-2"
                                      onSubmit={(e) => {
                                        e.preventDefault();
                                        const form = e.currentTarget;
                                        const text = String(
                                          new FormData(form).get("comment"),
                                        );
                                        if (
                                          act(
                                            (s) =>
                                              addEvidence(
                                                s,
                                                scope,
                                                p.id,
                                                a.id,
                                                text,
                                                "",
                                              ),
                                            "Comentário registrado.",
                                          )
                                        )
                                          form.reset();
                                      }}
                                    >
                                      <Input
                                        name="comment"
                                        aria-label="Comentário da ação"
                                        required
                                      />
                                      <Button variant="outline" type="submit">
                                        Comentar
                                      </Button>
                                    </form>
                                  </>
                                )}
                            </div>
                          </details>
                        )}
                        {liveAction &&
                          !liveAction.done &&
                          activePlan(p) &&
                          mayAct(state, scope, p) && (
                            <div className="flex flex-wrap gap-2">
                              {!liveAction.submittedAt && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    act(
                                      (s) => submitAction(s, scope, p.id, a.id),
                                      "Ação enviada.",
                                    )
                                  }
                                >
                                  Encaminhar para validação
                                </Button>
                              )}
                              {canEdit && liveAction.submittedAt && (
                                <>
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      act(
                                        (s) =>
                                          submitAction(
                                            s,
                                            scope,
                                            p.id,
                                            a.id,
                                            true,
                                          ),
                                        "Ação validada.",
                                      )
                                    }
                                  >
                                    Validar ação
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      act(
                                        (s) =>
                                          submitAction(
                                            s,
                                            scope,
                                            p.id,
                                            a.id,
                                            false,
                                          ),
                                        "Complementação solicitada.",
                                      )
                                    }
                                  >
                                    Solicitar complementação
                                  </Button>
                                </>
                              )}
                            </div>
                          )}
                      </div>
                    </details>
                  );
                })}
              </div>
              <AcademyReferences scope={scope} kind="pdi" target={p.id} />
            </section>
          </>
        )}
        {panelTab === "Acompanhamentos" && (
          <>
            <FollowupAgenda
              date={p.checkins?.at(-1)?.next}
              pending={monthlyPending(p)}
            />
            <section className="rounded-xl border bg-card p-3">
              <div className="flex flex-wrap justify-between gap-2">
                <h3 className="font-semibold">Acompanhamento mensal</h3>
                {canEdit && activePlan(p) && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setCheck({ ...check, month: dateNow().slice(0, 7) });
                      setMonthly(true);
                    }}
                  >
                    Registrar acompanhamento
                  </Button>
                )}
              </div>
              <details className="mt-3" open>
                <summary className="cursor-pointer font-medium">
                  Histórico de acompanhamentos ({p.checkins?.length ?? 0})
                </summary>
                {[...(p.checkins ?? [])].reverse().map((c) => (
                  <details
                    key={c.id}
                    className="relative ml-3 mt-3 rounded-xl border border-l-4 border-l-orange-300 bg-[#FAF7F2] p-4"
                  >
                    <summary className="cursor-pointer">
                      {c.month.split("-").reverse().join("/")} · {c.by}
                    </summary>
                    {[
                      ["Evolução", c.evolution],
                      ["Pontos positivos", c.positives],
                      ["Dificuldades", c.difficulties],
                      ["Orientações", c.guidance],
                      ["Ajustes", c.adjustments],
                    ].map(
                      ([title, text]) =>
                        text && (
                          <p key={title} className="mt-2 text-sm">
                            <span
                              className={`mb-1 block text-xs font-semibold uppercase tracking-wide ${title === "Dificuldades" ? "text-orange-800" : "text-stone-500"}`}
                            >
                              {title}
                            </span>{" "}
                            {text}
                          </p>
                        ),
                    )}
                    <p className="mt-3 border-t pt-2 text-sm">
                      <strong>Próximos passos:</strong>{" "}
                      {c.adjustments || c.guidance} · próximo encontro em{" "}
                      {date(c.next)}
                    </p>
                  </details>
                ))}
              </details>
            </section>
            {!!p.feedbacks.length && (
              <details className="rounded-xl border bg-card p-3">
                <summary className="cursor-pointer font-semibold">
                  Feedbacks recebidos
                </summary>
                {[...p.feedbacks].reverse().map((f) => (
                  <p key={f.id} className="mt-2 text-sm">
                    {new Date(f.at).toLocaleDateString("pt-BR")} · {f.by}:{" "}
                    {f.text}
                  </p>
                ))}
              </details>
            )}
            {live &&
              p.status !== "Concluído" &&
              (canEdit || person?.user === scope.user || scope.rh) && (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    if (
                      act(
                        (s) =>
                          feedback(
                            s,
                            scope,
                            p.id,
                            String(new FormData(form).get("feedback")),
                          ),
                        "Feedback registrado.",
                      )
                    )
                      form.reset();
                  }}
                >
                  <Input
                    name="feedback"
                    required
                    aria-label="Feedback do PDI"
                    placeholder="Registrar feedback"
                  />
                  <Button variant="outline" type="submit">
                    Enviar
                  </Button>
                </form>
              )}
          </>
        )}
        {panelTab === "Encerramento" && (
          <>
            <DevelopmentClosure plan={p} />
            {live && canEdit && (
              <Button variant="outline" onClick={() => setClosing(true)}>
                Registrar avaliação final
              </Button>
            )}
            {canPrepare && (
              <Button onClick={() => edit(p.person)}>
                <Plus size={16} />
                Preparar próximo PDI
              </Button>
            )}
          </>
        )}
        {(management || canPrepare) && showRecords && (
          <details open className="rounded-xl border bg-card p-3">
            <summary className="cursor-pointer font-semibold">
              Versões e registros
            </summary>
            {[...p.versions].reverse().map((v) => (
              <details key={v.number} className="mt-2 border-t py-2">
                <summary>
                  Versão {v.number} ·{" "}
                  {new Date(v.at).toLocaleDateString("pt-BR")}
                </summary>
                <p>{v.content.objective}</p>
                <p>
                  {date(v.content.start ?? p.cycle.start)} a{" "}
                  {date(v.content.end ?? p.cycle.end)}
                </p>
                {v.content.actions.map((a) => (
                  <p key={a.id}>
                    {a.title} · {date(a.due)}
                  </p>
                ))}
              </details>
            ))}
            {[...p.history].reverse().map((h) => (
              <p key={h.id} className="mt-2 text-sm">
                {new Date(h.at).toLocaleDateString("pt-BR")} · {h.by}: {h.text}
              </p>
            ))}
          </details>
        )}
      </div>
    );
  }
  if (scope.contract === "PJ" && !management)
    return <p>PDI indisponível para este vínculo.</p>;
  if (!local.ready || (peopleContext && !directory && !directoryError))
    return <p role="status">Carregando planos…</p>;
  const cards = (
    <div className="pdi-plan-grid">
      {filtered.map((person) => {
        const plan = recentFor(person.id);
        const canCreate = mayPlanPerson(state, scope, person.id);
        return (
          <PlanCard
            key={person.id}
            person={person}
            plan={plan}
            label={plan ? planLabel(plan) : "Sem PDI ativo"}
            edit={
              plan && mayEdit(state, scope, plan) && plan.status !== "Concluído"
                ? () => edit(person.id, plan)
                : undefined
            }
            open={() => {
              if (plan) openPlan(plan);
            }}
            create={!plan && canCreate ? () => edit(person.id) : undefined}
          />
        );
      })}
    </div>
  );
  const history = state.plans
    .filter((p) => p.status === "Concluído")
    .filter(
      (p) =>
        !query ||
        state.people
          .find((x) => x.id === p.person)
          ?.name.toLowerCase()
          .includes(query.toLowerCase()),
    );
  return (
    <div className="pdi-workspace min-w-0 space-y-4">
      {(!selectedPlan || personal) && (
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="page-title">PDI</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Transforme objetivos de desenvolvimento em ações e evolução
              contínua.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs">Demonstração local</span>
            {eligible.some((person) =>
              mayPlanPerson(state, scope, person.id),
            ) &&
              !selectedPlan && (
                <Button
                  size="sm"
                  onClick={() => {
                    setNewPerson("");
                    setChoosingPerson(true);
                  }}
                >
                  <Plus size={16} />
                  Novo PDI
                </Button>
              )}
          </div>
        </header>
      )}
      {(!selectedPlan || personal) && (
        <nav
          className="flex flex-wrap gap-1 border-b pb-2"
          aria-label="Abas de PDI"
        >
          {tabs.map((t) => (
            <Button
              size="sm"
              variant={tab === t ? "default" : "ghost"}
              key={t}
              onClick={() => {
                setTab(t);
                setSelected(null);
                setPanelTab("Resumo");
                setMetric("");
              }}
            >
              {t}
            </Button>
          ))}
        </nav>
      )}
      {(error || local.error || directoryError) && (
        <p
          role="alert"
          className="rounded-xl border border-destructive p-3 text-destructive"
        >
          {error || local.error || directoryError}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl border p-2">
          {notice}
        </p>
      )}
      {!personal && !selectedPlan && !tab.startsWith("Visão Geral") && (
        <>
          <div className="flex flex-wrap gap-2">
            <Input
              className="max-w-sm"
              aria-label="Buscar profissional"
              placeholder="Buscar profissional"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Button
              variant="outline"
              aria-expanded={filters}
              onClick={() => setFilters(!filters)}
            >
              <Filter size={16} />
              Filtros
            </Button>
            {metric && (
              <Button variant="ghost" onClick={() => setMetric("")}>
                Limpar indicador
              </Button>
            )}
          </div>
          {filters && (
            <div className="grid gap-2 rounded-xl border bg-card p-3 sm:grid-cols-4">
              <Field title="Setor">
                <Select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                >
                  <option value="">Todos</option>
                  {[...new Set(eligible.map((p) => p.sector))].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field title="Vínculo">
                <Select
                  value={contract}
                  onChange={(e) => setContract(e.target.value)}
                >
                  <option value="">Todos</option>
                  <option>CLT</option>
                  <option>Estágio</option>
                </Select>
              </Field>
              <Field title="Situação">
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {[
                    "",
                    "Sem PDI ativo",
                    "Rascunho",
                    "Em aprovação",
                    "Ajustes solicitados",
                    "Aprovado",
                    "Concluído",
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s || "Todas"}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button
                variant="ghost"
                onClick={() => {
                  setSector("");
                  setContract("");
                  setStatus("");
                  setQuery("");
                }}
              >
                Limpar filtros
              </Button>
            </div>
          )}
        </>
      )}
      {selectedPlan && !personal ? (
        dossier(selectedPlan)
      ) : personal ? (
        visiblePlan ? (
          dossier(visiblePlan)
        ) : (
          <section className="rounded-xl border bg-card p-5">
            <h2 className="font-semibold">Seu próximo passo começa aqui</h2>
            <p>Seu plano aparecerá aqui após aprovação do RH.</p>
          </section>
        )
      ) : tab === "Histórico" ? (
        <DevelopmentHistory
          plans={history}
          people={state.people as DirectoryPerson[]}
          open={openPlan}
        />
      ) : (
        <>
          {tab.startsWith("Visão Geral") && (
            <PdiOverview
              metrics={metrics}
              onMetric={(id) => {
                setMetric(id);
                setQuery("");
                setSector("");
                setContract("");
                setStatus("");
                setTab(tabs[1]);
              }}
              onSector={(name) => {
                setSector(name);
                setMetric("");
                setQuery("");
                setContract("");
                setStatus("");
                setTab(tabs[1]);
              }}
              sectors={[
                ...new Set(eligible.map((person) => person.sector)),
              ].map((name) => {
                const members = eligible.filter(
                  (person) => person.sector === name,
                );
                const plans = eligiblePlans.filter(
                  (plan) =>
                    activePlan(plan) &&
                    members.some((person) => person.id === plan.person),
                );
                return {
                  name,
                  total: members.length,
                  active: plans.length,
                  progress: plans.length
                    ? Math.round(
                        plans.reduce(
                          (total, plan) => total + progress(plan),
                          0,
                        ) / plans.length,
                      )
                    : 0,
                };
              })}
            />
          )}
          {metric && (
            <h2 className="font-semibold">
              {metrics.find((x) => x[2] === metric)?.[0]}
            </h2>
          )}
          {!tab.startsWith("Visão Geral") && cards}
          {!tab.startsWith("Visão Geral") && !filtered.length && (
            <p>Nenhum profissional encontrado.</p>
          )}
        </>
      )}
      {personal && (
        <details className="rounded-xl border bg-card p-3">
          <summary className="cursor-pointer font-semibold">
            Histórico de planos
          </summary>
          {state.plans
            .filter(
              (plan) =>
                plan.status === "Concluído" &&
                plan.published &&
                state.people.find((person) => person.id === plan.person)
                  ?.user === scope.user,
            )
            .map((plan) => (
              <Button
                key={plan.id}
                variant="ghost"
                className="mt-2"
                onClick={() => openPlan(plan)}
              >
                {date(startOf(plan))} a {date(endOf(plan))} · {planLabel(plan)}
              </Button>
            ))}
          {selected && (
            <Button variant="outline" onClick={() => setSelected(null)}>
              Voltar ao PDI atual
            </Button>
          )}
        </details>
      )}
      {choosingPerson && (
        <Modal compact title="Novo PDI" close={() => setChoosingPerson(false)}>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (newPerson) {
                setChoosingPerson(false);
                edit(newPerson);
              }
            }}
          >
            <Field title="Profissional">
              <Select
                required
                value={newPerson}
                onChange={(event) => setNewPerson(event.target.value)}
              >
                <option value="">Selecionar profissional</option>
                {eligible
                  .filter((person) => mayPlanPerson(state, scope, person.id))
                  .map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} · {person.contract}
                    </option>
                  ))}
              </Select>
            </Field>
            <Button type="submit">Continuar</Button>
          </form>
        </Modal>
      )}
      {editing && (
        <Modal
          wide
          compact
          title={editing.id ? "Editar PDI" : "Novo PDI"}
          close={() => setEditing(null)}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const send =
                (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                  "value",
                ) === "send";
              if (
                act(
                  (s) =>
                    planDraft(
                      s,
                      scope,
                      editing.person,
                      editing.content,
                      editing.id,
                      send,
                    ),
                  send ? "Enviado ao RH." : "Rascunho salvo.",
                )
              )
                setEditing(null);
            }}
          >
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <h3 className="font-semibold">
              {state.people.find((p) => p.id === editing.person)?.name}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["Objetivo de desenvolvimento", "objective"],
                  ["Competências a desenvolver", "competencies"],
                  ["Contextualização da necessidade", "context"],
                  ["Resultados esperados", "expected"],
                ] as const
              ).map(([title, key]) => (
                <Field key={key} title={title}>
                  <Textarea
                    rows={2}
                    className="min-h-20"
                    required={key === "objective" || key === "competencies"}
                    value={editing.content[key] ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        content: { ...editing.content, [key]: e.target.value },
                      })
                    }
                  />
                </Field>
              ))}
              {(["start", "end"] as const).map((key) => (
                <Field
                  key={key}
                  title={key === "start" ? "Data de início" : "Data de término"}
                >
                  <Input
                    type="date"
                    required
                    value={editing.content[key] ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        content: { ...editing.content, [key]: e.target.value },
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Plano de ação</h3>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setEditing({
                    ...editing,
                    content: {
                      ...editing.content,
                      actions: [
                        ...editing.content.actions,
                        {
                          id: uid(),
                          title: "",
                          due: editing.content.end ?? "",
                          responsible: scope.name,
                          done: false,
                          evidence: [],
                        },
                      ],
                    },
                  })
                }
              >
                <Plus size={16} />
                Adicionar ação
              </Button>
            </div>
            {editing.content.actions.map((a, index) => {
              const update = (key: string, value: string | boolean) =>
                setEditing({
                  ...editing,
                  content: {
                    ...editing.content,
                    actions: editing.content.actions.map((x) =>
                      x.id === a.id ? { ...x, [key]: value } : x,
                    ),
                  },
                });
              return (
                <fieldset
                  key={a.id}
                  className="space-y-3 rounded-xl border p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <legend className="font-medium">Ação {index + 1}</legend>
                    <div className="flex gap-1">
                      {[-1, 1].map((direction) => (
                        <Button
                          key={direction}
                          title={
                            direction < 0
                              ? "Mover para cima"
                              : "Mover para baixo"
                          }
                          aria-label={
                            direction < 0
                              ? "Mover para cima"
                              : "Mover para baixo"
                          }
                          disabled={
                            index + direction < 0 ||
                            index + direction >= editing.content.actions.length
                          }
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            const actions = [...editing.content.actions];
                            [actions[index], actions[index + direction]] = [
                              actions[index + direction],
                              actions[index],
                            ];
                            setEditing({
                              ...editing,
                              content: { ...editing.content, actions },
                            });
                          }}
                        >
                          {direction < 0 ? (
                            <ArrowUp size={16} />
                          ) : (
                            <ArrowDown size={16} />
                          )}
                        </Button>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setReview(a.id)}
                      >
                        <Trash2 size={16} />
                        Excluir
                      </Button>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["Título", "title"],
                        ["Descrição", "description"],
                        ["Responsável", "responsible"],
                        ["Resultado esperado", "expected"],
                      ] as const
                    ).map(([label, key]) => (
                      <Field title={label} key={key}>
                        <Input
                          required={key === "title" || key === "responsible"}
                          value={a[key] ?? ""}
                          onChange={(e) => update(key, e.target.value)}
                        />
                      </Field>
                    ))}
                    <Field title="Prazo">
                      <Input
                        type="date"
                        required
                        min={editing.content.start}
                        max={editing.content.end}
                        value={a.due}
                        onChange={(e) => update("due", e.target.value)}
                      />
                    </Field>
                    <Field title="Treinamento (opcional)">
                      <Select
                        value={a.course ?? ""}
                        onChange={(e) => update("course", e.target.value)}
                      >
                        <option value="">Sem vínculo</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!a.evidenceRequired}
                      onChange={(e) =>
                        update("evidenceRequired", e.target.checked)
                      }
                    />
                    Exigir evidências
                  </label>
                </fieldset>
              );
            })}
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="submit" variant="outline" value="draft">
                Salvar rascunho
              </Button>
              <Button type="submit" value="send">
                Enviar para aprovação
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {review && editing && (
        <Modal compact title="Excluir ação" close={() => setReview(null)}>
          <p>
            Excluir esta ação do rascunho? As versões anteriores serão
            preservadas.
          </p>
          <Button
            className="mt-3"
            variant="destructive"
            onClick={() => {
              setEditing({
                ...editing,
                content: {
                  ...editing.content,
                  actions: editing.content.actions.filter(
                    (a) => a.id !== review,
                  ),
                },
              });
              setReview(null);
            }}
          >
            Excluir ação
          </Button>
        </Modal>
      )}
      {monthly && visiblePlan && (
        <Modal
          compact
          title="Acompanhamento mensal"
          close={() => setMonthly(false)}
        >
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                act(
                  (s) =>
                    checkin(s, scope, visiblePlan.id, {
                      ...check,
                      id: uid(),
                      at: "",
                      by: "",
                    }),
                  "Acompanhamento registrado.",
                )
              )
                setMonthly(false);
            }}
          >
            {error && (
              <p role="alert" className="text-destructive sm:col-span-2">
                {error}
              </p>
            )}
            <Field title="Mês de referência">
              <Input
                type="month"
                required
                value={check.month}
                max={dateNow().slice(0, 7)}
                onChange={(e) => setCheck({ ...check, month: e.target.value })}
              />
            </Field>
            <Field title="Próximo acompanhamento">
              <Input
                type="date"
                required
                value={check.next}
                onChange={(e) => setCheck({ ...check, next: e.target.value })}
              />
            </Field>
            {(
              [
                ["Evolução observada", "evolution"],
                ["Pontos positivos", "positives"],
                ["Dificuldades encontradas", "difficulties"],
                ["Feedbacks e orientações", "guidance"],
                ["Ajustes necessários", "adjustments"],
              ] as const
            ).map(([label, key]) => (
              <Field title={label} key={key}>
                <Textarea
                  required={key === "evolution" || key === "guidance"}
                  value={check[key]}
                  onChange={(e) =>
                    setCheck({ ...check, [key]: e.target.value })
                  }
                />
              </Field>
            ))}
            <Button type="submit">Salvar acompanhamento</Button>
          </form>
        </Modal>
      )}
      {closing && visiblePlan && (
        <Modal compact title="Encerrar PDI" close={() => setClosing(false)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                act(
                  (s) =>
                    finish(s, scope, visiblePlan.id, {
                      ...final,
                      at: "",
                      by: "",
                    }),
                  "Plano encerrado. Verifique a continuidade do próximo PDI.",
                )
              )
                setClosing(false);
            }}
          >
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            {(
              [
                ["Avaliação final", "assessment"],
                ["Resultados alcançados", "results"],
                ["Competências desenvolvidas", "competencies"],
              ] as const
            ).map(([label, key]) => (
              <Field key={key} title={label}>
                <Textarea
                  required
                  value={final[key]}
                  onChange={(e) =>
                    setFinal({ ...final, [key]: e.target.value })
                  }
                />
              </Field>
            ))}
            <p className="text-sm">
              Confira os resultados antes de encerrar. Você pode preparar o
              próximo plano para manter a continuidade.
            </p>
            <Button type="submit">Confirmar encerramento</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
