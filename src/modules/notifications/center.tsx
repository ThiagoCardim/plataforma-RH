"use client";
import { useAcademyNotifications } from "../academy/notifications";
import {
  useSurveyNotifications,
  feedFromPerformance,
} from "../surveys/notifications";
import { useMonthlyNotifications } from "../performance/monthly-notifications";
import type { Scope as PerformanceScope } from "../career/model";
import type { Scope as HomeScope } from "../home-office/model";
import { useHomeNotifications } from "../home-office/use-notifications";
import { useDocumentNotifications } from "../people/use-document-notifications";
import type { DocumentsContext } from "../people/document-scope";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Mail, X, Check, CheckCheck, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalDemo } from "../local-demo/use-local-demo";
import type { Shortcut } from "../home/model";
import {
  type NotificationItem,
  type ReadPreferences,
  type NotificationKind,
  sanitizeReadPreferences,
  notificationIsRead,
  markNotificationsRead,
} from "./model";
const dateLabel = (at: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(at));
/** Reusable center; the server supplies a scoped feed and an allowlisted destination catalog. No notification transport or delivery is performed here. */
export function NotificationCenter({
  items: baseItems,
  documentScope,
  homeScope,
  performanceFeed,
  destinations,
  persistenceKey,
  simulation = false,
}: {
  items: NotificationItem[];
  documentScope?: DocumentsContext;
  homeScope?: HomeScope;
  performanceFeed?: { key: string; scope: PerformanceScope };
  destinations: Shortcut[];
  persistenceKey: string;
  simulation?: boolean;
}) {
  const documents = useDocumentNotifications(documentScope);
  const home = useHomeNotifications(documentScope?.storageKey, homeScope);
  const monthly = useMonthlyNotifications(performanceFeed);
  const academy = useAcademyNotifications(performanceFeed);
  const surveys = useSurveyNotifications(feedFromPerformance(performanceFeed));
  const items = [
    ...academy,
    ...surveys,
    ...monthly,
    ...home,
    ...documents,
    ...baseItems.filter(
      (item) =>
        (!homeScope?.sandboxKey ||
          item.id !== "demo-activity-home-office-v1") &&
        item.id !== "demo-activity-surveys-v1" &&
        item.id !== "demo-activity-academy-v1",
    ),
  ];
  const initial: ReadPreferences = { version: 1, readAt: {} },
    local = useLocalDemo(persistenceKey, initial),
    preferences = sanitizeReadPreferences(local.value, items);
  const [open, setOpen] = useState(false),
    [filter, setFilter] = useState<"Todas" | NotificationKind>("Todas");
  const dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    id = useId();
  useEffect(() => {
    if (!open) return;
    const el = dialog.current,
      opener = trigger.current;
    el?.showModal();
    return () => {
      el?.close();
      opener?.focus();
    };
  }, [open]);
  const unread = items.filter(
      (i) => !notificationIsRead(i, preferences),
    ).length,
    visible = items.filter((i) => filter === "Todas" || i.kind === filter);
  const mark = (ids: string[]) =>
    local.setValue((v) => ({
      ...v,
      readAt: {
        ...v.readAt,
        ...markNotificationsRead(preferences, ids, items).readAt,
      },
    }));
  return (
    <>
      <Button
        ref={trigger}
        variant="ghost"
        size="icon"
        className="relative shrink-0 rounded-full"
        aria-label={
          local.ready
            ? `Notificações: ${unread} não lidas`
            : "Abrir notificações"
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(true)}
      >
        <Mail size={20} />
        {local.ready && unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-semibold leading-4 text-white"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Button>
      {open && (
        <dialog
          id={id}
          ref={dialog}
          aria-label="Central de notificações"
          onCancel={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          className="fixed inset-y-0 right-0 left-auto m-0 ml-auto h-dvh max-h-none w-[min(100vw,460px)] max-w-none border-0 border-l bg-card p-0 shadow-2xl backdrop:bg-black/35"
        >
          <div className="flex h-full min-h-0 flex-col">
            <header className="space-y-4 border-b px-5 pt-5 pb-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight">
                  Notificações
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Fechar notificações"
                  onClick={() => setOpen(false)}
                >
                  <X size={19} />
                </Button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p aria-live="polite" className="text-xs text-muted-foreground">
                  {local.ready
                    ? unread
                      ? `${unread} não ${unread === 1 ? "lida" : "lidas"}`
                      : "Tudo em dia"
                    : "Carregando…"}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!local.ready || !unread}
                  onClick={() => mark(items.map((i) => i.id))}
                >
                  <CheckCheck size={14} />
                  Marcar todas como lidas
                </Button>
              </div>
              <nav aria-label="Filtrar notificações" className="flex gap-2">
                {(["Todas", "Comunicados", "Atividades"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                    className={`rounded-full px-3 py-2 text-xs font-medium transition-colors ${filter === f ? "bg-orange-50 text-orange-800" : "text-muted-foreground hover:bg-muted"}`}
                  >
                    {f}
                  </button>
                ))}
              </nav>
            </header>
            <div
              className="min-h-0 flex-1 overflow-y-auto"
              aria-label="Lista de notificações"
            >
              {local.error && (
                <p
                  role="alert"
                  className="m-4 rounded-lg bg-orange-50 p-3 text-xs leading-5 text-orange-900"
                >
                  {local.error}
                </p>
              )}
              {!local.ready ? (
                <p role="status" className="p-5 text-sm text-muted-foreground">
                  Carregando notificações…
                </p>
              ) : (
                visible.map((item) => {
                  const read = notificationIsRead(item, preferences),
                    target = destinations.find(
                      (d) => d.id === item.destination,
                    );
                  return (
                    <article
                      key={item.id}
                      className={`border-b px-5 py-5 ${read ? "" : "bg-orange-50/30"}`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${read ? "bg-stone-300" : "bg-orange-500"}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-medium uppercase tracking-wide text-orange-700">
                              {item.kind}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {read ? "Lida" : "Não lida"}
                            </span>
                          </div>
                          <h3
                            className={`text-sm leading-6 ${read ? "font-medium" : "font-semibold"}`}
                          >
                            {item.title}
                          </h3>
                          <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {item.message}
                          </p>
                          <time
                            dateTime={item.createdAt}
                            className="mt-3 block text-[11px] text-muted-foreground"
                          >
                            {dateLabel(item.createdAt)}
                          </time>
                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            {target && (
                              <Link
                                href={
                                  (simulation ? "/simulacao" : "") + target.href
                                }
                                onClick={() => {
                                  mark([item.id]);
                                  setOpen(false);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-800"
                              >
                                {target.title}
                                <ArrowUpRight size={13} />
                              </Link>
                            )}
                            {!read && (
                              <button
                                type="button"
                                onClick={() => mark([item.id])}
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                                aria-label={`Marcar como lida: ${item.title}`}
                              >
                                <Check size={13} />
                                Marcar como lida
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
              {local.ready && !visible.length && (
                <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
                  <Mail size={25} className="text-stone-400" />
                  <p className="text-sm text-muted-foreground">
                    Nenhuma notificação neste filtro.
                  </p>
                </div>
              )}
            </div>
            <footer className="border-t bg-card px-5 py-3 text-[11px] leading-5 text-muted-foreground">
              Exemplos demonstrativos · leitura salva neste navegador.
              {simulation
                ? " Dados deste perfil fictício, isolados dos reais."
                : " Sem envio de mensagens reais."}
            </footer>
          </div>
        </dialog>
      )}
    </>
  );
}
