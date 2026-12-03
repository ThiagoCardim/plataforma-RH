"use client";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCheck,
  Clock3,
  FileCheck2,
  ArrowRight,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, StatusBadge, dateLabel } from "./components";
import {
  day,
  shift,
  occurrences,
  reportRows,
  canReview,
  activeReport,
  type State,
  type Scope,
} from "./model";
type Tab = "Calendário" | "Solicitações" | "Relatórios";
export function HomeOverview({
  state,
  scope,
  now,
  navigate,
  openReport,
  openRequest,
}: {
  state: State;
  scope: Scope;
  now: Date;
  navigate: (tab: Tab, status?: string) => void;
  openReport: (person: string, date: string) => void;
  openRequest: (id: string) => void;
}) {
  const today = day(now),
    pending = state.exceptions.filter((e) => e.status === "Pendente");
  const authorized = occurrences(state, today, shift(today, 30)).filter(
    (o) => o.status === "Autorizado",
  );
  const rows = reportRows(state, shift(today, -365), today);
  const ownDue = rows.filter(
    ({ o, r, active }) =>
      active &&
      state.people.find((p) => p.id === o.person)?.user === scope.user &&
      (!r?.original || r.clarification),
  );
  const reviews = state.reports.filter((r) => {
    const p = state.people.find((p) => p.id === r.occurrence.person);
    return p && activeReport(state, r) && canReview(scope, p, r);
  });
  const allPending = rows.filter(
    (r) =>
      r.active &&
      (!r.r?.original || !["validated", "rejected"].includes(r.r.review)),
  ).length;
  const tasks = [
    ...(scope.mode === "rh"
      ? pending.map((e) => ({
          id: e.id,
          title: "Autorizar Home Office",
          person: e.person,
          date: e.date,
          tag: "Pendente",
          action: () => openRequest(e.id),
        }))
      : []),
    ...ownDue.map(({ o, r }) => ({
      id: `own:${o.person}:${o.date}`,
      title: r?.clarification
        ? "Complementar relatório"
        : o.date === today
          ? "Preencher relatório"
          : "Justificar atraso",
      person: o.person,
      date: o.date,
      tag: r?.clarification
        ? "Ajustes solicitados"
        : o.date === today
          ? "Até 23h59"
          : "Não entregue no prazo",
      action: () => openReport(o.person, o.date),
    })),
    ...reviews.map((r) => ({
      id: `review:${r.id}`,
      title: "Validar relatório",
      person: r.occurrence.person,
      date: r.occurrence.date,
      tag: "Para validar",
      action: () => openReport(r.occurrence.person, r.occurrence.date),
    })),
  ];
  const metrics = [
    {
      title: "Home Offices hoje",
      value: authorized.filter((o) => o.date === today).length,
      icon: CalendarDays,
      target: "Calendário" as Tab,
    },
    {
      title: scope.mode === "rh" ? "Para autorizar" : "Aguardando RH",
      value: pending.length,
      icon: Clock3,
      target: "Solicitações" as Tab,
      status: "Pendente",
    },
    {
      title:
        scope.mode === "professional"
          ? "Meus relatórios pendentes"
          : scope.mode === "rh"
            ? "Relatórios pendentes"
            : "Para validar",
      value:
        scope.mode === "professional"
          ? ownDue.length
          : scope.mode === "rh"
            ? allPending
            : reviews.length,
      icon: FileCheck2,
      target: "Relatórios" as Tab,
    },
    {
      title: "Próximas autorizações",
      value: authorized.filter((o) => o.date > today).length,
      icon: CheckCheck,
      target: "Calendário" as Tab,
    },
  ];
  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {metrics.map(({ title, value, icon: Icon, target, status }) => (
          <button
            key={title}
            onClick={() => navigate(target, status)}
            className="home-stat group flex items-center justify-between gap-2 rounded-2xl border bg-white p-4 text-left shadow-sm transition-colors hover:border-orange-300"
          >
            <div>
              <span className="block text-xs font-medium">{title}</span>
              <strong className="mt-2 block text-3xl tracking-tight">
                {value}
              </strong>
            </div>
            <span className="home-stat-icon rounded-2xl p-3">
              <Icon size={24} />
            </span>
          </button>
        ))}
      </section>
      <section className="grid gap-3 md:grid-cols-3">
        {[
          {
            title: "Calendário",
            description: "Dias autorizados",
            icon: CalendarDays,
          },
          {
            title: "Solicitações",
            description:
              scope.mode === "rh"
                ? "Autorizações e pareceres"
                : "Pedidos e decisões",
            icon: Inbox,
          },
          {
            title: "Relatórios",
            description:
              scope.mode === "professional"
                ? "Minhas entregas"
                : "Entregas e validações",
            icon: FileCheck2,
          },
        ].map(({ title, description, icon: Icon }) => (
          <button
            key={title}
            onClick={() => navigate(title as Tab)}
            className="group flex items-center gap-3 rounded-2xl border bg-gradient-to-br from-white to-stone-50 px-4 py-4 text-left transition-colors hover:border-orange-300"
          >
            <Icon className="text-primary" size={24} />
            <span className="flex-1">
              <strong className="block text-sm">{title}</strong>
              <span className="text-xs">{description}</span>
            </span>
            <ArrowUpRight
              size={18}
              className="text-stone-400 group-hover:text-primary"
            />
          </button>
        ))}
      </section>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
        <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <h2 className="text-base font-semibold">Suas pendências</h2>
            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-primary">
              {tasks.length}
            </span>
          </header>
          <div className="divide-y">
            {tasks.slice(0, 6).map((t) => {
              const p = state.people.find((p) => p.id === t.person)!;
              return (
                <button
                  key={t.id}
                  onClick={t.action}
                  aria-label={`${t.title}: ${p.name} em ${dateLabel(t.date)}`}
                  className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-orange-50/50"
                >
                  <Avatar name={p.name} />
                  <span className="min-w-0 flex-1">
                    <strong className="block text-sm">{t.title}</strong>
                    <span className="text-xs">
                      {p.user === scope.user
                        ? dateLabel(t.date)
                        : `${p.name} · ${dateLabel(t.date)}`}
                    </span>
                  </span>
                  <StatusBadge text={t.tag} />
                  <ArrowRight size={16} className="text-primary" />
                </button>
              );
            })}
            {!tasks.length && (
              <div className="px-4 py-10 text-center">
                <CheckCheck className="mx-auto mb-2 text-emerald-600" />
                <p className="text-sm font-medium">Tudo em dia</p>
                <p className="mt-1 text-xs">Nenhuma ação aguardando você.</p>
              </div>
            )}
          </div>
          {tasks.length > 6 && (
            <footer className="border-t p-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  navigate(
                    scope.mode === "rh" ? "Solicitações" : "Relatórios",
                    scope.mode === "rh" ? "Pendente" : undefined,
                  )
                }
              >
                Ver todas as pendências
                <ArrowRight />
              </Button>
            </footer>
          )}
        </section>
        <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <h2 className="text-base font-semibold">Próximos Home Offices</h2>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => navigate("Calendário")}
              aria-label="Abrir calendário"
            >
              <ArrowUpRight />
            </Button>
          </header>
          <div className="divide-y">
            {authorized
              .filter((o) => o.date >= today)
              .slice(0, 5)
              .map((o) => {
                const p = state.people.find((p) => p.id === o.person)!;
                return (
                  <button
                    key={`${o.person}:${o.date}`}
                    onClick={() => openReport(o.person, o.date)}
                    className="flex w-full items-center gap-3 p-4 text-left hover:bg-stone-50"
                  >
                    <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-xl bg-orange-50 text-primary">
                      <strong className="text-base">
                        {Number(o.date.slice(-2))}
                      </strong>
                      <span className="text-[10px]">
                        {new Date(o.date + "T12:00:00Z")
                          .toLocaleString("pt-BR", {
                            month: "short",
                            timeZone: "UTC",
                          })
                          .replace(".", "")}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-sm">
                        {p.name}
                      </strong>
                      <span className="text-xs">
                        {o.period === "Dia completo" ? "Integral" : o.period}
                      </span>
                    </span>
                    <ArrowUpRight size={16} className="text-stone-400" />
                  </button>
                );
              })}
            {!authorized.length && (
              <p className="p-8 text-center text-sm">
                Nenhuma autorização nos próximos 30 dias.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
