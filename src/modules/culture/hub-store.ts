"use client";
import { useEffect, useState } from "react";
import type { Scope } from "../career/model";
import type { DocumentsContext } from "../people/document-scope";
import type { Registry } from "../people/registry";
import { loadLocalDemo, mutateLocalDemo } from "../local-demo/use-local-demo";
import type { CultureState } from "./model";
import { initialHub, projection, syncDirectory, type Hub } from "./hub-model";
export function useCultureHub(
  scope: Scope,
  context: DocumentsContext,
  sharedKey?: string,
) {
  const key = sharedKey ?? `culture-hub-v1:${scope.key}`;
  const [source, setSource] = useState(() => initialHub(scope)),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        let saved = await loadLocalDemo<Hub>(key);
        if (!saved) {
          const legacy = await loadLocalDemo<CultureState>(
            `culture-v1:${scope.key}`,
          );
          saved = initialHub(scope, legacy);
        }
        const registry = await loadLocalDemo<Registry>(context.storageKey);
        if (registry) saved = syncDirectory(saved, registry);
        if (active) {
          setSource(saved);
          setReady(true);
        }
      } catch {
        if (active)
          setError(
            "Não foi possível abrir o armazenamento local. Verifique o acesso do navegador e tente novamente.",
          );
      }
    }
    void refresh();
    const changed = (e: Event) => {
      const k = (e as CustomEvent).detail?.key;
      if (k === key || k === context.storageKey) void refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("youcon-local-demo-saved", changed);
      window.removeEventListener("focus", refresh);
    };
  }, [key, scope, context]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  async function act(
    fn: (s: Hub) => Hub,
    message = "Alteração salva neste navegador.",
  ) {
    if (!ready) return false;
    setError("");
    try {
      const registry = await loadLocalDemo<Registry>(context.storageKey);
      const next = await mutateLocalDemo<Hub>(key, source, (raw) =>
        fn(registry ? syncDirectory(raw, registry) : raw),
      );
      setSource(next);
      setNotice(message);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  return {
    state: projection(source, scope),
    ready,
    error,
    notice,
    act,
    clear: () => setError(""),
  };
}
