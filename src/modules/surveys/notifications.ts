"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import { admin, dateNow, type Scope } from "../career/model";
import type { NotificationItem } from "../notifications/model";
import {
  available,
  initialSurveys,
  localSurveyKey,
  receiptKey,
  type SurveyData,
  type Receipt,
} from "./engine";
export type SurveyFeed = { key: string; scope: Scope };
export function feedFromPerformance(feed?: SurveyFeed): SurveyFeed | undefined {
  if (!feed) return;
  return {
    scope: feed.scope,
    key: feed.key.startsWith("performance-monthly-v1:")
      ? `internal-surveys-v2:${feed.key.slice("performance-monthly-v1:".length)}`
      : localSurveyKey(feed.scope),
  };
}
export function useSurveyNotifications(feed?: SurveyFeed) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const serialized = JSON.stringify(feed);
  useEffect(() => {
    const feed: SurveyFeed | undefined = serialized
      ? JSON.parse(serialized)
      : undefined;
    if (!feed) return;
    let alive = true;
    const refresh = async () => {
      try {
        const raw = await loadLocalDemo<SurveyData>(feed.key),
          s = raw?.org === feed.scope.org ? raw : initialSurveys(feed.scope),
          own = await loadLocalDemo<Receipt>(receiptKey(feed.key, feed.scope));
        const next = s.records
          .filter(
            (r) =>
              available(r, feed.scope) && !own?.participated.includes(r.id),
          )
          .map((r) => ({
            id: `survey-invitation:${r.id}`,
            kind: "Atividades" as const,
            title:
              r.type === "Pesquisa de Parceria (PJ)"
                ? "Pesquisa de parceria disponível"
                : "Sua voz importa: pesquisa disponível",
            message: `${r.title} · até ${new Date(r.deadline + "T12:00:00Z").toLocaleDateString("pt-BR")}`,
            createdAt: (r.opening ?? dateNow()) + "T12:00:00Z",
            destination: "surveys",
          }));
        for (const r of s.records.filter(
          (r) =>
            available(r, feed.scope) &&
            r.reminders &&
            !own?.participated.includes(r.id) &&
            r.deadline <=
              new Date(Date.parse(dateNow() + "T12:00:00Z") + 3 * 86400000)
                .toISOString()
                .slice(0, 10),
        ))
          next.push({
            id: `survey-reminder:${r.id}:${dateNow()}`,
            kind: "Atividades",
            title: "Lembrete: sua pesquisa está disponível",
            message: `Participe de ${r.title} até ${new Date(r.deadline + "T12:00:00Z").toLocaleDateString("pt-BR")}.`,
            createdAt: dateNow() + "T12:00:00Z",
            destination: "surveys",
          });
        if (
          admin(feed.scope) &&
          s.records.some(
            (r) => r.kind === "Pesquisa" && r.status === "Planejada",
          )
        )
          next.push({
            id: "survey-planned-review",
            kind: "Atividades",
            title: "Aplicações planejadas para revisar",
            message:
              "Confira as datas e autorize manualmente a publicação das próximas pesquisas.",
            createdAt: dateNow() + "T12:00:00Z",
            destination: "surveys",
          });
        if (alive) setItems(next);
      } catch {
        if (alive) setItems([]);
      }
    };
    void refresh();
    const changed = (e: Event) => {
      const k = (e as CustomEvent).detail?.key;
      if (k === feed.key || k === receiptKey(feed.key, feed.scope))
        void refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", changed);
      window.removeEventListener("focus", refresh);
    };
  }, [serialized]);
  return items;
}
