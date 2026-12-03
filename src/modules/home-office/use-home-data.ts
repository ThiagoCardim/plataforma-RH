"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadLocalDemo, mutateLocalDemo } from "../local-demo/use-local-demo";
import { initialRegistry, type Registry } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import { homePeople } from "./directory";
import { initializeHome, project, type Scope, type State } from "./model";
function mergePrior(s: State, prior: State | undefined, scope: Scope): State {
  if (!scope.sandboxKey || s.importedKeys?.includes(scope.key)) return s;
  const exceptions = [...s.exceptions],
    reports = [...s.reports];
  if (prior?.org === scope.org) {
    const personId = (id: string) =>
      id.startsWith("own-demo-") ? (scope.personId ?? id) : id;
    for (const e of prior.exceptions) {
      if (
        /^(home-v3-|demo-request-)/.test(e.id) ||
        e.by === "fictional-employee" ||
        exceptions.some((x) => x.id === e.id)
      )
        continue;
      const person = personId(e.person);
      if (!s.people.some((p) => p.id === person)) continue;
      // A manually-created request takes precedence over an untouched example only.
      const collision = exceptions.findIndex(
        (x) => x.person === person && x.date === e.date,
      );
      if (collision >= 0) {
        if (!exceptions[collision].id.startsWith("home-v3-")) continue;
        const seed = exceptions.splice(collision, 1)[0];
        const index = reports.findIndex(
          (r) => r.occurrence.sourceId === seed.id,
        );
        if (index >= 0) reports.splice(index, 1);
      }
      exceptions.push({ ...e, person, by: `demo-account:${person}` });
      const r = prior.reports.find((r) => r.occurrence.sourceId === e.id);
      if (r && !reports.some((x) => x.id === `${person}@${e.date}`))
        reports.push({
          ...r,
          id: `${person}@${e.date}`,
          occurrence: { ...r.occurrence, person },
          original: r.original
            ? { ...r.original, by: `demo-account:${person}` }
            : undefined,
        });
    }
  }
  return {
    ...s,
    exceptions,
    reports,
    importedKeys: [...(s.importedKeys ?? []), scope.key],
  };
}
export function useHomeData(
  initial: State,
  scope: Scope,
  context: DocumentsContext,
) {
  const [data, setData] = useState<{ state: State; sectors: string[] } | null>(
      null,
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const alive = useRef(true),
    pending = useRef(false),
    request = useRef(0);
  const storageKey = scope.sandboxKey ?? scope.key;
  const directory = useCallback(async () => {
    const registry =
      (await loadLocalDemo<Registry>(context.storageKey)) ??
      initialRegistry(scope.org);
    return {
      people: homePeople(registry, context, scope),
      sectors: registry.settings.sectors
        .filter((s) => s.active)
        .map((s) => s.name),
    };
  }, [context, scope]);
  const reconcile = useCallback(
    (saved: State, people: State["people"]) => {
      const s = initializeHome(saved, initial, scope, !!scope.sandboxKey);
      const merged = {
        ...s,
        people: [
          ...people,
          ...s.people
            .filter((p) => !people.some((x) => x.id === p.id))
            .map((p) => ({ ...p, archived: true })),
        ],
      };
      return scope.sandboxKey ? merged : project(merged, scope);
    },
    [initial, scope],
  );
  const refresh = useCallback(async () => {
    const n = ++request.current;
    try {
      const [saved, d] = await Promise.all([
        loadLocalDemo<State>(storageKey),
        directory(),
      ]);
      const s = reconcile(saved ?? initial, d.people);
      if (alive.current && n === request.current)
        setData({ state: project(s, scope), sectors: d.sectors });
    } catch {
      if (alive.current)
        setError("Não foi possível abrir os dados locais de Home Office.");
    }
  }, [storageKey, directory, reconcile, initial, scope]);
  useEffect(() => {
    alive.current = true;
    let cancelled = false;
    (async () => {
      try {
        const [d, prior] = await Promise.all([
          directory(),
          scope.sandboxKey
            ? loadLocalDemo<State>(scope.key)
            : Promise.resolve(undefined),
        ]);
        if (cancelled) return;
        await mutateLocalDemo(storageKey, initial, (s) =>
          mergePrior(reconcile(s, d.people), prior, scope),
        );
        if (!cancelled) await refresh();
      } catch {
        if (!cancelled)
          setError("Não foi possível salvar a demonstração neste navegador.");
      }
    })();
    const changed = (e: Event) => {
      if (
        [storageKey, context.storageKey].includes(
          (e as CustomEvent).detail?.key,
        )
      )
        void refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("youcon-local-demo-saved", changed);
    const timer = setInterval(refresh, 30000);
    return () => {
      cancelled = true;
      alive.current = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("youcon-local-demo-saved", changed);
      clearInterval(timer);
    };
  }, [
    storageKey,
    context.storageKey,
    directory,
    initial,
    reconcile,
    refresh,
    scope,
  ]);
  const commit = async (fn: (s: State) => State) => {
    if (pending.current) throw Error("Aguarde a conclusão da ação anterior.");
    pending.current = true;
    setBusy(true);
    try {
      const d = await directory();
      const next = await mutateLocalDemo(storageKey, initial, (s) =>
        fn(reconcile(s, d.people)),
      );
      if (alive.current) {
        setData({ state: project(next, scope), sectors: d.sectors });
        setError("");
      }
    } finally {
      pending.current = false;
      if (alive.current) setBusy(false);
    }
  };
  return {
    value: data?.state ?? project(initial, scope),
    sectors: data?.sectors ?? [],
    ready: !!data,
    error,
    busy,
    commit,
  };
}
