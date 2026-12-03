"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import type { NotificationItem } from "../notifications/model";
export function useHomeNotifications(key?: string) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const refresh = () =>
      loadLocalDemo<NotificationItem[]>(key + ":home-office-feed")
        .then((v) => {
          if (alive) setItems(v ?? []);
        })
        .catch(() => {});
    refresh();
    const changed = (e: Event) => {
      if ((e as CustomEvent).detail?.key === key + ":home-office-feed")
        refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", changed);
    };
  }, [key]);
  return items;
}
