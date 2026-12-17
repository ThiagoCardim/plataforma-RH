"use client";
import { useEffect, useState } from "react";
import type { Scope } from "../career/model";
import {
  loadLocalDemo,
  mutateLocalDemo,
  updateLocalDemoPair,
} from "../local-demo/use-local-demo";
import {
  initialSurveys,
  normalize,
  receiptInitial,
  receiptKey,
  submit,
  type Answer,
  type Receipt,
  type SurveyData,
} from "./engine";
import type { State } from "./model";
export function useSurveys(key: string, scope: Scope, legacyKey?: string) {
  const [data, setData] = useState(() => initialSurveys(scope)),
    [receipt, setReceipt] = useState(() => receiptInitial(scope)),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const initial = initialSurveys(scope),
          raw = await loadLocalDemo<State | SurveyData>(key),
          old =
            !raw && legacyKey
              ? await loadLocalDemo<State>(legacyKey)
              : undefined;
        const next = raw
          ? normalize(raw, initial)
          : old
            ? normalize(old, initial)
            : initial;
        const own = await loadLocalDemo<Receipt>(receiptKey(key, scope));
        if (alive) {
          setData(next);
          setReceipt(own?.org === scope.org ? own : receiptInitial(scope));
          setReady(true);
        }
      } catch {
        if (alive) {
          setError(
            "Não foi possível carregar os dados locais. Verifique o armazenamento do navegador.",
          );
          setReady(false);
        }
      }
    };
    void refresh();
    const changed = (e: Event) => {
      const k = (e as CustomEvent).detail?.key;
      if (k === key || k === receiptKey(key, scope)) void refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", changed);
      window.removeEventListener("focus", refresh);
    };
  }, [key, scope, legacyKey]);
  const mutate = async (fn: (s: SurveyData) => SurveyData) => {
    if (!ready) throw Error("Aguarde o carregamento.");
    const next = await mutateLocalDemo(key, data, (raw) =>
      fn(normalize(raw, data)),
    );
    setData(next);
  };
  const send = async (id: string, a: Record<string, Answer>) => {
    if (!ready) throw Error("Aguarde o carregamento.");
    await updateLocalDemoPair(
      key,
      receiptKey(key, scope),
      data,
      receiptInitial(scope),
      (raw, own) => submit(normalize(raw, data), own, scope, id, a),
    );
  };
  return { data, receipt, ready, error, mutate, send };
}
