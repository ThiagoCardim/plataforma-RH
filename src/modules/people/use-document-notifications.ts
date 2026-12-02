"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import type { NotificationItem } from "../notifications/model";
import type { Registry } from "./registry";
import type { DocumentsContext } from "./document-scope";
import {
  documentNotifications,
  documentsEvent,
} from "./document-notifications";
import { upgradeDocuments } from "./document-model";
export function useDocumentNotifications(scope?: DocumentsContext) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  useEffect(() => {
    if (!scope) return;
    let alive = true,
      changed = false;
    const refresh = (e: Event) => {
      const detail = (
        e as CustomEvent<{ key: string; items: NotificationItem[] }>
      ).detail;
      if (detail?.key === scope.storageKey) {
        changed = true;
        setItems(detail.items);
      }
    };
    window.addEventListener(documentsEvent, refresh);
    loadLocalDemo<Registry>(scope.storageKey)
      .then((v) => {
        if (alive && !changed && v)
          setItems(documentNotifications(upgradeDocuments(v), scope));
      })
      .catch(() => {});
    return () => {
      alive = false;
      window.removeEventListener(documentsEvent, refresh);
    };
  }, [scope]);
  return items;
}
