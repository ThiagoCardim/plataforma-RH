"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import { periodLabel } from "@/components/ui/period-select";
import { publishedAwards, type HallState } from "./hall-model";
import type { Scope } from "../career/model";
import type { NotificationItem } from "../notifications/model";
import {
  monthlyProjection,
  monthlyMayEdit,
  type MonthlyState,
} from "./monthly-model";
export function useMonthlyNotifications(feed?: { key: string; scope: Scope }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  useEffect(() => {
    if (!feed) return;
    let alive = true;
    const refresh = async () => {
      try {
        const hallKey = `hall-reform-v1:${feed.key.startsWith("performance-hall-v1:") ? feed.key.slice("performance-hall-v1:".length) : feed.key}`;
        const [raw, hall] = await Promise.all([
          loadLocalDemo<MonthlyState>(feed.key),
          loadLocalDemo<HallState>(hallKey),
        ]);
        const s = raw ? monthlyProjection(raw, feed.scope) : undefined,
          next: NotificationItem[] = [];
        for (const e of s?.evaluations ?? []) {
          const p = s!.people.find((p) => p.id === e.person);
          if (!p) continue;
          if (e.status === "Publicada" && p.user === feed.scope.user)
            next.push({
              id: "evaluation-published:" + e.id,
              kind: "Atividades",
              title:
                p.contract === "PJ"
                  ? "Qualidade das Entregas disponível"
                  : "Resultado de avaliação disponível",
              message: `${p.contract === "PJ" ? "Qualidade das Entregas" : e.template.kind === "Comportamental" ? "Comportamental" : "Técnica"} · ${periodLabel(e.cycle.start.slice(0, 7))}`,
              createdAt: e.releasedAt ?? e.cycle.end + "T12:00:00Z",
              destination: "performance",
            });
          else if (
            e.status !== "Publicada" &&
            monthlyMayEdit(s!, feed.scope, p)
          )
            next.push({
              id: "evaluation-pending:" + e.id,
              kind: "Atividades",
              title: "Avaliação mensal pendente",
              message: `${p.name} · ${periodLabel(e.cycle.start.slice(0, 7))}`,
              createdAt: e.cycle.start + "T12:00:00Z",
              destination: "performance",
            });
        }
        if (hall && hall.org === feed.scope.org) {
          const own = hall.people.find(
            (p) => p.user === feed.scope.user && p.org === feed.scope.org,
          );
          for (const a of publishedAwards(hall).filter(
            (a) => a.person === own?.id,
          ))
            next.push({
              id: `hall-published:${a.id}`,
              kind: "Atividades",
              title: "Você recebeu um reconhecimento",
              message: `${a.category.name} · ${periodLabel(a.month)}`,
              createdAt: a.publishedAt ?? `${a.month}-01T12:00:00Z`,
              destination: "hall",
            });
        }
        if (alive) setItems(next);
      } catch {
        if (alive) setItems([]);
      }
    };
    void refresh();
    const changed = (e: Event) => {
      const key = (e as CustomEvent).detail?.key;
      const hallKey = `hall-reform-v1:${feed.key.startsWith("performance-hall-v1:") ? feed.key.slice("performance-hall-v1:".length) : feed.key}`;
      if (key === feed.key || key === hallKey) void refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", changed);
      window.removeEventListener("focus", refresh);
    };
  }, [feed]);
  return items;
}
