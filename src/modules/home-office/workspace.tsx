"use client";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  FileCheck2,
  Clock3,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import { Modal } from "@/modules/onboarding/components";
import {
  useLocalDemo,
  loadLocalDemo,
} from "@/modules/local-demo/use-local-demo";
import type { DocumentsContext } from "../people/document-scope";
import { initialRegistry, type Registry } from "../people/registry";
import { homePeople } from "./directory";
import {
  type State,
  type Scope,
  type Period,
  day,
  shift,
  weekday,
  weekdays,
  key,
  project,
  occurrence,
  occurrences,
  reportRows,
  submissionStatus,
  reviewStatus,
  registerDay,
  approveDay,
  decideRequest,
  saveReport,
  reviewReport,
  appendOwnNote,
  activeReport,
  upgradeHome,
} from "./model";
import { ReportPanel, StatusBadge, dateLabel, stamp } from "./components";
import { homeNotifications } from "./notifications";
export function HomeOfficeWorkspace({
  initial,
  scope,
  peopleContext,
}: {
  initial: State;
  scope: Scope;
  peopleContext: DocumentsContext;
}) {
  const local = useLocalDemo(scope.key, initial, (s) =>
    project(upgradeHome(s), scope),
  );
  const [directory, setDirectory] = useState<{
    people: State["people"];
    sectors: string[];
  } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let alive = true;
    const refresh = () =>
      loadLocalDemo<Registry>(peopleContext.storageKey)
        .then((saved) => {
          if (!alive) return;
          const registry = saved ?? initialRegistry(scope.org);
          setDirectory({
            people: homePeople(registry, peopleContext, scope),
            sectors: registry.settings.sectors
              .filter((s) => s.active)
              .map((s) => s.name),
          });
        })
        .catch(() => {
          if (alive) setError("Não foi possível abrir Colaboradores.");
        });
    refresh();
    const change = (e: Event) => {
      if ((e as CustomEvent).detail?.key === peopleContext.storageKey)
        refresh();
    };
    window.addEventListener("youcon-local-demo-saved", change);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", change);
      window.removeEventListener("focus", refresh);
    };
  }, [peopleContext, scope]);
  const base = upgradeHome(local.value);
  const state = project(
    {
      ...base,
      people: [
        ...(directory?.people ?? base.people),
        ...base.people
          .filter((p) => !directory?.people.some((x) => x.id === p.id))
          .map((p) => ({ ...p, archived: true })),
      ],
    },
    scope,
  );
  const feed = useLocalDemo(
    peopleContext.storageKey + ":home-office-feed",
    [] as ReturnType<typeof homeNotifications>,
  );
  useEffect(() => {
    if (local.ready && directory)
      feed.setValue(homeNotifications(state, scope, new Date()));
    // Persist only the already scoped demonstration feed; no network delivery.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.value, directory, local.ready, now]);
  const today = day(now),
    rh = scope.mode === "rh";
  const [tab, setTab] = useState("Calendário"),
    [month, setMonth] = useState(today.slice(0, 7));
  const [sector, setSector] = useState(""),
    [person, setPerson] = useState(""),
    [status, setStatus] = useState("");
  const [from, setFrom] = useState(shift(today, -30)),
    [to, setTo] = useState(shift(today, 30));
  const [request, setRequest] = useState(false),
    [selected, setSelected] = useState<{ person: string; date: string } | null>(
      null,
    );
  const [date, setDate] = useState(today),
    [period, setPeriod] = useState<Period>("Dia completo"),
    [reason, setReason] = useState("");
  const [cancel, setCancel] = useState<string | null>(null);
  const own = state.people.find((p) => p.user === scope.user && !p.archived);
  const filtered = state.people.filter(
    (p) => (!sector || p.sector === sector) && (!person || p.id === person),
  );
  const ids = new Set(filtered.map((p) => p.id));
  const first = month + "-01",
    start = shift(first, -weekday(first));
  const grid = Array.from({ length: 42 }, (_, i) => shift(start, i));
  const authorized = occurrences(state, grid[0], grid[41]).filter(
    (o) => o.status === "Autorizado" && ids.has(o.person),
  );
  const requests = state.exceptions
    .filter(
      (e) =>
        ids.has(e.person) &&
        (!status ||
          (e.status === "Autorizado"
            ? "Aprovada"
            : e.status === "Cancelado"
              ? "Cancelada"
              : e.status) === status),
    )
    .slice()
    .reverse();
  const rangeValid =
    !!from &&
    !!to &&
    from <= to &&
    (Date.parse(to) - Date.parse(from)) / 86400000 <= 400;
  const rows = rangeValid
    ? reportRows(state, from, to).filter((r) => ids.has(r.o.person))
    : [];
  const displayed = rows.filter(
    (r) =>
      !status ||
      submissionStatus(r.o, r.r, now, r.active) === status ||
      (r.r?.original &&
      r.r.review !== "validated" &&
      !r.r.clarification &&
      state.people.find((p) => p.id === r.o.person)?.isLeader
        ? "Aguardando Diretoria"
        : reviewStatus(r.r)) === status,
  );
  const o = selected
    ? occurrence(state, selected.person, selected.date)
    : undefined;
  const record = selected
    ? state.reports.find((r) => r.id === key(selected.person, selected.date))
    : undefined;
  const target = selected
    ? state.people.find((p) => p.id === selected.person)
    : undefined;
  function act(fn: (s: State) => State) {
    try {
      local.setValue(fn(state));
      setError("");
      setNotice("Alteração salva.");
      setNow(new Date());
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  const stats = [
    [
      "Home Offices hoje",
      occurrences(state, today, today).filter(
        (o) => o.status === "Autorizado" && ids.has(o.person),
      ).length,
      Users,
    ],
    [
      "Autorizações no mês",
      authorized.filter((o) => o.date.startsWith(month)).length,
      CalendarDays,
    ],
    [
      "Solicitações pendentes",
      state.exceptions.filter(
        (e) => ids.has(e.person) && e.status === "Pendente",
      ).length,
      Clock3,
    ],
    [
      "Relatórios pendentes",
      reportRows(state, shift(today, -365), today).filter(
        (r) =>
          ids.has(r.o.person) &&
          r.active &&
          (!r.r?.original || r.r.review !== "validated"),
      ).length,
      FileCheck2,
    ],
  ] as const;
  function moveMonth(n: number) {
    const d = new Date(first + "T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(d.toISOString().slice(0, 7));
  }
  if (!local.ready || !directory)
    return <p role="status">Carregando Home Office…</p>;
  const feedback = (
    <>
      {(error || local.error || feed.error) && (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm text-destructive"
        >
          {error || local.error || feed.error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
    </>
  );
  return (
    <div data-home-workspace className="w-full min-w-0 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Home Office</h1>
        {own && (
          <Button
            onClick={() => {
              setRequest(true);
              setError("");
              setDate(today);
            }}
          >
            <Plus />
            Solicitar Home Office
          </Button>
        )}
      </header>
      <p className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs">
        Demonstração local · dados fictícios neste navegador, sem sincronização
        ou avisos reais. Prazo pelo relógio local, sem garantia de servidor.
      </p>
      <nav
        className="flex gap-1 border-b pb-2"
        aria-label="Abas do Home Office"
      >
        {["Calendário", "Solicitações", "Relatórios"].map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "secondary" : "ghost"}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              setStatus("");
              setNotice("");
            }}
          >
            {t}
          </Button>
        ))}
      </nav>
      {!request && !selected && !cancel && feedback}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([title, n, Icon]) => (
          <article
            key={title}
            className="flex items-center gap-3 rounded-xl border bg-card p-3"
          >
            <Icon size={19} className="text-primary" />
            <div>
              <p className="text-xs">{title}</p>
              <p className="text-xl font-semibold">{n}</p>
            </div>
          </article>
        ))}
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          className="w-52"
          aria-label="Setor"
          value={sector}
          onChange={(e) => {
            setSector(e.target.value);
            setPerson("");
          }}
        >
          <option value="">Todos os setores</option>
          {directory.sectors.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Select
          className="w-60"
          aria-label="Colaborador"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        >
          <option value="">Todos os colaboradores</option>
          {state.people
            .filter((p) => !p.archived && (!sector || p.sector === sector))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </Select>
        {own && occurrence(state, own.id, today)?.status === "Autorizado" && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelected({ person: own.id, date: today })}
          >
            Meu relatório de hoje
          </Button>
        )}
      </div>
      {tab === "Calendário" && (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b p-2">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Mês anterior"
              onClick={() => moveMonth(-1)}
            >
              <ChevronLeft />
            </Button>
            <Input
              type="month"
              aria-label="Mês"
              value={month}
              className="w-44"
              onChange={(e) => {
                if (/^\d{4}-\d{2}$/.test(e.target.value))
                  setMonth(e.target.value);
              }}
            />
            <Button
              size="icon"
              variant="ghost"
              aria-label="Próximo mês"
              onClick={() => moveMonth(1)}
            >
              <ChevronRight />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setMonth(today.slice(0, 7))}
            >
              Hoje
            </Button>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[660px]">
              <div className="grid grid-cols-7 border-b">
                {weekdays.map((w) => (
                  <span key={w} className="p-2 text-center text-xs font-medium">
                    {w}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {grid.map((d) => (
                  <div
                    key={d}
                    className={`min-h-24 border-b border-r p-1.5 ${d.startsWith(month) ? "" : "bg-muted/40"}`}
                  >
                    <span
                      className={`inline-flex size-6 items-center justify-center rounded-full text-xs ${d === today ? "bg-primary text-white" : ""}`}
                    >
                      {Number(d.slice(-2))}
                    </span>
                    <div className="mt-1 space-y-1">
                      {authorized
                        .filter((o) => o.date === d)
                        .map((o) => (
                          <button
                            key={key(o.person, o.date)}
                            className="block w-full truncate rounded border-l-2 border-primary bg-orange-50 px-1.5 py-1 text-left text-xs text-orange-950 hover:bg-orange-100 focus-visible:ring-2 focus-visible:ring-primary"
                            onClick={() => {
                              setError("");
                              setSelected({ person: o.person, date: o.date });
                            }}
                            title={`${state.people.find((p) => p.id === o.person)?.name} · ${o.period}`}
                          >
                            {state.people.find((p) => p.id === o.person)?.name}
                            <span className="block text-[11px]">
                              {o.period === "Dia completo"
                                ? "Integral"
                                : o.period}
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
      {tab === "Solicitações" && (
        <>
          <Select
            aria-label="Situação da solicitação"
            className="w-52"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Todas as situações</option>
            {["Pendente", "Aprovada", "Recusada", "Cancelada"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Select>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  {[
                    "Colaborador",
                    "Data e período",
                    "Motivo",
                    "Situação",
                    "Ações",
                  ].map((v) => (
                    <th key={v} className="p-3">
                      {v}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {requests.map((e) => {
                  const p = state.people.find((p) => p.id === e.person)!;
                  return (
                    <tr key={e.id} className="border-t">
                      <td className="p-3">
                        {p.name}
                        <span className="block text-xs">{p.sector}</span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {dateLabel(e.date)}
                        <span className="block text-xs">{e.period}</span>
                      </td>
                      <td className="max-w-72 p-3">
                        {e.reason}
                        {e.approvedName && (
                          <span className="block text-xs">
                            {e.approvedName}
                            {e.approvedAt ? ` · ${stamp(e.approvedAt)}` : ""}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <StatusBadge
                          text={
                            e.status === "Autorizado"
                              ? "Aprovada"
                              : e.status === "Cancelado"
                                ? "Cancelada"
                                : e.status
                          }
                        />
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          {rh && e.status === "Pendente" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  act((s) => approveDay(s, scope, e.id))
                                }
                                disabled={e.date < today}
                              >
                                Aprovar
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  act((s) =>
                                    decideRequest(s, scope, e.id, "Recusada"),
                                  )
                                }
                              >
                                Recusar
                              </Button>
                            </>
                          )}
                          {(rh || p.user === scope.user) &&
                            ["Pendente", "Autorizado"].includes(e.status) &&
                            !state.reports.find(
                              (r) => r.id === key(p.id, e.date),
                            )?.original && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setCancel(e.id)}
                              >
                                Cancelar
                              </Button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!requests.length && (
              <p className="p-6 text-sm">Nenhuma solicitação encontrada.</p>
            )}
          </div>
        </>
      )}
      {tab === "Relatórios" && (
        <>
          <div className="flex flex-wrap gap-2">
            <Input
              type="date"
              aria-label="Relatórios de"
              className="w-40"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <Input
              type="date"
              aria-label="Relatórios até"
              className="w-40"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
            <Select
              aria-label="Situação do relatório"
              className="w-64"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">Todas as situações</option>
              {[
                "Programado",
                "Pendente de envio",
                "Rascunho",
                "Não entregue no prazo",
                "Enviado",
                "Enviado e aguardando liderança",
                "Em esclarecimento",
                "Validado",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </Select>
          </div>
          {!rangeValid && (
            <p role="alert">Selecione um intervalo de até 400 dias.</p>
          )}
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  {[
                    "Colaborador",
                    "Data e período",
                    "Envio",
                    "Validação",
                    "",
                  ].map((v, i) => (
                    <th key={i} className="p-3">
                      {v}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayed.map(({ o, r, active }) => (
                  <tr key={key(o.person, o.date)} className="border-t">
                    <td className="p-3">
                      {state.people.find((p) => p.id === o.person)?.name}
                    </td>
                    <td className="p-3">
                      {dateLabel(o.date)}
                      <span className="block text-xs">{o.period}</span>
                    </td>
                    <td className="p-3">
                      <StatusBadge text={submissionStatus(o, r, now, active)} />
                    </td>
                    <td className="p-3">
                      <StatusBadge
                        text={
                          r?.original &&
                          r.review !== "validated" &&
                          !r.clarification &&
                          state.people.find((p) => p.id === o.person)?.isLeader
                            ? "Aguardando Diretoria"
                            : reviewStatus(r)
                        }
                      />
                    </td>
                    <td className="p-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setSelected({ person: o.person, date: o.date })
                        }
                      >
                        Abrir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!displayed.length && (
              <p className="p-6 text-sm">Nenhum relatório encontrado.</p>
            )}
          </div>
        </>
      )}
      {request && (
        <Modal title="Solicitar Home Office" close={() => setRequest(false)}>
          {feedback}
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                own &&
                act((s) =>
                  registerDay(s, scope, {
                    person: own.id,
                    date,
                    period,
                    reason,
                    signal: true,
                  }),
                )
              ) {
                setRequest(false);
                setReason("");
                setTab("Solicitações");
                setStatus("");
              }
            }}
          >
            <label className="block text-sm">
              Data
              <Input
                type="date"
                min={today}
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Período
              <Select
                value={period}
                onChange={(e) => setPeriod(e.target.value as Period)}
              >
                {["Dia completo", "Manhã", "Tarde"].map((v) => (
                  <option key={v} value={v}>
                    {v === "Dia completo" ? "Integral" : v}
                  </option>
                ))}
              </Select>
            </label>
            <label className="block text-sm">
              Motivo
              <Textarea
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <Button type="submit">Enviar solicitação</Button>
          </form>
        </Modal>
      )}
      {cancel && (
        <Modal title="Cancelar solicitação?" close={() => setCancel(null)}>
          <p className="mb-4 text-sm">
            O registro continuará disponível para consulta.
          </p>
          {feedback}
          <Button
            onClick={() => {
              if (act((s) => decideRequest(s, scope, cancel, "Cancelado")))
                setCancel(null);
            }}
          >
            Confirmar cancelamento
          </Button>
        </Modal>
      )}
      {selected && target && (record?.occurrence || o) && (
        <Modal title="Home Office e relatório" close={() => setSelected(null)}>
          {feedback}
          {state.exceptions.find(
            (e) => e.id === (record?.occurrence ?? o)?.sourceId,
          ) && (
            <div className="mb-4 rounded-lg border p-3 text-sm">
              <p>
                {
                  state.exceptions.find(
                    (e) => e.id === (record?.occurrence ?? o)?.sourceId,
                  )?.reason
                }
              </p>
              <p className="mt-1">
                Autorização: {(record?.occurrence ?? o)?.approvedName ?? "RH"}
              </p>
            </div>
          )}
          <ReportPanel
            key={key(selected.person, selected.date)}
            scope={scope}
            person={target}
            occ={record?.occurrence ?? o!}
            report={record}
            active={record ? activeReport(state, record) : !!o?.requiresReport}
            now={now}
            save={(payload, submit) =>
              act((s) =>
                saveReport(
                  s,
                  scope,
                  selected.person,
                  selected.date,
                  payload,
                  submit,
                ),
              )
            }
            note={(text) =>
              act((s) =>
                appendOwnNote(s, scope, selected.person, selected.date, text),
              )
            }
            review={(action, text) =>
              act((s) =>
                reviewReport(
                  s,
                  scope,
                  key(selected.person, selected.date),
                  action,
                  text,
                ),
              )
            }
          />
        </Modal>
      )}
    </div>
  );
}
