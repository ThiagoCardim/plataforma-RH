"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import type { NotificationItem } from "../notifications/model";
import { homeNotifications } from "./notifications";
import { project, type State, type Scope } from "./model";
export function useHomeNotifications(key?: string, scope?: Scope) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const shared = scope?.sandboxKey;
    const refresh = async () => {
      try {
        const next = shared ? await loadLocalDemo<State>(shared) : undefined;
        const feed = shared
          ? next && scope
            ? homeNotifications(project(next, scope), scope, new Date())
            : []
          : ((await loadLocalDemo<NotificationItem[]>(
              key + ":home-office-feed",
            )) ?? []);
        if (alive) setItems(feed);
      } catch {
        if (alive) setItems([]);
      }
    };
    void refresh();
    const changed = (e: Event) => {
      if (
        (e as CustomEvent).detail?.key === (shared ?? key + ":home-office-feed")
      )
        void refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("youcon-local-demo-saved", changed);
    const timer = setInterval(refresh, 30000);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("youcon-local-demo-saved", changed);
    };
  }, [key, scope]);
  return items;
}
