"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo } from "../local-demo/use-local-demo";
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
        const raw = await loadLocalDemo<MonthlyState>(feed.key);
        if (!raw) return;
        const s = monthlyProjection(raw, feed.scope),
          next: NotificationItem[] = [];
        for (const e of s.evaluations) {
          const p = s.people.find((p) => p.id === e.person);
          if (!p) continue;
          if (e.status === "Publicada" && p.user === feed.scope.user)
            next.push({
              id: "evaluation-published:" + e.id,
              kind: "Atividades",
              title: "Resultado de avaliação disponível",
              message: `${e.template.kind === "Comportamental" ? "Comportamental" : "Técnica"} · ${e.cycle.name}`,
              createdAt: e.releasedAt ?? e.cycle.end + "T12:00:00Z",
              destination: "performance",
            });
          else if (e.status !== "Publicada" && monthlyMayEdit(s, feed.scope, p))
            next.push({
              id: "evaluation-pending:" + e.id,
              kind: "Atividades",
              title: "Avaliação mensal pendente",
              message: `${p.name} · ${e.cycle.name}`,
              createdAt: e.cycle.start + "T12:00:00Z",
              destination: "performance",
            });
        }
        if (alive) setItems(next);
      } catch {
        if (alive) setItems([]);
      }
    };
    void refresh();
    const changed = (e: Event) => {
      if ((e as CustomEvent).detail?.key === feed.key) void refresh();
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
