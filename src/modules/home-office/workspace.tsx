"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import { Modal } from "@/modules/onboarding/components";
import { useLocalDemo } from "@/modules/local-demo/use-local-demo";
import type { DocumentsContext } from "../people/document-scope";
import { useHomeData } from "./use-home-data";
import { HomeOverview } from "./overview";
import {
  type State,
  type Scope,
  type Period,
  day,
  shift,
  weekday,
  key,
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
  canReview,
} from "./model";
import { ReportPanel, StatusBadge, dateLabel, Avatar } from "./components";
import { HomeCalendar } from "./calendar";
import { RequestList, RequestDetails, requestLabel } from "./requests";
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
  const local = useHomeData(initial, scope, peopleContext);
  const state = local.value;
  const [now, setNow] = useState(() => new Date());
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const feed = useLocalDemo(
    peopleContext.storageKey + ":home-office-feed",
    [] as ReturnType<typeof homeNotifications>,
  );
  useEffect(() => {
    if (local.ready && !scope.sandboxKey)
      feed.setValue(homeNotifications(state, scope, new Date()));
    // Persist only the already scoped demonstration feed; no network delivery.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.value, local.ready, now, scope.sandboxKey]);
  const today = day(now);
  const [tab, setTab] = useState("Visão Geral"),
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
  const [requestDetail, setRequestDetail] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(day());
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
    .sort(
      (a, b) =>
        Number(b.status === "Pendente") - Number(a.status === "Pendente") ||
        b.at.localeCompare(a.at),
    );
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
      reviewStatus(
        r.r,
        state.people.find((p) => p.id === r.o.person),
      ) === status,
  );
  const o = selected
    ? occurrence(state, selected.person, selected.date)
    : undefined;
  const detail = state.exceptions.find((e) => e.id === requestDetail);
  const detailPerson = detail
    ? state.people.find((p) => p.id === detail.person)
    : undefined;
  const record = selected
    ? state.reports.find((r) => r.id === key(selected.person, selected.date))
    : undefined;
  const target = selected
    ? state.people.find((p) => p.id === selected.person)
    : undefined;
  async function act(fn: (s: State) => State) {
    try {
      await local.commit(fn);
      setError("");
      setNotice("Alteração salva.");
      setNow(new Date());
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice, now]);
  function moveMonth(n: number) {
    const d = new Date(first + "T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(d.toISOString().slice(0, 7));
  }
  if (!local.ready)
    return (
      <p role={local.error ? "alert" : "status"}>
        {local.error || "Carregando Home Office…"}
      </p>
    );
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
    </>
  );
  return (
    <div
      data-home-workspace
      aria-busy={local.busy}
      className="w-full min-w-0 space-y-3"
    >
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[100] rounded-xl bg-stone-900 px-5 py-3 text-sm text-white shadow-xl"
        >
          ✓ {notice}
        </div>
      )}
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
      {tab === "Visão Geral" && (
        <p className="text-xs">
          Demonstração local · dados fictícios, sem avisos reais. Prazo pelo
          relógio do navegador.
        </p>
      )}
      <nav
        className="flex max-w-full gap-1 overflow-x-auto rounded-xl border bg-white p-1 shadow-sm"
        aria-label="Abas do Home Office"
      >
        {["Visão Geral", "Calendário", "Solicitações", "Relatórios"].map(
          (t) => (
            <Button
              key={t}
              size="sm"
              variant={tab === t ? "default" : "ghost"}
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t);
                setStatus("");
                setNotice("");
              }}
            >
              {t}
            </Button>
          ),
        )}
      </nav>
      {!request && !selected && !cancel && !detail && feedback}
      {tab === "Visão Geral" && (
        <HomeOverview
          scope={scope}
          state={state}
          now={now}
          navigate={(t, statusValue = "") => {
            setStatus(statusValue);
            setTab(t);
          }}
          openReport={(person, date) => {
            setError("");
            setSelected({ person, date });
          }}
          openRequest={(id) => {
            setError("");
            setRequestDetail(id);
          }}
        />
      )}
      {tab !== "Visão Geral" &&
        (scope.mode !== "professional" || tab === "Relatórios") && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-2">
            {scope.mode !== "professional" && (
              <>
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
                  {local.sectors
                    .filter((s) =>
                      state.people.some((p) => p.sector === s && !p.archived),
                    )
                    .map((s) => (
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
                    .filter(
                      (p) => !p.archived && (!sector || p.sector === sector),
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </Select>
              </>
            )}
            {tab === "Relatórios" && (
              <>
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
                    "Aguardando liderança",
                    "Aguardando Diretoria",
                    "Ajustes solicitados",
                    "Recusado",
                    "Validado",
                  ].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </Select>
              </>
            )}
          </div>
        )}
      {tab === "Calendário" && (
        <HomeCalendar
          grid={grid}
          month={month}
          today={today}
          selectedDay={selectedDay}
          setDay={setSelectedDay}
          events={authorized}
          state={state}
          moveMonth={moveMonth}
          setMonth={setMonth}
          open={(o) => {
            setError("");
            setSelected({ person: o.person, date: o.date });
          }}
        />
      )}
      {tab === "Solicitações" && (
        <>
          <div
            className="flex flex-wrap gap-2"
            aria-label="Situações das solicitações"
          >
            {["", "Pendente", "Aprovada", "Recusada", "Cancelada"].map(
              (label) => (
                <Button
                  size="sm"
                  key={label}
                  variant={status === label ? "secondary" : "outline"}
                  aria-pressed={status === label}
                  onClick={() => setStatus(label)}
                >
                  {label || "Todas"}
                  <span className="rounded-full bg-stone-100 px-2 text-xs text-stone-700">
                    {
                      state.exceptions.filter(
                        (e) =>
                          ids.has(e.person) &&
                          (!label || requestLabel(e) === label),
                      ).length
                    }
                  </span>
                </Button>
              ),
            )}
          </div>
          <RequestList
            state={state}
            items={requests}
            open={(e) => {
              setRequestDetail(e.id);
              setError("");
            }}
          />
        </>
      )}
      {tab === "Relatórios" && (
        <>
          {!rangeValid && (
            <p role="alert">Selecione um intervalo de até 400 dias.</p>
          )}
          <div className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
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
                      <span className="flex items-center gap-2">
                        <Avatar
                          name={
                            state.people.find((p) => p.id === o.person)?.name ??
                            "Colaborador"
                          }
                        />
                        <span className="font-medium">
                          {state.people.find((p) => p.id === o.person)?.name}
                        </span>
                      </span>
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
                        text={reviewStatus(
                          r,
                          state.people.find((p) => p.id === o.person),
                        )}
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
                        {r &&
                        canReview(
                          scope,
                          state.people.find((p) => p.id === o.person)!,
                          r,
                        )
                          ? "Analisar"
                          : state.people.find((p) => p.id === o.person)
                                ?.user === scope.user && !r?.original
                            ? o.date === today
                              ? "Preencher"
                              : o.date < today
                                ? "Justificar atraso"
                                : "Consultar"
                            : "Consultar"}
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
      {detail && detailPerson && (
        <RequestDetails
          key={detail.id}
          item={detail}
          person={detailPerson}
          scope={scope}
          today={today}
          feedback={feedback}
          close={() => setRequestDetail(null)}
          decide={(approved, note) =>
            act((s) =>
              approved
                ? approveDay(s, scope, detail.id, new Date(), note)
                : decideRequest(
                    s,
                    scope,
                    detail.id,
                    "Recusada",
                    new Date(),
                    note,
                  ),
            )
          }
          canCancel={
            !state.reports.find((r) => r.id === key(detail.person, detail.date))
              ?.original
          }
          cancel={() => {
            setRequestDetail(null);
            setCancel(detail.id);
          }}
        />
      )}
      {request && (
        <Modal title="Solicitar Home Office" close={() => setRequest(false)}>
          {feedback}
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                own &&
                (await act((s) =>
                  registerDay(s, scope, {
                    person: own.id,
                    date,
                    period,
                    reason,
                    signal: true,
                  }),
                ))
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
                aria-label="Período"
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
            onClick={async () => {
              if (
                await act((s) => decideRequest(s, scope, cancel, "Cancelado"))
              )
                setCancel(null);
            }}
          >
            Confirmar cancelamento
          </Button>
        </Modal>
      )}
      {selected && target && (record?.occurrence || o) && (
        <Modal
          title={
            target.user === scope.user
              ? "Meu relatório"
              : record && canReview(scope, target, record)
                ? "Analisar relatório"
                : "Consultar relatório"
          }
          close={() => setSelected(null)}
        >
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
