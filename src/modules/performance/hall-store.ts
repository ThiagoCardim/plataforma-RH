"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { admin, type Scope } from "../career/model";
import { initialRegistry, type Registry } from "../people/registry";
import { loadLocalDemo, mutateLocalDemo } from "../local-demo/use-local-demo";
import { ensureSeason, type PerformanceState } from "./model";
import type { MonthlyContext } from "./monthly-store";
import { prepareHall, hallPublic, type HallState } from "./hall-model";
export function useHall(
  initial: PerformanceState,
  scope: Scope,
  context: MonthlyContext,
) {
  const key = `hall-reform-v1:${context.sharedKey ?? scope.key}`;
  const [state, set] = useState<HallState>(
      admin(scope) ? initial : hallPublic(initial, scope),
    ),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const sequence = useRef(0),
    busy = useRef(false),
    alive = useRef(true);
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
        loadLocalDemo<HallState>(key),
        registry(),
      ]);
      const next = prepareHall(
        ensureSeason(saved ?? initial),
        r,
        scope,
        !!context.sharedKey,
      );
      if (alive.current && n === sequence.current) {
        set(admin(scope) ? next : hallPublic(next, scope));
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
        const legacy = await loadLocalDemo<HallState>(
          `${admin(scope) ? "performance-hall-v1" : "published-hall-v1"}:${scope.key}`,
        );
        await mutateLocalDemo<HallState>(key, legacy ?? initial, (s) =>
          s.hallImports?.includes(scope.key)
            ? s
            : {
                ...s,
                hallImports: [...(s.hallImports ?? []), scope.key],
                categories:
                  admin(scope) && legacy
                    ? [
                        ...legacy.categories,
                        ...s.categories.filter(
                          (c) => !legacy.categories.some((x) => x.id === c.id),
                        ),
                      ]
                    : s.categories,
                campaigns:
                  admin(scope) && legacy
                    ? [
                        ...legacy.campaigns,
                        ...s.campaigns.filter(
                          (c) => !legacy.campaigns.some((x) => x.id === c.id),
                        ),
                      ]
                    : s.campaigns,
                awards: [
                  ...s.awards,
                  ...(legacy ?? initial).awards.filter(
                    (a) =>
                      !s.awards.some((x) => x.id === a.id) &&
                      !s.hallDeleted?.includes(a.id),
                  ),
                ],
                people: [
                  ...s.people,
                  ...(legacy ?? initial).people.filter(
                    (p) => !s.people.some((x) => x.id === p.id),
                  ),
                ],
              },
        );
        const r = await registry();
        await mutateLocalDemo<HallState>(key, initial, (s) =>
          prepareHall(ensureSeason(s), r, scope, !!context.sharedKey),
        );
        await refresh();
      } catch (e) {
        if (alive.current) setError((e as Error).message);
      }
    })();
    const listener = () => void refresh();
    window.addEventListener("youcon-local-demo-saved", listener);
    window.addEventListener("focus", listener);
    return () => {
      alive.current = false;
      window.removeEventListener("youcon-local-demo-saved", listener);
      window.removeEventListener("focus", listener);
    };
  }, [key, initial, scope, refresh, registry, context.sharedKey]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  async function act(
    fn: (s: HallState) => HallState,
    message = "Alteração salva.",
  ) {
    if (busy.current) return false;
    busy.current = true;
    try {
      if (!admin(scope)) throw Error("Gestão restrita ao RH e Diretoria.");
      const r = await registry();
      await mutateLocalDemo<HallState>(key, initial, (s) =>
        fn(prepareHall(ensureSeason(s), r, scope, !!context.sharedKey)),
      );
      setError("");
      setNotice(message);
      await refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      busy.current = false;
    }
  }
  return { state, ready, act, error, notice };
}
