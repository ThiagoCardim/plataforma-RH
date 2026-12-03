"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Route, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { Modal } from "../onboarding/components";
import { initialRegistry, type Registry, current } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import {
  loadLocalDemo,
  updateLocalDemoPair,
} from "../local-demo/use-local-demo";
import { DirectorPipeline } from "./director-pipeline";
import { admin, type Scope } from "./model";
import {
  type Plan,
  type Level,
  type SalaryRange,
  planKey,
  demoPlan,
  initializePlan,
  publicPlan,
  saveLevel,
  saveRange,
} from "./path-model";
import { LevelSalary } from "./level-salary";
import { CareerOverview, AscendingPath } from "./path-visuals";
import { LevelForm, LevelContent, RangeForm } from "./path-forms";
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
type Dialog =
  | { kind: "level"; value: Level; editing: boolean }
  | { kind: "range"; value: SalaryRange }
  | { kind: "delete-level"; value: Level }
  | { kind: "delete-range"; id: string }
  | null;
export function CareerWorkspace({
  scope,
  peopleContext,
}: {
  scope: Scope;
  peopleContext: DocumentsContext;
}) {
  const management = admin(scope),
    key = planKey(scope);
  const [data, setData] = useState<{
      registry: Registry;
      plan: Plan;
      ownLevel?: string;
    } | null>(null),
    [loadingError, setLoadingError] = useState("");
  const [tab, setTab] = useState("Visão Geral"),
    [path, setPath] = useState<Level["path"]>("technical"),
    [sectorId, setSector] = useState(""),
    [requestedSector, setRequestedSector] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const version = useRef(0),
    alive = useRef(true);
  const reload = useCallback(async () => {
    const request = ++version.current;
    try {
      const [saved, storedRegistry] = await Promise.all([
        loadLocalDemo<Plan>(key),
        loadLocalDemo<Registry>(peopleContext.storageKey),
      ]);
      const registry = storedRegistry ?? initialRegistry(peopleContext.org);
      let plan = initializePlan(
        saved ?? demoPlan(registry, scope.org, management),
        registry,
      );
      if (!management) plan = publicPlan(plan);
      else if (!scope.director) plan = { ...plan, evolutions: [] };
      if (alive.current && request === version.current) {
        setData({
          registry: management
            ? registry
            : { ...registry, people: [], settingsHistory: [] },
          plan,
          ownLevel:
            peopleContext.mode === "self"
              ? registry.people
                  .find((p) => p.id === peopleContext.ownPersonId)
                  ?.engagements.find(
                    (e) =>
                      e.start <=
                        new Date().toLocaleDateString("en-CA", {
                          timeZone: "America/Sao_Paulo",
                        }) &&
                      (!e.end ||
                        e.end >=
                          new Date().toLocaleDateString("en-CA", {
                            timeZone: "America/Sao_Paulo",
                          })),
                  )?.terms.careerLevelId
              : undefined,
        });
        setLoadingError("");
      }
    } catch {
      if (alive.current)
        setLoadingError(
          "Não foi possível abrir os dados locais. Recarregue a página para tentar novamente.",
        );
    }
  }, [
    key,
    peopleContext.storageKey,
    peopleContext.org,
    scope.org,
    management,
    scope.director,
    peopleContext.ownPersonId,
    peopleContext.mode,
  ]);
  useEffect(() => {
    alive.current = true;
    void Promise.resolve().then(reload);
    const changed = (e: Event) => {
      if (
        [key, peopleContext.storageKey].includes((e as CustomEvent).detail?.key)
      )
        void reload();
    };
    window.addEventListener("focus", reload);
    window.addEventListener("youcon-local-demo-saved", changed);
    return () => {
      alive.current = false;
      window.removeEventListener("focus", reload);
      window.removeEventListener("youcon-local-demo-saved", changed);
    };
  }, [reload, key, peopleContext.storageKey]);
  async function persist(
    mutation: (plan: Plan, registry: Registry) => [Plan, Registry],
    message: string,
  ) {
    if (!data || !management || peopleContext.org !== scope.org)
      throw Error("Ação indisponível neste perfil.");
    setBusy(true);
    setError("");
    try {
      await updateLocalDemoPair(
        key,
        peopleContext.storageKey,
        data.plan,
        data.registry,
        (p, r) => mutation(initializePlan(p, r), r),
      );
      await reload();
      setNotice(message);
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  const run = (
    mutation: (plan: Plan, registry: Registry) => [Plan, Registry],
    message: string,
  ) => {
    void persist(mutation, message).catch(() => {});
  };
  function open(value: Dialog) {
    setDialog(value);
    setError("");
    setNotice("");
  }
  if (!data)
    return (
      <div
        role={loadingError ? "alert" : "status"}
        className="rounded-xl border bg-card p-6 text-sm"
      >
        {loadingError || "Carregando Plano de Carreira…"}
      </div>
    );
  const { registry, plan } = data;
  const sectors = registry.settings.sectors.filter((s) => s.active);
  const activeSector =
    sectors.find((s) => s.id === sectorId) ??
    (!requestedSector ? sectors[0] : undefined);
  const levels = plan.levels.filter(
    (l) => !l.archived && (management || l.published),
  );
  const trackLevels = levels.filter(
    (l) =>
      l.path === path &&
      (path === "leadership" || l.sectorId === activeSector?.id),
  );
  const tabs = management
    ? [
        "Visão Geral",
        "Trilhas de Carreira",
        ...(scope.director ? ["Evoluções e Reajustes"] : []),
      ]
    : ["Visão Geral", "Trilhas de Carreira"];
  function explore(name: string) {
    setPath(name === "Liderança" ? "leadership" : "technical");
    const source = sectors.find((s) => normalize(s.name) === normalize(name));
    setSector(source?.id ?? "");
    setRequestedSector(name === "Liderança" ? "" : source ? "" : name);
    setTab("Trilhas de Carreira");
    setNotice("");
    setError("");
  }
  function newLevel() {
    const level: Level = {
      id: crypto.randomUUID(),
      sectorId: path === "leadership" ? null : (activeSector?.id ?? null),
      path,
      name: "",
      order: Math.max(-1, ...trackLevels.map((l) => l.order)) + 1,
      intern: false,
      description: "",
      responsibilities: "",
      competencies: "",
      autonomy: "",
      complexity: "",
      development: "",
      published: false,
    };
    open({ kind: "level", value: level, editing: true });
  }
  function move(level: Level, direction: -1 | 1) {
    run((p, r) => {
      const group = p.levels
        .filter(
          (l) =>
            !l.archived &&
            l.path === level.path &&
            l.sectorId === level.sectorId,
        )
        .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
      const i = group.findIndex((l) => l.id === level.id),
        j = i + direction;
      if (j < 0 || j >= group.length) return [p, r];
      [group[i], group[j]] = [group[j], group[i]];
      const order = new Map(group.map((l, i) => [l.id, i]));
      return [
        {
          ...p,
          levels: p.levels.map((l) =>
            order.has(l.id) ? { ...l, order: order.get(l.id)! } : l,
          ),
        },
        r,
      ];
    }, "Ordem dos níveis atualizada.");
  }
  return (
    <div data-career-workspace className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Plano de Carreira
        </h1>
        <span className="text-[11px] text-muted-foreground">
          Demonstração local · Dados fictícios neste navegador
        </span>
      </header>
      <nav
        aria-label="Abas do Plano de Carreira"
        className="flex gap-1 overflow-x-auto border-b pb-1"
      >
        {tabs.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "secondary" : "ghost"}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              setError("");
              setNotice("");
            }}
          >
            {t}
          </Button>
        ))}
      </nav>
      {loadingError && (
        <p role="alert" className="text-sm text-destructive">
          {loadingError}
        </p>
      )}
      {!dialog && error && (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {tab === "Visão Geral" && (
        <CareerOverview
          explore={explore}
          openPath={(selected) => {
            setPath(selected);
            setRequestedSector("");
            setTab("Trilhas de Carreira");
            setError("");
            setNotice("");
          }}
        />
      )}
      {tab === "Trilhas de Carreira" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(
                [
                  { id: "technical", name: "Carreira técnica", icon: Route },
                  {
                    id: "leadership",
                    name: "Carreira de liderança",
                    icon: Users,
                  },
                ] as const
              ).map(({ id, name, icon: Icon }) => (
                <Button
                  key={id}
                  size="sm"
                  variant={path === id ? "default" : "outline"}
                  aria-pressed={path === id}
                  onClick={() => {
                    setPath(id);
                    setRequestedSector("");
                  }}
                >
                  <Icon />
                  {name}
                </Button>
              ))}
            </div>
            {path === "technical" && (
              <label className="flex items-center gap-2 text-sm">
                Setor
                <Select
                  aria-label="Setor da trilha"
                  className="h-10 min-w-52 pr-9"
                  value={activeSector?.id ?? ""}
                  onChange={(e) => {
                    setSector(e.target.value);
                    setRequestedSector("");
                  }}
                >
                  {!activeSector && <option value="">Selecionar setor</option>}
                  {sectors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {path === "leadership"
                ? "Liderança"
                : (activeSector?.name ?? requestedSector)}
            </h2>
          </div>
          {path === "technical" && !activeSector ? (
            <section className="rounded-xl border border-dashed bg-card p-6">
              <h3 className="font-semibold">
                {requestedSector || "Setor"} ainda não está cadastrado
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Os setores desta página são os mesmos de Colaboradores.
              </p>
              {management && (
                <Button asChild className="mt-3" size="sm" variant="outline">
                  <Link href="/gente-gestao/pessoas">
                    Abrir Colaboradores
                    <ArrowUpRight />
                  </Link>
                </Button>
              )}
            </section>
          ) : (
            <AscendingPath
              levels={trackLevels}
              currentLevel={data.ownLevel}
              management={management}
              select={(value) => open({ kind: "level", value, editing: false })}
              edit={(value) => open({ kind: "level", value, editing: true })}
              move={move}
              remove={(value) => open({ kind: "delete-level", value })}
              newLevel={newLevel}
            />
          )}
        </>
      )}
      {scope.director && tab === "Evoluções e Reajustes" && (
        <DirectorPipeline
          scope={scope}
          peopleContext={peopleContext}
          registry={registry}
          plan={plan}
          refresh={reload}
        />
      )}
      {dialog?.kind === "level" && (
        <Modal
          title={`${dialog.editing ? "Editar" : "Conhecer"} nível · ${dialog.value.name || "Novo nível"}`}
          close={() => setDialog(null)}
        >
          {dialog.editing && management ? (
            <LevelForm
              initial={dialog.value}
              cancel={() => setDialog(null)}
              save={async (value) => {
                await persist(
                  (p, r) => [saveLevel(p, r, scope, value), r],
                  "Nível salvo.",
                );
                setDialog(null);
              }}
            />
          ) : (
            <>
              <LevelContent level={dialog.value} />
              {management && (
                <LevelSalary
                  level={dialog.value}
                  plan={plan}
                  registry={registry}
                  save={async (value) => {
                    await persist(
                      (p, r) => [saveRange(p, r, scope, value), r],
                      "Faixa salva.",
                    );
                  }}
                  remove={async (id) => {
                    await persist(
                      (p, r) => [
                        { ...p, ranges: p.ranges.filter((x) => x.id !== id) },
                        r,
                      ],
                      "Faixa excluída.",
                    );
                  }}
                />
              )}
              {management && (
                <Button
                  className="mt-4"
                  size="sm"
                  variant="outline"
                  onClick={() => open({ ...dialog, editing: true })}
                >
                  Editar nível
                </Button>
              )}
            </>
          )}
        </Modal>
      )}
      {dialog?.kind === "range" && management && (
        <Modal
          title={`${plan.levels.find((l) => l.id === dialog.value.levelId)?.intern ? "Bolsa-auxílio" : "Faixa de remuneração"}`}
          close={() => setDialog(null)}
        >
          <RangeForm
            initial={dialog.value}
            registry={registry}
            plan={plan}
            save={async (value) => {
              await persist(
                (p, r) => [saveRange(p, r, scope, value), r],
                "Faixa salva.",
              );
              setDialog(null);
            }}
          />
        </Modal>
      )}
      {dialog?.kind === "delete-level" && management && (
        <Modal title="Excluir este nível?" close={() => setDialog(null)}>
          <p className="mb-3 text-sm">
            Níveis associados a faixas ou colaboradores devem ser preservados.
          </p>
          {error && <p role="alert">{error}</p>}
          <Button
            size="sm"
            disabled={busy}
            onClick={() => {
              void persist((p, r) => {
                const id = dialog.value.id;
                if (
                  p.ranges.some((x) => x.levelId === id) ||
                  r.people.some(
                    (person) => current(person)?.terms.careerLevelId === id,
                  )
                )
                  throw Error(
                    "Este nível está em uso. Preserve suas associações.",
                  );
                return [
                  {
                    ...p,
                    levels: p.levels.map((l) =>
                      l.id === id ? { ...l, archived: true } : l,
                    ),
                  },
                  r,
                ];
              }, "Nível excluído.")
                .then(() => setDialog(null))
                .catch(() => {});
            }}
          >
            Excluir
          </Button>
        </Modal>
      )}
    </div>
  );
}
