"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadLocalDemo, mutateLocalDemo } from "../local-demo/use-local-demo";
import { initialRegistry, type Registry } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import type { Scope } from "../career/model";
import {
  monthlyProjection,
  prepareMonthly,
  materializeGoals,
  type MonthlyState,
} from "./monthly-model";
export type MonthlyContext = { people: DocumentsContext; sharedKey?: string };
export function monthlyStorageKey(scope: Scope, context: MonthlyContext) {
  return context.sharedKey ?? `performance-hall-v1:${scope.key}`;
}
function mergePrior(
  s: MonthlyState,
  legacy: MonthlyState | undefined,
  scope: Scope,
): MonthlyState {
  if (s.importedMonthlyKeys?.includes(scope.key)) return s;
  if (!legacy || legacy.org !== scope.org)
    return {
      ...s,
      importedMonthlyKeys: [...(s.importedMonthlyKeys ?? []), scope.key],
    };
  const merge = <T extends { id: string }>(a: T[], b: T[]) => [
    ...a,
    ...b.filter((x) => !a.some((y) => y.id === x.id)),
  ];
  return {
    ...s,
    people: merge(s.people, legacy.people),
    areas: merge(s.areas, legacy.areas),
    templates: merge(s.templates, legacy.templates),
    cycles: merge(s.cycles, legacy.cycles),
    evaluations: merge(s.evaluations, legacy.evaluations),
    leaderGoals: merge(s.leaderGoals ?? [], legacy.leaderGoals ?? []),
    leaderPhotos: { ...legacy.leaderPhotos, ...s.leaderPhotos },
    responsibilities: merge(s.responsibilities, legacy.responsibilities),
    occurrences: merge(s.occurrences, legacy.occurrences),
    diary: merge(s.diary, legacy.diary),
    importedMonthlyKeys: [...(s.importedMonthlyKeys ?? []), scope.key],
  };
}
export function useMonthly(
  initial: MonthlyState,
  scope: Scope,
  context: MonthlyContext,
) {
  const [state, setState] = useState(() => monthlyProjection(initial, scope)),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const alive = useRef(true),
    pending = useRef(false),
    sequence = useRef(0);
  const key = monthlyStorageKey(scope, context);
  const registry = useCallback(
    async () =>
      (await loadLocalDemo<Registry>(context.people.storageKey)) ??
      initialRegistry(scope.org),
    [context.people.storageKey, scope.org],
  );
  const refresh = useCallback(async () => {
    const n = ++sequence.current;
    try {
      const [saved, r] = await Promise.all([
        loadLocalDemo<MonthlyState>(key),
        registry(),
      ]);
      let next = prepareMonthly(
        saved ?? initial,
        r,
        scope,
        !!context.sharedKey,
      );
      if (
        saved &&
        (next.evaluations.length !== saved.evaluations.length ||
          next.goalResults?.length !== saved.goalResults?.length ||
          JSON.stringify(next.publicSectorMonths) !==
            JSON.stringify(saved.publicSectorMonths))
      )
        next = await mutateLocalDemo<MonthlyState>(key, initial, (s) =>
          prepareMonthly(s, r, scope, !!context.sharedKey),
        );
      if (alive.current && n === sequence.current) {
        setState(monthlyProjection(next, scope));
        setReady(true);
      }
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    }
  }, [key, registry, initial, scope, context.sharedKey]);
  useEffect(() => {
    alive.current = true;
    (async () => {
      try {
        const r = await registry(),
          legacy = context.sharedKey
            ? await loadLocalDemo<MonthlyState>(
                `performance-hall-v1:${scope.key}`,
              )
            : undefined;
        await mutateLocalDemo<MonthlyState>(key, legacy ?? initial, (s) =>
          prepareMonthly(
            mergePrior(s, legacy, scope),
            r,
            scope,
            !!context.sharedKey,
          ),
        );
        await refresh();
      } catch (e) {
        if (alive.current) setError((e as Error).message);
      }
    })();
    const changed = (e: Event) => {
      if (
        [key, context.people.storageKey].includes(
          (e as CustomEvent).detail?.key,
        )
      )
        void refresh();
    };
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    window.addEventListener("youcon-local-demo-saved", changed);
    return () => {
      alive.current = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("youcon-local-demo-saved", changed);
    };
  }, [
    key,
    registry,
    scope,
    initial,
    context.sharedKey,
    context.people.storageKey,
    refresh,
  ]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  async function act(
    fn: (s: MonthlyState) => MonthlyState,
    message = "Alteração salva.",
  ) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    try {
      const r = await registry();
      const next = await mutateLocalDemo<MonthlyState>(key, initial, (s) =>
        prepareMonthly(
          materializeGoals(
            fn(prepareMonthly(s, r, scope, !!context.sharedKey)),
          ),
          r,
          scope,
          !!context.sharedKey,
        ),
      );
      if (alive.current) {
        setState(monthlyProjection(next, scope));
        setError("");
        setNotice(message);
      }
      return true;
    } catch (e) {
      if (alive.current) setError((e as Error).message);
      return false;
    } finally {
      pending.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return { state, ready, error, notice, busy, act };
}
