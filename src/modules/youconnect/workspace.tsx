"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  Gift,
  Users,
  UserCheck,
  BriefcaseBusiness,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock3,
  Network,
  ShieldCheck,
  Search,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type Scope, admin, uid } from "../career/model";
import { useLocalDemo } from "../local-demo/use-local-demo";
import { Tabs, Notice, Empty } from "../performance/components";
import { Pick } from "../academy/components";
import {
  type State,
  type Referral,
  type Vacancy,
  project,
  newReferral,
  submitReferral,
  saveReferral,
  deleteReferral,
  saveSettings,
  saveVacancy,
  statuses,
  rewardStatuses,
  money,
} from "./model";
import {
  Panel,
  ReferralEditor,
  SettingsEditor,
  VacancyEditor,
} from "./components";
const stamp = (v: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(v));
export function YouConnectWorkspace({
  initial,
  scope,
}: {
  initial: State;
  scope: Scope;
}) {
  const local = useLocalDemo(`youconnect-v1:${scope.key}`, initial, (s) =>
      project(s, scope),
    ),
    s = local.value,
    manager = admin(scope);
  const [tab, setTab] = useState("Visão Geral"),
    [manageTab, setManageTab] = useState("Indicações"),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState(""),
    [reward, setReward] = useState(""),
    [sector, setSector] = useState(""),
    [editor, setEditor] = useState<Referral>(),
    [detail, setDetail] = useState<string>(),
    [config, setConfig] = useState(false),
    [vacancy, setVacancy] = useState<Vacancy>(),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const act = (fn: (v: State) => State) => {
    try {
      local.setValue(project(fn(s), scope));
      setError("");
      setNotice("Alteração demonstrativa salva somente neste navegador.");
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };
  const own = s.referrals.filter((r) => r.owner === scope.user),
    view = (tab === "Gestão do Programa" && manager ? s.referrals : own).filter(
      (r) =>
        (
          r.candidate +
          " " +
          (s.vacancies.find((v) => v.id === r.vacancy)?.title ?? "") +
          " " +
          (s.people.find((p) => p.id === r.owner)?.name ?? "")
        )
          .toLocaleLowerCase("pt-BR")
          .includes(query.toLocaleLowerCase("pt-BR")) &&
        (!status || r.status === status) &&
        (!reward || r.reward === reward),
    ),
    selected = s.referrals.find((r) => r.id === detail),
    current = s.referrals.find((r) => r.id === editor?.id),
    total = (rows: Referral[], state: Referral["reward"]) =>
      rows
        .filter((r) => r.reward === state)
        .reduce((sum, r) => sum + r.amount, 0);
  const create = (id = "") => {
    setError("");
    setEditor(newReferral(s, scope, id));
  };
  const filters = (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3">
      <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border px-3 py-2 text-sm">
        <Search size={15} />
        <input
          aria-label="Pesquisar indicações"
          placeholder="Busque candidato ou vaga…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full min-w-0 bg-transparent outline-none"
        />
      </label>
      <Pick
        label="Status da indicação"
        value={status}
        onChange={setStatus}
        options={[
          { id: "", name: "Todos os status" },
          ...statuses.map((id) => ({ id, name: id })),
        ]}
      />
      <Pick
        label="Recompensa"
        value={reward}
        onChange={setReward}
        options={[
          { id: "", name: "Todas as recompensas" },
          ...rewardStatuses.map((id) => ({ id, name: id })),
        ]}
      />
      <Button
        variant="ghost"
        onClick={() => {
          setQuery("");
          setStatus("");
          setReward("");
        }}
      >
        Limpar filtros
      </Button>
    </div>
  );
  const list = (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        {view.map((r) => (
          <article
            key={r.id}
            className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                className={
                  r.status === "Contratação informada"
                    ? "bg-emerald-50 text-emerald-800"
                    : ""
                }
              >
                {r.status}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {stamp(r.created)}
              </span>
            </div>
            <h3 className="mt-4 text-lg font-semibold">{r.candidate}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {s.vacancies.find((v) => v.id === r.vacancy)?.title ??
                "Vaga demonstrativa"}
            </p>
            {tab === "Gestão do Programa" && (
              <p className="mt-2 text-xs text-muted-foreground">
                Indicado por {s.people.find((p) => p.id === r.owner)?.name} ·
                validação: {r.validation}
              </p>
            )}
            <p className="my-4 text-sm leading-6 text-muted-foreground">
              {r.publicMessage ||
                "Acompanhe aqui as atualizações autorizadas do programa."}
            </p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/40 p-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {r.reward === "Não definida"
                    ? "Recompensa em análise manual"
                    : r.reward === "Paga"
                      ? "Pagamento registrado · simulação"
                      : "Recompensa pendente · simulação"}
                </p>
                <strong className="text-lg">
                  {r.reward === "Não definida" ? "A definir" : money(r.amount)}
                </strong>
              </div>
              {r.reward === "Paga" ? (
                <CheckCircle2 className="text-emerald-600" size={22} />
              ) : (
                <Gift className="text-primary" size={22} />
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setDetail(r.id)}>
                Acompanhar
                <ChevronRight size={14} />
              </Button>
              {manager && tab === "Gestão do Programa" && (
                <>
                  <Button
                    variant="ghost"
                    aria-label={`Editar indicação de ${r.candidate}`}
                    onClick={() => {
                      setError("");
                      setEditor(structuredClone(r));
                    }}
                  >
                    <Pencil size={15} />
                    Editar / validar
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Excluir indicação de ${r.candidate}`}
                    onClick={() => {
                      if (
                        confirm(
                          `Excluir o registro local de ${r.candidate}? Essa ação não altera Recrutamento nem realiza qualquer pagamento.`,
                        )
                      )
                        act((v) => deleteReferral(v, scope, r.id));
                    }}
                  >
                    <Trash2 size={15} />
                    Excluir
                  </Button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
      {!view.length && (
        <Empty>
          Nenhuma indicação neste filtro. Que tal conectar um novo talento?
        </Empty>
      )}
    </>
  );
  if (!local.ready) return <p role="status">Preparando YouConnect…</p>;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[.2em] text-muted-foreground">
            Políticas · Programa de Indicação de Vagas
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            YouConnect<span className="text-orange-500">.</span>
          </h1>
        </div>
        <Button
          variant="ghost"
          onClick={() => {
            if (
              confirm(
                "Restaurar apenas os exemplos locais do YouConnect deste usuário e organização?",
              )
            ) {
              local.setValue(initial);
              setNotice("Exemplos locais restaurados.");
              setError("");
              setEditor(undefined);
              setDetail(undefined);
              setConfig(false);
              setVacancy(undefined);
            }
          }}
        >
          Restaurar exemplos
        </Button>
      </header>
      <p className="rounded-xl border bg-muted/30 p-3 text-xs leading-5 text-muted-foreground">
        Protótipo local com dados fictícios, separado por usuário, organização e
        perfil. As alterações ficam apenas neste navegador, sem sincronização
        entre contas ou dispositivos. Não há envio de mensagens, coleta pública,
        integração com Recrutamento ou pagamentos reais.
      </p>
      <Notice error={error || local.error} notice={notice} />
      <Tabs
        label="YouConnect"
        items={[
          "Visão Geral",
          "Minhas Indicações",
          ...(manager ? ["Gestão do Programa"] : []),
        ]}
        value={tab}
        change={(t) => {
          setTab(t);
          setQuery("");
          setStatus("");
          setReward("");
        }}
      />
      {tab === "Visão Geral" && (
        <>
          <section className="relative overflow-hidden rounded-3xl bg-stone-950 p-6 text-white sm:p-9">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 h-96 w-96 rounded-full border-[55px] border-orange-500/10"
            />
            <div className="relative grid gap-8 lg:grid-cols-[1.5fr_1fr]">
              <div>
                <p className="flex items-center gap-2 text-xs uppercase tracking-[.2em] text-orange-400">
                  <Network size={16} />
                  Conexões que constroem
                </p>
                <h2 className="mt-5 max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
                  {s.settings.headline}
                </h2>
                <p className="mt-5 max-w-xl text-sm leading-7 text-stone-300">
                  {s.settings.intro}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button onClick={() => create()}>
                    Indicar um talento
                    <ArrowUpRight size={16} />
                  </Button>
                  <Button
                    variant="outline"
                    className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    onClick={() =>
                      document
                        .getElementById("youconnect-regulamento")
                        ?.scrollIntoView({ block: "start" })
                    }
                  >
                    Como funciona
                  </Button>
                </div>
              </div>
              <div className="flex flex-col justify-center rounded-2xl border border-white/15 bg-white/5 p-6">
                <Gift size={34} className="text-orange-400" />
                <p className="mt-5 text-sm text-stone-300">
                  Recompensa demonstrativa
                </p>
                <p className="mt-2 break-words text-4xl font-semibold text-orange-400">
                  {money(s.settings.reward)}
                </p>
                <p className="mt-1 text-lg">via {s.settings.method}</p>
                <p className="mt-5 text-xs leading-6 text-stone-400">
                  Condições editáveis pelo RH. A indicação não gera premiação
                  automática. Nenhum pagamento é realizado nesta demonstração.
                </p>
              </div>
            </div>
          </section>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Minhas indicações",
                value: String(own.length),
                icon: Users,
                caption: "Conexões registradas",
              },
              {
                label: "Contratações informadas",
                value: String(
                  own.filter((r) => r.status === "Contratação informada")
                    .length,
                ),
                icon: UserCheck,
                caption: "Atualizadas manualmente pela gestão",
              },
              {
                label: "Minhas premiações",
                value: money(total(own, "Paga")),
                icon: Gift,
                caption: `${money(total(own, "Pendente"))} pendentes · valores simulados`,
              },
            ].map((m) => (
              <article key={m.label} className="rounded-2xl border bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">{m.label}</p>
                  <m.icon size={19} className="text-primary" />
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight">
                  {m.value}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {m.caption}
                </p>
              </article>
            ))}
          </div>
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">
                  Uma oportunidade. Uma boa conexão.
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Vagas fictícias para experimentar o programa.
                </p>
              </div>
              <Pick
                label="Filtrar vagas por setor"
                value={sector}
                onChange={setSector}
                options={[
                  { id: "", name: "Todos os setores" },
                  ...Array.from(
                    new Set(
                      s.vacancies.filter((v) => v.open).map((v) => v.sector),
                    ),
                  ).map((id) => ({ id, name: id })),
                ]}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {s.vacancies
                .filter((v) => v.open && (!sector || v.sector === sector))
                .map((v) => (
                  <article
                    key={v.id}
                    className="flex flex-col rounded-2xl border bg-card p-5 transition-colors hover:border-orange-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-xl bg-orange-50 p-3 text-orange-600">
                        <BriefcaseBusiness size={22} />
                      </span>
                      <Badge>{v.contract}</Badge>
                    </div>
                    <p className="mt-5 text-xs font-medium uppercase tracking-wider text-primary">
                      {v.sector}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold">{v.title}</h3>
                    <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin size={13} />
                      {v.location}
                    </p>
                    <p className="my-4 text-sm leading-6 text-muted-foreground">
                      {v.description}
                    </p>
                    <Button
                      className="mt-auto"
                      variant="outline"
                      onClick={() => create(v.id)}
                    >
                      Indicar candidato
                      <ArrowUpRight size={15} />
                    </Button>
                  </article>
                ))}
            </div>
            {!s.vacancies.some(
              (v) => v.open && (!sector || v.sector === sector),
            ) && <Empty>Nenhuma vaga disponível neste filtro.</Empty>}
          </section>
          <section
            id="youconnect-regulamento"
            className="scroll-mt-6 rounded-2xl border bg-card p-6"
          >
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <ShieldCheck className="text-primary" size={22} />
              Regulamento do programa
            </h2>
            <div className="mt-5 space-y-3">
              {[
                ["Regulamento", s.settings.regulation],
                [
                  "Elegibilidade e indicações repetidas",
                  s.settings.eligibility,
                ],
                [
                  "Recompensa e condições de pagamento",
                  s.settings.paymentConditions,
                ],
              ].map(([title, text]) => (
                <details key={title} className="rounded-xl border p-4">
                  <summary className="cursor-pointer font-medium">
                    {title}
                  </summary>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                    {text}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </>
      )}
      {tab === "Minhas Indicações" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Suas conexões, de perto</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Status e recompensas autorizados, sem informações confidenciais
                da seleção.
              </p>
            </div>
            <Button onClick={() => create()}>
              <Plus size={16} />
              Nova indicação
            </Button>
          </div>
          {filters}
          {list}
        </>
      )}
      {tab === "Gestão do Programa" && manager && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                Conexões sob uma boa gestão
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Revisão manual, comunicação clara e recompensas rastreáveis.
              </p>
            </div>
            <Button onClick={() => create()}>
              <Plus size={16} />
              Cadastrar indicação
            </Button>
          </div>
          <Tabs
            label="Gestão YouConnect"
            items={[
              "Indicações",
              "Recompensas",
              "Configuração",
              "Vagas de demonstração",
            ]}
            value={manageTab}
            change={setManageTab}
          />
          {manageTab === "Indicações" && (
            <>
              {filters}
              {list}
              <details className="rounded-xl border bg-card p-4">
                <summary className="cursor-pointer font-medium">
                  Histórico interno de alterações
                </summary>
                <div className="mt-4 max-h-64 space-y-3 overflow-y-auto">
                  {s.audit
                    .slice()
                    .reverse()
                    .map((e) => (
                      <p
                        key={e.id}
                        className="text-xs leading-5 text-muted-foreground"
                      >
                        {stamp(e.at)} ·{" "}
                        {s.people.find((p) => p.id === e.actor)?.name ??
                          "Gestão autorizada"}{" "}
                        · {e.text}
                      </p>
                    ))}
                  {!s.audit.length && (
                    <p className="text-sm text-muted-foreground">
                      As próximas alterações locais serão registradas aqui.
                    </p>
                  )}
                </div>
              </details>
            </>
          )}
          {manageTab === "Recompensas" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {["Pendente", "Paga"].map((state) => (
                  <article
                    key={state}
                    className="rounded-2xl border bg-card p-5"
                  >
                    <p className="text-sm text-muted-foreground">
                      {state === "Pendente"
                        ? "Premiações pendentes"
                        : "Pagamentos registrados"}{" "}
                      · simulação
                    </p>
                    <p className="mt-3 text-3xl font-semibold">
                      {money(total(s.referrals, state as Referral["reward"]))}
                    </p>
                  </article>
                ))}
              </div>
              <p className="rounded-xl bg-orange-50 p-4 text-sm leading-6 text-orange-900">
                Sem automatização de elegibilidade ou pagamento. Edite cada
                registro para definir a recompensa e marcar uma simulação de
                pagamento. Não são solicitadas chaves Pix nem enviados valores.
              </p>
              {filters}
              {list}
            </>
          )}
          {manageTab === "Configuração" && (
            <section className="space-y-5 rounded-2xl border bg-card p-6">
              <h3 className="text-lg font-semibold">O programa do seu jeito</h3>
              <p className="text-sm text-muted-foreground">
                Personalize o banner, o regulamento, os critérios e os valores.
                As alterações permanecem neste navegador.
              </p>
              <Button
                onClick={() => {
                  setError("");
                  setConfig(true);
                }}
              >
                <Pencil size={15} />
                Editar programa e regulamento
              </Button>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-muted/40 p-4">
                  <p className="text-xs text-muted-foreground">
                    Premiação padrão para novas indicações
                  </p>
                  <strong className="mt-2 block text-xl">
                    {money(s.settings.reward)} via {s.settings.method}
                  </strong>
                </div>
                <div className="rounded-xl border border-dashed p-4">
                  <h4 className="font-medium">Integração futura</h4>
                  <p className="mt-2 text-xs leading-6 text-muted-foreground">
                    Estrutura com referências reservadas para vagas e indicações
                    de Recrutamento. Nenhuma integração está ativa; os registros
                    e as vagas existentes naquele módulo permanecem
                    independentes.
                  </p>
                </div>
              </div>
            </section>
          )}
          {manageTab === "Vagas de demonstração" && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setError("");
                  setVacancy({
                    id: uid(),
                    title: "",
                    sector: "",
                    contract: "",
                    location: "",
                    description: "",
                    open: true,
                    recruitmentVacancyId: null,
                  });
                }}
              >
                <Plus size={15} />
                Nova vaga demonstrativa
              </Button>
              <div className="grid gap-4 sm:grid-cols-2">
                {s.vacancies.map((v) => (
                  <article
                    key={v.id}
                    className="space-y-3 rounded-2xl border bg-card p-5"
                  >
                    <Badge>
                      {v.open ? "Disponível" : "Fechada para novas indicações"}
                    </Badge>
                    <h3 className="text-lg font-semibold">{v.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {v.sector} · {v.contract} · {v.location}
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setError("");
                        setVacancy(structuredClone(v));
                      }}
                    >
                      Editar vaga demonstrativa
                    </Button>
                  </article>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Feche uma vaga para interromper novas indicações e conservar o
                histórico. Este catálogo não cria nem altera vagas do
                Recrutamento.
              </p>
            </>
          )}
        </>
      )}
      {editor && (
        <Panel
          title={current ? "Editar e validar indicação" : "Indicar um talento"}
          close={() => setEditor(undefined)}
        >
          <Notice error={error} notice="" />
          <ReferralEditor
            initial={editor}
            state={s}
            manage={manager}
            existing={!!current}
            save={(r) => {
              if (
                act((v) =>
                  current
                    ? saveReferral(v, scope, r)
                    : submitReferral(v, scope, r),
                )
              ) {
                setEditor(undefined);
                if (tab !== "Gestão do Programa") setTab("Minhas Indicações");
              }
            }}
          />
        </Panel>
      )}
      {config && manager && (
        <Panel
          title="Configuração do YouConnect"
          close={() => setConfig(false)}
        >
          <Notice error={error} notice="" />
          <SettingsEditor
            initial={s.settings}
            save={(settings) => {
              if (act((v) => saveSettings(v, scope, settings)))
                setConfig(false);
            }}
          />
        </Panel>
      )}
      {vacancy && manager && (
        <Panel title="Vaga de demonstração" close={() => setVacancy(undefined)}>
          <Notice error={error} notice="" />
          <VacancyEditor
            initial={vacancy}
            save={(row) => {
              if (act((v) => saveVacancy(v, scope, row))) setVacancy(undefined);
            }}
          />
        </Panel>
      )}
      {selected && (
        <Panel title="Acompanhar indicação" close={() => setDetail(undefined)}>
          <div className="flex flex-wrap gap-2">
            <Badge>{selected.status}</Badge>
            <Badge>Recompensa: {selected.reward}</Badge>
          </div>
          <h3 className="text-2xl font-semibold">{selected.candidate}</h3>
          <p className="text-sm text-muted-foreground">
            {s.vacancies.find((v) => v.id === selected.vacancy)?.title} ·
            registrada em {stamp(selected.created)}
          </p>
          <div className="rounded-xl bg-orange-50 p-4 text-sm leading-6 text-orange-900">
            Este acompanhamento não exibe notas, entrevistas, avaliações ou
            decisões confidenciais do processo seletivo.
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <p className="text-sm">
              <strong>E-mail fictício</strong>
              <br />
              {selected.email}
            </p>
            <p className="text-sm">
              <strong>Telefone</strong>
              <br />
              {selected.phone || "Não informado"}
            </p>
          </div>
          {selected.relationship && (
            <p className="text-sm">
              <strong>Como se conhecem: </strong>
              {selected.relationship}
            </p>
          )}
          {selected.message && (
            <p className="whitespace-pre-wrap text-sm">
              <strong>Indicação: </strong>
              {selected.message}
            </p>
          )}
          <section className="rounded-xl border p-4">
            <h4 className="font-semibold">Recompensa demonstrativa</h4>
            <p className="mt-2 text-sm">
              {selected.reward === "Não definida"
                ? "Elegibilidade e recompensa aguardam definição manual."
                : money(selected.amount) +
                  " via " +
                  selected.method +
                  " · " +
                  selected.reward}
              {selected.paidAt
                ? " · registro simulado em " + stamp(selected.paidAt)
                : ""}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Nenhum pagamento é realizado pela plataforma. Alterações nas
              regras gerais não mudam automaticamente o valor deste registro.
            </p>
          </section>
          <section>
            <h4 className="font-semibold">Histórico da indicação</h4>
            <ol className="mt-4 space-y-4 border-l-2 border-orange-100 pl-5">
              {selected.events.map((e) => (
                <li key={e.id}>
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock3 size={12} />
                    {stamp(e.at)}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6">
                    {e.text}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </Panel>
      )}
    </div>
  );
}
