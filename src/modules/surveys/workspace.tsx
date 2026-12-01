"use client";
import { useState } from "react";
import {
  Plus,
  Search,
  Copy,
  Pencil,
  Trash2,
  Eye,
  MessageSquareText,
  FileQuestion,
  ShieldCheck,
  CalendarDays,
  ArrowUpRight,
  LayoutTemplate,
  ListChecks,
  ChartNoAxesCombined,
  Flag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type Scope } from "../career/model";
import { useLocalDemo } from "../local-demo/use-local-demo";
import { Tabs, Notice, Empty } from "../performance/components";
import { Pick } from "../academy/components";
import {
  type State,
  type Questionnaire,
  surveyTypes,
  statuses,
  newRecord,
  saveRecord,
  copyRecord,
  removeRecord,
  project,
} from "./model";
import {
  SurveyPanel,
  QuestionnaireEditor,
  QuestionnairePreview,
} from "./editor";
const tabs = [
  "Pesquisas",
  "Modelos de Questionários",
  "Responder Pesquisas",
  "Resultados e Indicadores",
  "Planos de Ação",
];
export function SurveysWorkspace({
  initial,
  scope,
}: {
  initial: State;
  scope: Scope;
}) {
  const local = useLocalDemo(`internal-surveys-v1:${scope.key}`, initial, (s) =>
      project(s, scope),
    ),
    s = local.value;
  const [tab, setTab] = useState("Pesquisas"),
    [search, setSearch] = useState(""),
    [type, setType] = useState(""),
    [status, setStatus] = useState(""),
    [editor, setEditor] = useState<Questionnaire>(),
    [preview, setPreview] = useState<Questionnaire>(),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const models = tab === "Modelos de Questionários",
    kind = models ? "Modelo" : "Pesquisa",
    rows = s.records.filter(
      (r) =>
        r.kind === kind &&
        (!type || r.type === type) &&
        (!status || r.status === status) &&
        (r.title + " " + r.description)
          .toLocaleLowerCase("pt-BR")
          .includes(search.toLocaleLowerCase("pt-BR")),
    );
  const act = (
    fn: (s: State) => State,
    message = "Configuração salva somente neste navegador.",
  ) => {
    try {
      local.setValue(project(fn(s), scope));
      setError("");
      setNotice(message);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };
  const edit = (r: Questionnaire) => {
    setError("");
    setEditor(structuredClone(r));
  };
  if (!local.ready)
    return <p role="status">Preparando pesquisas demonstrativas…</p>;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[.2em] text-muted-foreground">
            Desempenho · Escuta e experiência
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Pesquisas Internas{" "}
            <span className="text-muted-foreground">— Clima e eNPS</span>
          </h1>
        </div>
        <Button
          variant="ghost"
          onClick={() => {
            if (
              confirm(
                "Restaurar somente os exemplos locais de Pesquisas Internas deste usuário e organização?",
              )
            ) {
              local.setValue(initial);
              setEditor(undefined);
              setPreview(undefined);
              setError("");
              setNotice("Exemplos demonstrativos restaurados.");
            }
          }}
        >
          Restaurar exemplos
        </Button>
      </header>
      <section className="relative overflow-hidden rounded-3xl bg-stone-950 p-6 text-white sm:p-8">
        <div
          className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[45px] border-orange-500/10"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs uppercase tracking-[.2em] text-orange-400">
              <MessageSquareText size={16} />
              Ouvir é o primeiro passo
            </p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Boas perguntas.
              <br />
              <span className="text-orange-400">Novas perspectivas.</span>
            </h2>
            <p className="mt-4 text-sm leading-7 text-stone-300">
              Construa pesquisas com intenção: organize temas, personalize
              questionários e prepare os próximos momentos de escuta.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
              <FileQuestion className="text-orange-400" size={23} />
              <p className="mt-4 text-3xl font-semibold">
                {s.records.filter((r) => r.kind === "Pesquisa").length}
              </p>
              <p className="mt-1 text-xs text-stone-300">
                Pesquisas configuradas
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
              <LayoutTemplate className="text-orange-400" size={23} />
              <p className="mt-4 text-3xl font-semibold">
                {s.records.filter((r) => r.kind === "Modelo").length}
              </p>
              <p className="mt-1 text-xs text-stone-300">Modelos editáveis</p>
            </div>
          </div>
        </div>
      </section>
      <p className="rounded-xl border bg-muted/30 p-3 text-xs leading-6 text-muted-foreground">
        Demonstração administrativa para RH e Diretoria. Dados fictícios
        persistidos apenas neste navegador, separados por usuário, organização e
        perfil, sem sincronização. Não há coleta de respostas, convites,
        publicação real ou cálculo de indicadores. Anonimato e status são
        configurações demonstrativas.
      </p>
      <Notice error={error || local.error} notice={notice} />
      <Tabs
        label="Pesquisas Internas"
        items={tabs}
        value={tab}
        change={(t) => {
          setTab(t);
          setSearch("");
          setType("");
          setStatus("");
        }}
      />
      {["Pesquisas", "Modelos de Questionários"].includes(tab) ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                {models
                  ? "Uma biblioteca para cada escuta"
                  : "Sua próxima pesquisa começa aqui"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {models
                  ? "Reutilize estruturas sem alterar os questionários já copiados para pesquisas."
                  : "Configure objetivos, público e questionários com total flexibilidade."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!models && (
                <Pick
                  label="Criar a partir de um modelo"
                  value=""
                  onChange={(id) => {
                    const template = s.records.find(
                      (r) => r.id === id && r.kind === "Modelo",
                    );
                    if (template) edit(copyRecord(template, "Pesquisa"));
                  }}
                  options={[
                    { id: "", name: "Selecione um modelo" },
                    ...s.records
                      .filter((r) => r.kind === "Modelo")
                      .map((r) => ({ id: r.id, name: r.title })),
                  ]}
                />
              )}
              <Button onClick={() => edit(newRecord(scope, kind))}>
                <Plus size={16} />
                {models ? "Criar modelo" : "Criar pesquisa"}
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3">
            <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border px-3 py-2 text-sm">
              <Search size={15} />
              <input
                aria-label="Pesquisar questionários"
                placeholder="Pesquisar por título ou descrição…"
                className="min-w-0 w-full bg-transparent outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <Pick
              label="Tipo de pesquisa"
              value={type}
              onChange={setType}
              options={[
                { id: "", name: "Todos os tipos" },
                ...surveyTypes.map((id) => ({ id, name: id })),
              ]}
            />
            <Pick
              label="Status"
              value={status}
              onChange={setStatus}
              options={[
                { id: "", name: "Todos os status" },
                ...statuses.map((id) => ({ id, name: id })),
              ]}
            />
            <Button
              variant="ghost"
              onClick={() => {
                setSearch("");
                setType("");
                setStatus("");
              }}
            >
              Limpar filtros
            </Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {rows.map((r) => (
              <article
                key={r.id}
                className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition-colors hover:border-orange-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    className={
                      r.type === "Pesquisa de Parceria (PJ)"
                        ? "bg-blue-50 text-blue-800"
                        : "bg-orange-50 text-orange-800"
                    }
                  >
                    {r.type}
                  </Badge>
                  <Badge>
                    {r.status}
                    {r.status === "Ativa" ? " · simulação" : ""}
                  </Badge>
                </div>
                <h3 className="mt-4 text-xl font-semibold">{r.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {r.description}
                </p>
                <div className="my-4 flex flex-wrap gap-2">
                  <Badge>{r.audience.join(" · ")}</Badge>
                  <Badge>{r.periodicity}</Badge>
                  <Badge>
                    {r.anonymous
                      ? "Anonimato configurado"
                      : "Identificação configurada"}
                  </Badge>
                </div>
                <div className="grid gap-2 rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground sm:grid-cols-2">
                  <span className="flex items-center gap-1">
                    <ListChecks size={13} />
                    {r.sections.reduce(
                      (sum, s) => sum + s.questions.length,
                      0,
                    )}{" "}
                    perguntas · {r.sections.length} seções
                  </span>
                  <span>{r.dimensions.length} dimensões</span>
                  <span className="flex items-center gap-1">
                    <CalendarDays size={13} />
                    Prazo: {r.deadline.split("-").reverse().join("/")}
                  </span>
                  <span>
                    Revisão {r.revision} ·{" "}
                    {new Date(r.updatedAt).toLocaleDateString("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                    })}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-1 border-t pt-3">
                  <Button
                    variant="ghost"
                    aria-label={`Editar ${r.title}`}
                    onClick={() => edit(r)}
                  >
                    <Pencil size={14} />
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Pré-visualizar ${r.title}`}
                    onClick={() => setPreview(structuredClone(r))}
                  >
                    <Eye size={14} />
                    Prévia
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Duplicar ${r.title}`}
                    onClick={() => {
                      const copy = copyRecord(r);
                      act(
                        (v) => saveRecord(v, scope, copy),
                        "Cópia independente criada em Rascunho.",
                      );
                    }}
                  >
                    <Copy size={14} />
                    Duplicar
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Excluir ${r.title}`}
                    onClick={() => {
                      if (
                        confirm(
                          `Excluir ${r.kind.toLowerCase()} “${r.title}” deste navegador? Outros modelos e pesquisas serão preservados.`,
                        )
                      )
                        act(
                          (v) => removeRecord(v, scope, r.id),
                          "Registro demonstrativo excluído.",
                        );
                    }}
                  >
                    <Trash2 size={14} />
                    Excluir
                  </Button>
                </div>
                {models && (
                  <Button
                    className="mt-2"
                    variant="outline"
                    onClick={() => {
                      setTab("Pesquisas");
                      edit(copyRecord(r, "Pesquisa"));
                    }}
                  >
                    Usar modelo em nova pesquisa
                    <ArrowUpRight size={14} />
                  </Button>
                )}
              </article>
            ))}
          </div>
          {!rows.length && (
            <Empty>
              Nenhum questionário neste filtro. Crie um novo registro ou ajuste
              os filtros.
            </Empty>
          )}
        </>
      ) : (
        <section className="rounded-2xl border bg-card p-7">
          <div className="mb-5 inline-flex rounded-2xl bg-orange-50 p-4 text-orange-600">
            {tab === "Responder Pesquisas" ? (
              <MessageSquareText size={28} />
            ) : tab === "Resultados e Indicadores" ? (
              <ChartNoAxesCombined size={28} />
            ) : (
              <Flag size={28} />
            )}
          </div>
          <h2 className="text-2xl font-semibold">{tab}</h2>
          <Badge className="mt-3">Estrutura preparada · próxima etapa</Badge>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
            {tab === "Responder Pesquisas"
              ? "A participação e o envio de respostas serão desenvolvidos em uma próxima etapa. Você já pode experimentar o questionário pela pré-visualização nas duas primeiras abas, sem salvar respostas."
              : tab === "Resultados e Indicadores"
                ? "A consolidação de resultados, dimensões e indicadores de clima e eNPS será implementada após a definição da coleta e da proteção das respostas. Nenhum resultado foi inventado ou calculado nesta etapa."
                : "A criação e o acompanhamento de planos de ação com base nas pesquisas serão desenvolvidos em uma próxima etapa."}
          </p>
          <p className="mt-4 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
            <ShieldCheck size={16} className="mt-1 shrink-0" />
            Nenhuma pesquisa é enviada ou disponibilizada para participantes
            nesta demonstração.
          </p>
        </section>
      )}
      {editor && (
        <SurveyPanel
          title={
            editor.kind === "Modelo"
              ? "Editor de modelo de questionário"
              : "Editor de pesquisa"
          }
          close={() => setEditor(undefined)}
        >
          <QuestionnaireEditor
            key={editor.id}
            initial={editor}
            error={error}
            cancel={() => setEditor(undefined)}
            save={(r) => {
              if (act((v) => saveRecord(v, scope, r))) setEditor(undefined);
            }}
          />
        </SurveyPanel>
      )}
      {preview && (
        <SurveyPanel
          title="Pré-visualização do questionário"
          close={() => setPreview(undefined)}
        >
          <QuestionnairePreview record={preview} />
        </SurveyPanel>
      )}
    </div>
  );
}
