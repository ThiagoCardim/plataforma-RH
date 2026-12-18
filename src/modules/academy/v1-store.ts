"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo, mutateLocalDemo } from "../local-demo/use-local-demo";
import type { Scope } from "../career/model";
import type { DocumentsContext } from "../people/document-scope";
import type { Registry } from "../people/registry";
import type { AcademyState } from "./model";
import {
  upgrade,
  projected,
  ranking,
  syncDirectory,
  type V1State,
} from "./v1-model";
export function useAcademyV1(
  initial: AcademyState,
  scope: Scope,
  sharedKey?: string,
  peopleContext?: DocumentsContext,
) {
  const key = sharedKey ?? `academy-v1:${scope.key}`,
    [source, setSource] = useState(() => upgrade(initial, scope)),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const saved = await loadLocalDemo<AcademyState>(key),
          registry = peopleContext
            ? await loadLocalDemo<Registry>(peopleContext.storageKey)
            : undefined;
        let next = upgrade(saved ?? initial, scope);
        if (registry) next = syncDirectory(next, scope, registry);
        if (alive) {
          setSource(next);
          setReady(true);
        }
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    };
    void refresh();
    const changed = (e: Event) => {
      const k = (e as CustomEvent).detail?.key;
      if (k === key || k === peopleContext?.storageKey) void refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", changed);
      window.removeEventListener("focus", refresh);
    };
  }, [key, initial, scope, peopleContext]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);
  async function act(
    fn: (s: V1State) => V1State,
    message = "Alteração salva neste navegador.",
  ) {
    if (!ready) return false;
    setError("");
    try {
      const next = await mutateLocalDemo<AcademyState>(key, source, (raw) =>
        fn(upgrade(raw, scope)),
      );
      setSource(next as V1State);
      setNotice(message);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  return {
    state: projected(source, scope),
    ready,
    error,
    notice,
    act,
    key,
    rank: (period: string) => ranking(source, period),
    periods: [...new Set(source.ledger.map((x) => x.at.slice(0, 7)))]
      .sort()
      .reverse(),
    clear: () => setError(""),
  };
}
