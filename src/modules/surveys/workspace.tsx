"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Plus,
  Search,
  MoreHorizontal,
  Copy,
  Pencil,
  Eye,
  Send,
  Archive,
  SquareCheck,
  Trash2,
  ChartNoAxesCombined,
  CalendarDays,
  MessageSquareText,
  Target,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  ChevronDown,
  FileQuestion,
  Clock,
  Lightbulb,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Disclosure } from "@/components/ui/disclosure";
import { admin, dateNow, type Scope } from "../career/model";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import { initialRegistry, current, type Registry } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import {
  copyRecord,
  newRecord,
  removeRecord,
  type Questionnaire,
} from "./model";
import {
  localSurveyKey,
  statusOf,
  safeRecords,
  available,
  eligible,
  metrics,
  numberLabel,
  percent,
  dateLabel,
  save,
  transition,
  saveHistorical,
  saveInitiative,
  publishImprovement,
  guardData,
  initiativeStatuses,
  surveyStatuses,
  type SurveyData,
  type Initiative,
  type Historical,
  type Improvement,
} from "./engine";
import { useSurveys } from "./use-surveys";
import {
  Banner,
  Metric,
  Analytics,
  FilterBar,
  Pick,
  Status,
  Bar,
  Empty,
  IconAction,
} from "./ui";
import { QuestionnaireEditor, SurveyPanel } from "./editor";
import { ResponseFlow } from "./respond";
import { SurveyResults } from "./results";
import {
  HistoricalForm,
  InitiativeForm,
  PublicationForm,
  freshInitiative,
} from "./forms";
import "./surveys.css";
type Confirm = {
  title: string;
  text: string;
  label: string;
  danger?: boolean;
  run: () => Promise<boolean>;
};
const adminTabs = [
  "Visão Geral",
  "Pesquisas",
  "Modelos",
  "Resultados e Indicadores",
  "Planos de Ação",
];
const staffTabs = ["Minhas Pesquisas", "Você falou, nós fizemos"];
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2026, i, 1)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", ""),
);
export function SurveysWorkspace({
  scope,
  sharedKey,
  peopleContext,
  legacyKey,
}: {
  scope: Scope;
  sharedKey?: string;
  peopleContext?: DocumentsContext;
  legacyKey?: string;
}) {
  const manager = admin(scope),
    key = localSurveyKey(scope, sharedKey),
    store = useSurveys(
      key,
      scope,
      legacyKey ?? `internal-surveys-v1:${scope.key}`,
    ),
    s = store.data;
  const [tab, setTab] = useState(manager ? "Visão Geral" : "Minhas Pesquisas"),
    [editor, setEditor] = useState<Questionnaire>(),
    [preview, setPreview] = useState<Questionnaire>(),
    [response, setResponse] = useState<Questionnaire>(),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [type, setType] = useState(""),
    [year, setYear] = useState(new Date().getFullYear()),
    [month, setMonth] = useState<number>(),
    [selected, setSelected] = useState("listen-current"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [confirm, setConfirm] = useState<Confirm>(),
    [busy, setBusy] = useState(false),
    [publication, setPublication] = useState<{
      initiative: Initiative;
      initial?: Improvement;
    }>(),
    [initiative, setInitiative] = useState<Initiative>(),
    [historical, setHistorical] = useState<{ initial?: Historical }>(),
    [registry, setRegistry] = useState<Registry>(() =>
      initialRegistry(scope.org),
    ),
    [release, setRelease] = useState<Questionnaire>();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!manager || !peopleContext) return;
    let alive = true;
    const refresh = async () => {
      try {
        const saved = await loadLocalDemo<Registry>(peopleContext.storageKey);
        if (
          alive &&
          saved &&
          saved.people.every((p) => p.organizationId === scope.org)
        )
          setRegistry(saved);
      } catch {
        /* The central demonstration remains available in memory. */
      }
    };
    void refresh();
    const change = (e: Event) => {
      if ((e as CustomEvent).detail?.key === peopleContext.storageKey)
        void refresh();
    };
    window.addEventListener("youcon-local-demo-saved", change);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", change);
    };
  }, [manager, peopleContext, scope.org]);
  async function act(
    fn: (v: SurveyData) => SurveyData,
    message = "Alteração salva neste navegador.",
  ) {
    setError("");
    try {
      await store.mutate(fn);
      setNotice(message);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  const records = safeRecords(s, scope),
    surveys = records.filter((r) => r.kind === "Pesquisa"),
    models = records.filter((r) => r.kind === "Modelo"),
    latest = surveys
      .filter(
        (r) =>
          r.published &&
          r.type === "Clima Organizacional" &&
          (!r.opening || r.opening <= dateNow()),
      )
      .sort((a, b) =>
        (b.opening ?? b.deadline).localeCompare(a.opening ?? a.deadline),
      )[0],
    completion = percent(
      s.initiatives.filter((i) => i.status === "Concluída").length,
      s.initiatives.length,
    ),
    next = surveys
      .filter((r) => statusOf(r) === "Planejada" && r.opening)
      .sort((a, b) => a.opening!.localeCompare(b.opening!))[0],
    owners = registry.people.filter((p) => current(p)).map((p) => p.name);
  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setType("");
    setMonth(undefined);
  };
  const edit = (r: Questionnaire) => {
    setError("");
    setEditor(structuredClone(r));
  };
  const newSurvey = () => {
    setTab("Pesquisas");
    const r = newRecord(scope, "Pesquisa");
    r.opening = dateNow();
    r.reference = `${new Date().getMonth() < 6 ? "1º" : "2º"} semestre de ${new Date().getFullYear()}`;
    r.instructions =
      "Não inclua nomes ou informações que identifiquem pessoas.";
    edit(r);
  };
  const newModel = () => {
    setTab("Modelos");
    edit(newRecord(scope, "Modelo"));
  };
  const results = (r: Questionnaire) => {
    setSelected(r.id);
    setTab("Resultados e Indicadores");
  };
  function ask(
    title: string,
    text: string,
    label: string,
    run: () => Promise<boolean>,
    danger = false,
  ) {
    setError("");
    setConfirm({ title, text, label, run, danger });
  }
  function deleteRecord(r: Questionnaire) {
    ask(
      "Excluir " + r.kind.toLowerCase(),
      `Excluir “${r.title}”? As cópias e aplicações independentes serão preservadas.`,
      "Excluir",
      () =>
        act((v) => {
          guardData(v, scope, true);
          if (v.initiatives.some((i) => i.survey === r.id))
            throw Error(
              "Esta pesquisa possui iniciativas vinculadas. Arquive para preservar os registros.",
            );
          return removeRecord(v, scope, r.id) as SurveyData;
        }),
      true,
    );
  }
  const publicationCount = (r: Questionnaire) =>
    registry.people.filter((p) => {
      const e = current(p);
      return (
        e &&
        r.audience.includes(
          ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[e.type],
        )
      );
    }).length;
  function menu(r: Questionnaire) {
    const published = !!r.published;
    return (
      <Disclosure className="survey-menu">
        <summary aria-label={`Ações de ${r.title}`} title="Ações da pesquisa">
          <MoreHorizontal size={18} />
        </summary>
        <div>
          <button onClick={() => edit(r)}>
            {published ? <Eye size={14} /> : <Pencil size={14} />}{" "}
            {published ? "Consultar versão publicada" : "Editar"}
          </button>
          <button onClick={() => setPreview(r)}>
            <Eye size={14} />
            Pré-visualizar
          </button>
          <button
            onClick={() => {
              const cp = copyRecord(r);
              cp.opening = dateNow();
              cp.deadline = newRecord(scope, "Pesquisa").deadline;
              void act(
                (v) => save(v, scope, cp),
                "Cópia independente criada em rascunho.",
              );
            }}
          >
            <Copy size={14} />
            Duplicar
          </button>
          {r.kind === "Pesquisa" &&
            !published &&
            statusOf(r) !== "Arquivada" && (
              <button onClick={() => setRelease(r)}>
                <Send size={14} />
                Publicar pesquisa
              </button>
            )}
          {r.kind === "Pesquisa" && statusOf(r) === "Em aplicação" && (
            <button
              onClick={() =>
                ask(
                  "Encerrar pesquisa",
                  "Encerrar a coleta? As respostas e a versão publicada serão preservadas. Lotes incompletos permanecerão protegidos.",
                  "Encerrar",
                  () => act((v) => transition(v, scope, r.id, "Encerrada")),
                )
              }
            >
              <SquareCheck size={14} />
              Encerrar coleta
            </button>
          )}
          {r.kind === "Pesquisa" &&
            statusOf(r) !== "Arquivada" &&
            statusOf(r) !== "Em aplicação" && (
              <button
                onClick={() =>
                  ask(
                    "Arquivar pesquisa",
                    "Arquivar esta aplicação, preservando seus resultados?",
                    "Arquivar",
                    () => act((v) => transition(v, scope, r.id, "Arquivada")),
                  )
                }
              >
                <Archive size={14} />
                Arquivar
              </button>
            )}
          {r.kind === "Pesquisa" &&
            available(r, scope) &&
            !store.receipt.participated.includes(r.id) && (
              <button onClick={() => setResponse(r)}>
                <MessageSquareText size={14} />
                Minha participação
              </button>
            )}
          {!published && (
            <button onClick={() => deleteRecord(r)}>
              <Trash2 size={14} />
              Excluir
            </button>
          )}
        </div>
      </Disclosure>
    );
  }
  function surveyCard(r: Questionnaire) {
    const m = metrics(s, r),
      st = statusOf(r);
    return (
      <article key={r.id} className="survey-application">
        <div className="flex items-start justify-between gap-3">
          <h3>{r.title}</h3>
          <Status value={st} />
        </div>
        <p>
          {r.reference || r.periodicity} · {r.audience.join(" e ")}
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CalendarDays size={13} />
            {dateLabel(r.opening ?? "")} a {dateLabel(r.deadline)}
          </span>
          <span>
            {r.sections.reduce((n, x) => n + x.questions.length, 0)} perguntas
          </span>
        </div>
        <div className="mt-4 flex justify-between text-xs">
          <span>
            {r.published
              ? "Participação consolidada"
              : "Aguardando publicação manual"}
          </span>
          <strong>
            {r.published ? numberLabel(m.participation, "%") : "—"}
          </strong>
        </div>
        <Bar value={r.published ? m.participation : undefined} />
        <div className="survey-actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => (r.published ? results(r) : edit(r))}
          >
            {r.published ? (
              <ChartNoAxesCombined size={14} />
            ) : (
              <Pencil size={14} />
            )}{" "}
            {r.published ? "Ver resultados" : "Editar pesquisa"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setPreview(r)}>
            <Eye size={14} />
            Prévia
          </Button>
          {menu(r)}
        </div>
      </article>
    );
  }
  const filtered = (rows: Questionnaire[]) =>
    rows.filter(
      (r) =>
        (!search ||
          (r.title + " " + r.description)
            .toLocaleLowerCase("pt-BR")
            .includes(search.toLocaleLowerCase("pt-BR"))) &&
        (!status || statusOf(r) === status) &&
        (!type || r.type === type) &&
        (month === undefined ||
          r.kind === "Modelo" ||
          ((r.opening ?? r.deadline) <=
            `${year}-${String(month + 1).padStart(2, "0")}-31` &&
            r.deadline >= `${year}-${String(month + 1).padStart(2, "0")}-01`)),
    );
  if (editor)
    return (
      <div className="survey-workspace">
        <QuestionnaireEditor
          initial={editor}
          error={error}
          cancel={() => {
            setEditor(undefined);
            setError("");
          }}
          save={async (r) => {
            if (
              await act(
                (v) => save(v, scope, r),
                "Questionário salvo. A publicação continua manual.",
              )
            )
              setEditor(undefined);
          }}
          saveModel={async (r) => {
            if (
              await act(
                (v) => save(v, scope, r),
                "Modelo independente salvo na biblioteca.",
              )
            )
              setEditor(undefined);
          }}
        />
        {notice && (
          <div className="survey-toast" role="status">
            {notice}
          </div>
        )}
      </div>
    );
  if (response)
    return (
      <div className="survey-workspace">
        <div>
          <Button variant="ghost" onClick={() => setResponse(undefined)}>
            <ArrowRight className="rotate-180" size={15} />
            Voltar às pesquisas
          </Button>
        </div>
        <ResponseFlow
          record={response}
          send={(a) => store.send(response.id, a)}
          close={() => setResponse(undefined)}
        />
      </div>
    );
  return (
    <div className="survey-workspace">
      <header className="survey-header">
        <div>
          <h1>
            {manager
              ? "Pesquisas Internas"
              : tab === "Você falou, nós fizemos"
                ? tab
                : "Minhas Pesquisas"}
          </h1>
          <p>
            {manager
              ? "Escuta, satisfação e evolução organizacional."
              : "Sua percepção contribui para a evolução da YouCon."}
          </p>
        </div>
        {manager && (
          <Button
            disabled={!store.ready}
            onClick={
              tab === "Modelos"
                ? newModel
                : tab === "Planos de Ação"
                  ? () => {
                      setError("");
                      setInitiative(freshInitiative());
                    }
                  : tab === "Resultados e Indicadores"
                    ? () => {
                        setError("");
                        setHistorical({});
                      }
                    : newSurvey
            }
          >
            <Plus size={16} />
            {tab === "Modelos"
              ? "Novo modelo"
              : tab === "Planos de Ação"
                ? "Nova iniciativa"
                : tab === "Resultados e Indicadores"
                  ? "Cadastrar histórico"
                  : "Nova pesquisa"}
          </Button>
        )}
      </header>
      <nav className="survey-tabs" aria-label="Pesquisas Internas">
        {(manager ? adminTabs : staffTabs).map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              resetFilters();
              setError("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="survey-demo">
        <ShieldCheck size={15} className="shrink-0" />
        <span>
          Demonstração local · dados fictícios. As proteções reais de anonimato
          dependerão da integração segura.
        </span>
      </div>
      {(error || store.error) && (
        <p role="alert" className="survey-error">
          {error || store.error}
        </p>
      )}
      {!store.ready && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando os registros locais…
        </p>
      )}
      {manager && tab === "Visão Geral" && (
        <>
          <Banner
            title="Ouvir transforma. Agir fortalece."
            description="Transformando percepções em melhorias reais."
          >
            <MessageSquareText
              size={72}
              strokeWidth={1}
              className="survey-banner-symbol"
            />
          </Banner>
          <div className="survey-metrics">
            <Metric
              label="Satisfação geral"
              value={numberLabel(
                latest ? metrics(s, latest).satisfaction : undefined,
                "%",
              )}
              detail="Respostas favoráveis · escala de 5 pontos"
              icon={<MessageSquareText />}
            />
            <Metric
              label="Participação consolidada"
              value={numberLabel(
                latest ? metrics(s, latest).participation : undefined,
                "%",
              )}
              detail={
                latest
                  ? `${metrics(s, latest).participants} de ${metrics(s, latest).eligible ?? "—"} elegíveis · lotes de 5`
                  : "Sem aplicação disponível"
              }
              icon={<ShieldCheck />}
            />
            <Metric
              label="Iniciativas concluídas"
              value={numberLabel(completion, "%")}
              detail={`${s.initiatives.filter((i) => i.status === "Concluída").length} de ${s.initiatives.length} iniciativas`}
              icon={<Target />}
            />
            <Metric
              label="Próxima aplicação"
              value={
                next?.opening
                  ? new Date(next.opening + "T12:00:00Z").toLocaleDateString(
                      "pt-BR",
                      { month: "short", year: "2-digit" },
                    )
                  : "—"
              }
              detail={next?.reference ?? "Nenhuma aplicação programada"}
              icon={<CalendarDays />}
              dark
            />
          </div>
          <Analytics data={s} record={latest} overview />
        </>
      )}
      {manager && tab === "Pesquisas" && (
        <>
          <div className="survey-metrics">
            {["Em aplicação", "Planejada", "Rascunho", "Encerrada"].map(
              (st, i) => (
                <Metric
                  key={st}
                  label={
                    st === "Em aplicação"
                      ? "Em aplicação"
                      : st === "Planejada"
                        ? "Planejadas"
                        : st === "Rascunho"
                          ? "Rascunhos"
                          : "Encerradas"
                  }
                  value={surveys.filter((r) => statusOf(r) === st).length}
                  icon={
                    i === 0 ? (
                      <MessageSquareText />
                    ) : i === 1 ? (
                      <CalendarDays />
                    ) : i === 2 ? (
                      <FileQuestion />
                    ) : (
                      <SquareCheck />
                    )
                  }
                />
              ),
            )}
          </div>
          <section className="survey-panel">
            <div className="flex flex-wrap justify-between gap-3 items-center">
              <h3>Calendário de escuta</h3>
              <div className="w-28">
                <Pick
                  label="Ano do calendário"
                  value={String(year)}
                  change={(v) => setYear(+v)}
                  options={[
                    ...new Set([
                      year - 1,
                      year,
                      year + 1,
                      ...surveys.map((r) =>
                        Number((r.opening ?? r.deadline).slice(0, 4)),
                      ),
                    ]),
                  ]
                    .sort()
                    .map((y) => ({ id: String(y), name: String(y) }))}
                />
              </div>
            </div>
            <div className="survey-calendar">
              {months.map((name, i) => {
                const prefix = `${year}-${String(i + 1).padStart(2, "0")}`;
                return (
                  <button
                    key={name}
                    aria-pressed={month === i}
                    data-active={surveys.some((r) =>
                      (r.opening ?? r.deadline).startsWith(prefix),
                    )}
                    onClick={() => setMonth(month === i ? undefined : i)}
                  >
                    {name.toUpperCase()}
                    {surveys.some((r) =>
                      (r.opening ?? r.deadline).startsWith(prefix),
                    ) && <i />}
                  </button>
                );
              })}
            </div>
          </section>
          <FilterBar
            tools={
              <div className="survey-search">
                <Search size={16} />
                <Input
                  aria-label="Buscar pesquisas"
                  placeholder="Buscar pesquisas"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            }
          >
            <Pick
              label="Situação"
              value={status}
              change={setStatus}
              options={[
                { id: "", name: "Todas as situações" },
                ...surveyStatuses.map((id) => ({ id, name: id })),
              ]}
            />
            <Pick
              label="Tipo de pesquisa"
              value={type}
              change={setType}
              options={[
                { id: "", name: "Todos os tipos" },
                ...[
                  "Clima Organizacional",
                  "eNPS",
                  "Pesquisa de Parceria (PJ)",
                  "Personalizada",
                ].map((id) => ({ id, name: id })),
              ]}
            />
            <Button variant="ghost" onClick={resetFilters}>
              Limpar filtros
            </Button>
          </FilterBar>
          <div className="survey-survey-grid">
            {filtered(surveys).map(surveyCard)}
          </div>
          {!filtered(surveys).length && (
            <Empty>Nenhuma pesquisa neste filtro.</Empty>
          )}
        </>
      )}
      {manager && tab === "Modelos" && (
        <>
          <FilterBar
            tools={
              <div className="survey-search">
                <Search size={16} />
                <Input
                  aria-label="Buscar modelos"
                  placeholder="Buscar modelos"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            }
          >
            <Pick
              label="Tipo"
              value={type}
              change={setType}
              options={[
                { id: "", name: "Todos os tipos" },
                ...[
                  "Clima Organizacional",
                  "eNPS",
                  "Pesquisa de Parceria (PJ)",
                  "Personalizada",
                ].map((id) => ({ id, name: id })),
              ]}
            />
            <Button variant="ghost" onClick={resetFilters}>
              Limpar filtros
            </Button>
          </FilterBar>
          <div className="survey-template-grid">
            {filtered(models).map((r, i) => (
              <article className="survey-template" key={r.id}>
                <div className="survey-template-cover" data-theme={i % 4}>
                  <div>
                    <span className="text-xs tracking-widest">
                      YOUCON · ESCUTA
                    </span>
                    <i />
                    <i />
                    <i />
                  </div>
                  {i % 2 ? (
                    <ChartNoAxesCombined size={55} />
                  ) : (
                    <FileQuestion size={55} />
                  )}
                </div>
                <div className="survey-template-body">
                  <h3>{r.title}</h3>
                  <p>{r.description}</p>
                  <p className="mt-3">
                    {r.sections.reduce((sum, s) => sum + s.questions.length, 0)}{" "}
                    perguntas · {r.sections.length} seções ·{" "}
                    {r.audience.join(" e ")}
                  </p>
                  <div className="survey-actions">
                    <Button
                      size="sm"
                      onClick={() => {
                        setTab("Pesquisas");
                        const cp = copyRecord(r, "Pesquisa");
                        cp.opening = dateNow();
                        cp.deadline = newRecord(scope, "Pesquisa").deadline;
                        edit(cp);
                      }}
                    >
                      Usar modelo
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPreview(r)}
                    >
                      <Eye size={14} />
                      Prévia
                    </Button>
                    {menu(r)}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!filtered(models).length && (
            <Empty>Nenhum modelo neste filtro.</Empty>
          )}
        </>
      )}
      {manager && tab === "Resultados e Indicadores" && (
        <SurveyResults
          error={error}
          data={s}
          scope={scope}
          selected={selected}
          select={setSelected}
          mutate={act}
          initiative={(i) => {
            setError("");
            setInitiative(i);
          }}
          historical={(initial) => {
            setError("");
            setHistorical({ initial });
          }}
          deleteHistorical={(id) =>
            ask(
              "Excluir resultado histórico",
              "Excluir este cadastro manual? Os resultados das aplicações da plataforma serão preservados.",
              "Excluir",
              () =>
                act((v) => {
                  guardData(v, scope, true);
                  return {
                    ...v,
                    historical: v.historical.filter((x) => x.id !== id),
                  };
                }),
              true,
            )
          }
        />
      )}
      {manager && tab === "Planos de Ação" && (
        <>
          <Banner
            title={`${numberLabel(completion, "%")} das melhorias concluídas`}
            description={`${s.initiatives.filter((i) => i.status === "Concluída").length} de ${s.initiatives.length} iniciativas implementadas.`}
          >
            <Target
              size={70}
              strokeWidth={1}
              className="survey-banner-symbol"
            />
          </Banner>
          <div className="survey-metrics">
            {initiativeStatuses.map((st) => (
              <Metric
                key={st}
                label={
                  st === "Pendente"
                    ? "Pendentes"
                    : st === "Concluída"
                      ? "Concluídas"
                      : "Em andamento"
                }
                value={s.initiatives.filter((i) => i.status === st).length}
                icon={
                  st === "Concluída" ? (
                    <CheckCircle2 />
                  ) : st === "Pendente" ? (
                    <Clock />
                  ) : (
                    <Target />
                  )
                }
              />
            ))}
          </div>
          <FilterBar
            tools={
              <div className="survey-search">
                <Search size={16} />
                <Input
                  aria-label="Buscar iniciativas"
                  placeholder="Buscar iniciativas"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            }
          >
            <Pick
              label="Pesquisa de origem"
              value={type}
              change={setType}
              options={[
                { id: "", name: "Todas as origens" },
                ...surveys.map((r) => ({
                  id: r.id,
                  name: r.title + " · " + (r.reference ?? ""),
                })),
              ]}
            />
            <Pick
              label="Prioridade"
              value={status}
              change={setStatus}
              options={[
                { id: "", name: "Todas" },
                ...["Baixa", "Média", "Alta"].map((id) => ({ id, name: id })),
              ]}
            />
            <Button variant="ghost" onClick={resetFilters}>
              Limpar filtros
            </Button>
          </FilterBar>
          <div className="survey-kanban">
            {initiativeStatuses.map((st) => (
              <section
                key={st}
                className="survey-lane"
                aria-label={st}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData(
                      "application/youcon-survey-initiative",
                    ),
                    i = s.initiatives.find((i) => i.id === id);
                  if (i && i.status !== st)
                    void act(
                      (v) => saveInitiative(v, scope, { ...i, status: st }),
                      "Iniciativa movimentada.",
                    );
                }}
              >
                <header>
                  <span>{st}</span>
                  <span>
                    {s.initiatives.filter((i) => i.status === st).length}
                  </span>
                </header>
                {s.initiatives
                  .filter(
                    (i) =>
                      i.status === st &&
                      (!search ||
                        (i.title + " " + i.description)
                          .toLowerCase()
                          .includes(search.toLowerCase())) &&
                      (!type || i.survey === type) &&
                      (!status || i.priority === status),
                  )
                  .map((i) => (
                    <article
                      className="survey-initiative"
                      draggable
                      key={i.id}
                      onDragStart={(e) =>
                        e.dataTransfer.setData(
                          "application/youcon-survey-initiative",
                          i.id,
                        )
                      }
                    >
                      <button
                        onClick={() => {
                          setError("");
                          setInitiative(i);
                        }}
                      >
                        <h4>{i.title}</h4>
                        <p>
                          {s.records
                            .find((r) => r.id === i.survey)
                            ?.dimensions.find((d) => d.id === i.dimension)
                            ?.title ?? "Iniciativa de melhoria"}
                        </p>
                        <p
                          className={
                            i.priority === "Alta" ? "!text-orange-700" : ""
                          }
                        >
                          Prioridade {i.priority.toLowerCase()}
                        </p>
                      </button>
                      <footer>
                        <span>
                          {i.owner} · {dateLabel(i.due)}
                        </span>
                        <Disclosure className="survey-menu">
                          <summary
                            aria-label={`Mover ${i.title}`}
                            title="Mover iniciativa"
                          >
                            <MoreHorizontal size={15} />
                          </summary>
                          <div>
                            {initiativeStatuses
                              .filter((x) => x !== st)
                              .map((target) => (
                                <button
                                  key={target}
                                  onClick={() =>
                                    void act(
                                      (v) =>
                                        saveInitiative(v, scope, {
                                          ...i,
                                          status: target,
                                        }),
                                      "Iniciativa movimentada.",
                                    )
                                  }
                                >
                                  <ArrowRight size={14} />
                                  Mover para {target.toLowerCase()}
                                </button>
                              ))}
                          </div>
                        </Disclosure>
                      </footer>
                    </article>
                  ))}
              </section>
            ))}
          </div>
          <details className="survey-history-item">
            <summary>
              Você falou, nós fizemos · publicações
              <ChevronDown size={16} />
            </summary>
            <div>
              {s.improvements.map((p) => (
                <div
                  className="flex items-center justify-between gap-2 border-b py-3"
                  key={p.id}
                >
                  <div>
                    <h4 className="font-medium text-sm">{p.title}</h4>
                    <span className="text-xs text-muted-foreground">
                      {dateLabel(p.date)}
                    </span>
                  </div>
                  <IconAction
                    label={`Editar divulgação ${p.title}`}
                    click={() => {
                      const i = s.initiatives.find(
                        (i) => i.id === p.initiative,
                      );
                      if (i) {
                        setError("");
                        setPublication({ initiative: i, initial: p });
                      }
                    }}
                  >
                    <Pencil size={15} />
                  </IconAction>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      {!manager && tab === "Minhas Pesquisas" && (
        <>
          <Banner
            title="Sua voz importa."
            description={
              scope.contract === "PJ"
                ? "Uma parceria melhor começa pela escuta."
                : "Compartilhe suas percepções. Vamos construir os próximos passos juntos."
            }
          >
            <MessageSquareText
              size={65}
              strokeWidth={1}
              className="survey-banner-symbol"
            />
          </Banner>
          <div className="survey-survey-grid">
            {surveys
              .filter((r) => eligible(r, scope))
              .map((r) => {
                const done = store.receipt.participated.includes(r.id),
                  can = available(r, scope);
                return (
                  <article className="survey-application" key={r.id}>
                    <div className="flex justify-between gap-3">
                      <h3>{r.title}</h3>
                      <Status
                        value={
                          done
                            ? "Respondida"
                            : can
                              ? "Em aplicação"
                              : statusOf(r)
                        }
                      />
                    </div>
                    <p>{r.description}</p>
                    <div className="my-4 flex gap-2 text-xs items-center">
                      <CalendarDays size={14} />
                      {dateLabel(r.opening ?? "")} a {dateLabel(r.deadline)}
                    </div>
                    {done ? (
                      <p className="flex items-center gap-2 !text-emerald-700">
                        <CheckCircle2 size={16} />
                        Sua participação já foi registrada.
                      </p>
                    ) : can ? (
                      <Button
                        disabled={!store.ready}
                        onClick={() => setResponse(r)}
                      >
                        Responder pesquisa
                        <ArrowRight size={15} />
                      </Button>
                    ) : (
                      <p>
                        {r.opening && r.opening > dateNow()
                          ? "Abertura programada."
                          : "Coleta encerrada."}
                      </p>
                    )}
                  </article>
                );
              })}
          </div>
          {!surveys.length && (
            <Empty>
              Nenhuma pesquisa disponível para o seu vínculo neste momento.
            </Empty>
          )}
        </>
      )}
      {!manager && tab === "Você falou, nós fizemos" && (
        <>
          <Banner
            title="Você falou, nós fizemos."
            description="Sua opinião se transforma em mudanças reais."
          >
            <Lightbulb
              size={70}
              strokeWidth={1}
              className="survey-banner-symbol"
            />
          </Banner>
          <div className="survey-metrics">
            <Metric
              label="Melhorias implementadas"
              value={
                s.improvements.filter((p) => p.status === "Concluída").length
              }
              icon={<CheckCircle2 />}
            />
            <Metric
              label="Melhorias em andamento"
              value={
                s.improvements.filter((p) => p.status === "Em andamento").length
              }
              icon={<Target />}
            />
          </div>
          <div className="survey-wall-grid">
            {s.improvements
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((p) => (
                <article key={p.id} className="survey-wall-card">
                  <div className="survey-wall-art">
                    {p.image?.url.startsWith("blob:") ? (
                      <Image
                        unoptimized
                        src={p.image.url}
                        width={700}
                        height={260}
                        alt={p.title}
                      />
                    ) : p.status === "Concluída" ? (
                      <CheckCircle2 size={65} strokeWidth={1} />
                    ) : (
                      <ArrowRight size={65} strokeWidth={1} />
                    )}
                  </div>
                  <div>
                    <span className="survey-section-label">{p.category}</span>
                    <h3 className="mt-2">{p.title}</h3>
                    <p>{p.description}</p>
                    <footer className="flex justify-between items-center gap-2 mt-5">
                      <Status value={p.status} />
                      <span className="text-xs text-muted-foreground">
                        {new Date(p.date + "T12:00:00Z").toLocaleDateString(
                          "pt-BR",
                          { month: "long", year: "numeric" },
                        )}
                      </span>
                    </footer>
                  </div>
                </article>
              ))}
          </div>
          {!s.improvements.length && (
            <Empty>As melhorias divulgadas pela YouCon aparecerão aqui.</Empty>
          )}
        </>
      )}
      {preview && (
        <SurveyPanel
          title="Pré-visualização do questionário"
          close={() => setPreview(undefined)}
        >
          <ResponseFlow
            record={preview}
            preview
            close={() => setPreview(undefined)}
          />
        </SurveyPanel>
      )}
      {historical && manager && (
        <HistoricalForm
          initial={historical.initial}
          error={error}
          close={() => setHistorical(undefined)}
          save={async (h) => {
            if (
              await act(
                (v) => saveHistorical(v, scope, h),
                "Resultado histórico salvo.",
              )
            )
              setHistorical(undefined);
          }}
        />
      )}
      {initiative && manager && (
        <InitiativeForm
          initial={initiative}
          data={s}
          scope={scope}
          owners={owners}
          error={error}
          close={() => setInitiative(undefined)}
          save={async (i) => {
            if (
              await act(
                (v) => saveInitiative(v, scope, i),
                "Iniciativa salva. A divulgação no mural continua manual.",
              )
            )
              setInitiative(undefined);
          }}
          remove={
            s.initiatives.some((i) => i.id === initiative.id)
              ? () =>
                  ask(
                    "Excluir iniciativa",
                    "A iniciativa e seus acompanhamentos serão removidos deste navegador. Retire a divulgação do mural primeiro, quando houver.",
                    "Excluir",
                    async () => {
                      const ok = await act((v) => {
                        guardData(v, scope, true);
                        if (
                          v.improvements.some(
                            (p) => p.initiative === initiative.id,
                          )
                        )
                          throw Error(
                            "Retire a publicação do mural antes de excluir a iniciativa.",
                          );
                        return {
                          ...v,
                          initiatives: v.initiatives.filter(
                            (i) => i.id !== initiative.id,
                          ),
                        };
                      });
                      if (ok) setInitiative(undefined);
                      return ok;
                    },
                    true,
                  )
              : undefined
          }
          publish={
            s.initiatives.some((i) => i.id === initiative.id)
              ? () => {
                  setError("");
                  setPublication({
                    initiative,
                    initial: s.improvements.find(
                      (p) => p.initiative === initiative.id,
                    ),
                  });
                  setInitiative(undefined);
                }
              : undefined
          }
        />
      )}
      {publication && manager && (
        <PublicationForm
          initial={publication.initial}
          initiative={publication.initiative}
          error={error}
          close={() => setPublication(undefined)}
          save={async (p) => {
            if (
              await act(
                (v) => publishImprovement(v, scope, p),
                "Melhoria publicada no mural.",
              )
            )
              setPublication(undefined);
          }}
          remove={
            publication.initial
              ? () =>
                  ask(
                    "Retirar publicação",
                    "Retirar a divulgação do mural? A iniciativa interna será preservada.",
                    "Retirar",
                    async () => {
                      const ok = await act((v) => {
                        guardData(v, scope, true);
                        return {
                          ...v,
                          improvements: v.improvements.filter(
                            (p) => p.id !== publication.initial!.id,
                          ),
                        };
                      });
                      if (ok) setPublication(undefined);
                      return ok;
                    },
                  )
              : undefined
          }
        />
      )}
      {release && manager && (
        <SurveyPanel
          title="Publicar pesquisa"
          close={() => setRelease(undefined)}
        >
          <h3 className="font-semibold">{release.title}</h3>
          <p className="text-sm">
            Disponibilizar esta aplicação para {release.audience.join(" e ")}? O
            questionário e seu público serão preservados após a publicação.
          </p>
          <p className="survey-privacy">
            {publicationCount(release)} profissionais elegíveis na Base Central
            demonstrativa. Nenhuma mensagem real será enviada.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRelease(undefined)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                if (
                  await act(
                    (v) =>
                      transition(
                        v,
                        scope,
                        release.id,
                        "Em aplicação",
                        publicationCount(release),
                      ),
                    "Pesquisa publicada na demonstração.",
                  )
                )
                  setRelease(undefined);
              }}
            >
              <Send size={15} />
              Confirmar publicação
            </Button>
          </div>
          {error && (
            <p className="survey-error" role="alert">
              {error}
            </p>
          )}
        </SurveyPanel>
      )}
      {confirm && (
        <SurveyPanel
          title={confirm.title}
          close={() => !busy && setConfirm(undefined)}
        >
          <p className="text-sm">{confirm.text}</p>
          {error && (
            <p className="survey-error" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirm(undefined)}
            >
              Cancelar
            </Button>
            <Button
              variant={confirm.danger ? "destructive" : "default"}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (await confirm.run()) setConfirm(undefined);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Salvando…" : confirm.label}
            </Button>
          </div>
        </SurveyPanel>
      )}
      {notice && (
        <div role="status" className="survey-toast">
          {notice}
        </div>
      )}
    </div>
  );
}
