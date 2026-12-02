"use client";
import { AcademyReferences } from "@/modules/academy/links";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Sparkles, RotateCcw } from "lucide-react";
import { initialRegistry, type Registry } from "../people/registry";
import type { DocumentsContext } from "../people/document-scope";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import {
  careerCatalog,
  availableRole,
  employeePosition,
  sharedCareerCatalog,
  type CareerCatalog,
} from "./catalog";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/modules/onboarding/components";
import { useLocalDemo } from "@/modules/local-demo/use-local-demo";
import {
  type CareerState,
  type Scope,
  type CareerRole,
  type Cycle,
  type Contract,
  admin,
  projection,
  uid,
  brl,
  cents,
  budget,
  impact,
  dateNow,
  saveRole,
  saveBand,
  saveCycle,
  saveRates,
  saveMovement,
  submitMovement,
  decideMovement,
  implementMovement,
  savePublication,
} from "./model";
import {
  CareerMap,
  RoleDetails,
  EntityForm,
  MovementEditor,
  ImpactCards,
  type Field,
} from "./components";
const line = (s: string) =>
  s
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
const opts = (items: { id: string; name: string }[]) =>
  items.map((x) => ({ value: x.id, label: x.name }));
const field = (
  key: string,
  label: string,
  type: Field["type"] = "text",
  options?: Field["options"],
): Field => ({ key, label, type, options });
export function CareerWorkspace({
  initial,
  scope,
  peopleContext,
}: {
  initial: CareerState;
  peopleContext: DocumentsContext;
  scope: Scope;
}) {
  const management = admin(scope);
  const {
    value: storedState,
    setValue: set,
    ready,
    error: storageError,
  } = useLocalDemo(
    `career-v1:${management ? "admin" : "public"}:${scope.key}`,
    initial,
    (s) => projection(s, scope),
  );
  const [catalog, setCatalog] = useState<CareerCatalog | null>(null);
  const [search, setSearch] = useState("");
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const refresh = () =>
      loadLocalDemo<Registry>(peopleContext.storageKey)
        .then((saved) => {
          if (alive)
            setCatalog(
              sharedCareerCatalog(saved ?? initialRegistry(peopleContext.org)),
            );
        })
        .catch(() => {
          if (alive)
            setCatalog(sharedCareerCatalog(initialRegistry(peopleContext.org)));
        });
    refresh();
    const changed = (e: Event) => {
      if ((e as CustomEvent).detail?.key === peopleContext.storageKey)
        refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("youcon-local-demo-saved", changed);
    return () => {
      alive = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("youcon-local-demo-saved", changed);
    };
  }, [peopleContext]);
  useEffect(() => {
    if (!ready || !catalog) return;
    set((previous) => {
      const aligned = careerCatalog(previous, catalog);
      return JSON.stringify(aligned) === JSON.stringify(previous)
        ? previous
        : aligned;
    });
  }, [catalog, ready, set]);
  const state = catalog ? careerCatalog(storedState, catalog) : storedState;
  const visibleSectors = state.sectors.filter((s) =>
    catalog?.sectors.some((c) => c.active && c.id === s.catalogId),
  );
  const visibleRoles = state.roles.filter(
    (r) =>
      catalog &&
      availableRole(r, catalog) &&
      (management || r.published) &&
      visibleSectors.some((s) => s.id === r.sector),
  );
  const [tab, setTab] = useState(management ? "Visão Geral" : "Minha carreira"),
    [sectorSelection, setSector] = useState(
      initial.people.find((p) => p.user === scope.user && p.contract !== "PJ")
        ?.sector ??
        initial.sectors[0]?.id ??
        "",
    );
  const sector = visibleSectors.some((s) => s.id === sectorSelection)
    ? sectorSelection
    : (visibleSectors[0]?.id ?? "");
  const [selectedRole, setSelectedRole] = useState<string | null>(null),
    [edit, setEdit] = useState<{
      kind: "role" | "band" | "cycle" | "rates" | "movement" | "publication";
      id?: string;
      source?: string;
    } | null>(null),
    [selectedMovement, setSelectedMovement] = useState<string | null>(null);
  const [comment, setComment] = useState(""),
    [localConsent, setConsent] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const f = state.finance,
    role = state.roles.find((r) => r.id === selectedRole),
    movement = f?.movements.find((m) => m.id === selectedMovement),
    own = state.people.find(
      (p) => p.user === scope.user && p.contract !== "PJ",
    );
  const modal = !!(role || edit || movement);

  function clear() {
    setError("");
    setNotice("");
    setComment("");
    setConsent(false);
  }
  function act(fn: (s: CareerState) => CareerState, text: string) {
    try {
      set(fn(state));
      setError("");
      setNotice(text);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  function begin(
    kind: NonNullable<typeof edit>["kind"],
    id?: string,
    source?: string,
  ) {
    clear();
    setSelectedMovement(null);
    setEdit({ kind, id, source });
  }
  const feedback = (
    <>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 text-xs text-emerald-800">
          {notice}
        </p>
      )}
    </>
  );
  function editor() {
    if (!edit) return null;
    const done = (fn: (s: CareerState) => CareerState) => {
      const ok = act(fn, "Alteração demonstrativa salva neste navegador.");
      if (ok) setEdit(null);
      return ok;
    };
    if (edit.kind === "movement")
      return (
        <MovementEditor
          state={{ ...state, roles: visibleRoles }}
          initial={f?.movements.find((m) => m.id === edit.id)}
          save={(input) => done((s) => saveMovement(s, scope, input))}
        />
      );
    let fields: Field[] = [],
      values: Record<string, string> = {},
      save: (d: Record<string, string>) => boolean = () => false,
      description = "Alteração apenas demonstrativa, salva no navegador.";
    if (edit.kind === "role") {
      const x = state.roles.find((x) => x.id === edit.id);
      fields = [
        field("title", "Cargo de Colaboradores", "select", [
          { value: "", label: "Selecionar cargo" },
          { value: "Estágio · 4h", label: "Estágio · 4h" },
          { value: "Estágio · 6h", label: "Estágio · 6h" },
          ...(catalog?.positions
            .filter(employeePosition)
            .map((p) => ({ value: p.name, label: p.name })) ?? []),
        ]),
        field("sector", "Setor", "select", opts(visibleSectors)),
        field("levelName", "Nome do nível"),
        field("level", "Ordem do nível", "number"),
        field(
          "branch",
          "Caminho",
          "select",
          ["Base", "Técnica", "Liderança"].map((v) => ({ value: v, label: v })),
        ),
        field("parent", "Cargo de origem", "select", [
          { value: "", label: "Sem origem (início da trilha)" },
          ...visibleRoles
            .filter((r) => r.id !== x?.id)
            .map((r) => ({
              value: r.id,
              label: `${r.title} · ${state.sectors.find((s) => s.id === r.sector)?.name} · ${r.levelName}`,
            })),
        ]),
        field("duties", "Atribuições (uma por linha)", "textarea"),
        field(
          "responsibilities",
          "Responsabilidades (uma por linha)",
          "textarea",
        ),
        field("requirements", "Requisitos (um por linha)", "textarea"),
        field(
          "competencies",
          "Competências (nome | descrição, uma por linha)",
          "textarea",
        ),
        field(
          "published",
          "Publicar cargo no mapa dos profissionais",
          "checkbox",
        ),
      ];
      values = {
        title: x?.title ?? "",
        sector: x?.sector ?? sector,
        levelName: x?.levelName ?? "Novo nível",
        level: String(x?.level ?? 2),
        branch: x?.branch ?? "Base",
        parent: x?.parent ?? "",
        duties: x?.duties?.join("\n") ?? "",
        responsibilities: x?.responsibilities.join("\n") ?? "",
        requirements: x?.requirements.join("\n") ?? "",
        competencies:
          x?.competencies
            .map((c) => `${c.name} | ${c.description}`)
            .join("\n") ?? "",
        published: String(x?.published ?? false),
      };
      description =
        "Níveis e ligações são estruturais. Não criam progressão automática. Um cargo de origem deve ser do mesmo setor e de nível inferior; publique as origens primeiro.";
      save = (d) =>
        done((s) =>
          saveRole(s, scope, {
            id: x?.id ?? uid(),
            positionId: catalog?.positions.find((p) => p.name === d.title)?.id,
            contract: d.title.startsWith("Estágio ·") ? "Estágio" : "CLT",
            dailyHours:
              d.title === "Estágio · 4h"
                ? 4
                : d.title === "Estágio · 6h"
                  ? 6
                  : undefined,
            duties: line(d.duties),
            title: d.title,
            sector: d.sector,
            levelName: d.levelName,
            level: Number(d.level),
            branch: d.branch as CareerRole["branch"],
            parent: d.parent || undefined,
            responsibilities: line(d.responsibilities),
            requirements: line(d.requirements),
            competencies: line(d.competencies).map((v) => {
              const [name, ...description] = v.split("|");
              return {
                name: name.trim(),
                description: description.join("|").trim(),
              };
            }),
            published: d.published === "true",
          }),
        );
    }
    if (edit.kind === "band" && f) {
      const x = f.bands.find((x) => x.id === edit.id);
      fields = [
        field("label", "Nome da faixa / perfil contratual"),
        field(
          "contract",
          "Vínculo",
          "select",
          ["CLT", "Estágio"].map((v) => ({ value: v, label: v })),
        ),
        field("role", "Posição da trilha", "select", [
          ...visibleRoles.map((r) => ({
            value: r.id,
            label: `${r.title} · ${state.sectors.find((s) => s.id === r.sector)?.name}`,
          })),
        ]),
        field("min", "Mínimo bruto", "money"),
        field("reference", "Referência bruta", "money"),
        field("max", "Máximo bruto", "money"),
      ];
      values = {
        label: x?.label ?? "",
        contract:
          x?.contract ??
          state.roles.find((r) => r.id === edit.source)?.contract ??
          "CLT",
        role: x?.role ?? edit.source ?? "",
        min: String((x?.min ?? 0) / 100),
        reference: String((x?.reference ?? 0) / 100),
        max: String((x?.max ?? 0) / 100),
      };
      description =
        "Faixas confidenciais e fictícias. Salários CLT, bolsas e honorários PJ têm naturezas distintas; não são parâmetros financeiros definitivos.";
      save = (d) =>
        done((s) =>
          saveBand(s, scope, {
            id: x?.id ?? uid(),
            label: d.label,
            contract: d.contract as Contract,
            role: d.role,
            min: cents(d.min),
            reference: cents(d.reference),
            max: cents(d.max),
          }),
        );
    }
    if (edit.kind === "cycle" && f) {
      const x = f.cycles.find((x) => x.id === edit.id);
      fields = [
        field("name", "Nome do ciclo"),
        field("start", "Início do ciclo", "date"),
        field("end", "Fim do ciclo", "date"),
        field("months", "Horizonte da reserva (meses)", "number"),
        field("status", "Estado do ciclo", "select", [
          { value: "Aberto", label: "Aberto" },
          { value: "Encerrado", label: "Encerrado" },
        ]),
        ...([["budget", "Orçamento autorizado"]] as const).map(([k, l]) =>
          field(k, l, "money"),
        ),
      ];
      values = {
        name: x?.name ?? "",
        start: x?.start ?? dateNow(),
        end: x?.end ?? dateNow(),
        months: String(x?.months ?? 12),
        status: x?.status ?? "Aberto",
        revenueTarget: String((x?.revenueTarget ?? 0) / 100),
        revenueActual: String((x?.revenueActual ?? 0) / 100),
        costTarget: String((x?.costTarget ?? 0) / 100),
        costActual: String((x?.costActual ?? 0) / 100),
        budget: String((x?.budget ?? 0) / 100),
      };
      description =
        "Indicadores fictícios do período. O horizonte define a reserva de impacto adicional. Períodos vinculados a análises são preservados; não é possível reduzir o orçamento abaixo do comprometido.";
      save = (d) =>
        done((s) =>
          saveCycle(s, scope, {
            id: x?.id ?? uid(),
            name: d.name,
            start: d.start,
            end: d.end,
            months: Number(d.months),
            status: d.status as Cycle["status"],
            revenueTarget: x?.revenueTarget ?? 0,
            revenueActual: x?.revenueActual ?? 0,
            costTarget: x?.costTarget ?? 0,
            costActual: x?.costActual ?? 0,
            budget: cents(d.budget),
          }),
        );
    }
    if (edit.kind === "rates" && f) {
      for (const c of ["CLT", "Estágio", "PJ"] as Contract[]) {
        fields.push(
          field(`${c}-charges`, `${c} · encargos ilustrativos (%)`, "number"),
          field(
            `${c}-provisions`,
            `${c} · provisões mensais equivalentes (%)`,
            "number",
          ),
        );
        values[`${c}-charges`] = String(f.rates[c].charges);
        values[`${c}-provisions`] = String(f.rates[c].provisions);
      }
      description =
        "Parâmetros exclusivamente ilustrativos, sem definição de regra contábil ou contratual. Cada nova análise preserva sua própria cópia; alterar estes valores não reprecifica reservas existentes.";
      save = (d) =>
        done((s) =>
          saveRates(
            s,
            scope,
            Object.fromEntries(
              (["CLT", "Estágio", "PJ"] as Contract[]).map((c) => [
                c,
                {
                  charges: Number(d[`${c}-charges`]),
                  provisions: Number(d[`${c}-provisions`]),
                },
              ]),
            ) as NonNullable<CareerState["finance"]>["rates"],
          ),
        );
    }
    if (edit.kind === "publication") {
      const x = state.publications.find((x) => x.id === edit.id);
      fields = [
        field("title", "Título público"),
        field("body", "Conteúdo institucional", "textarea"),
        field(
          "published",
          "Disponibilizar na experiência dos profissionais",
          "checkbox",
        ),
        field(
          "authorized",
          "Autorizo a publicação deste conteúdo institucional como RH",
          "checkbox",
        ),
      ];
      values = {
        title:
          x?.title ??
          (edit.source
            ? "Reconhecimento efetivado"
            : "Resultado organizacional"),
        body: x?.body ?? "",
        published: String(x?.published ?? true),
        authorized: "false",
      };
      description =
        "Publique apenas resultados institucionais ou reconhecimentos já efetivados. A análise de mérito, os valores e as justificativas financeiras não são copiados. A divulgação nominal deve ser uma escolha explícita do RH no conteúdo.";
      save = (d) =>
        done((s) =>
          savePublication(
            s,
            scope,
            {
              id: x?.id ?? uid(),
              title: d.title,
              body: d.body,
              published: d.published === "true",
              source: x?.source ?? edit.source,
            },
            d.authorized === "true",
          ),
        );
    }
    return (
      <EntityForm
        key={`${edit.kind}:${edit.id ?? "new"}`}
        fields={fields}
        initial={values}
        save={save}
        description={description}
      />
    );
  }
  if (!ready || !catalog)
    return <p role="status">Carregando Plano de Carreira demonstrativo…</p>;
  const tabs = management
    ? [
        "Visão Geral",
        "Trilhas de Carreira",
        "Cargos e Salários",
        "Promoções e Reajustes",
      ]
    : ["Minha carreira", "Histórico e conquistas"];
  return (
    <div
      data-career-workspace
      className="relative w-full min-w-0 max-w-full space-y-3 overflow-x-clip"
    >
      <p className="rounded-lg border border-orange-100 bg-orange-50 px-3 py-2 text-xs">
        Dados fictícios · Salvos neste navegador. Sem alterações reais em cargos
        ou pagamentos.
      </p>
      {storageError && (
        <p role="alert" className="text-sm text-destructive">
          {storageError}
        </p>
      )}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Plano de Carreira
          </h1>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            if (
              window.confirm("Restaurar somente a demonstração de carreira?")
            ) {
              set(initial);
              clear();
            }
          }}
        >
          <RotateCcw />
          Restaurar demonstração
        </Button>
      </header>
      <nav
        aria-label="Abas do Plano de Carreira"
        className="flex gap-1 overflow-x-auto border-b pb-2"
      >
        {tabs.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "secondary" : "ghost"}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              clear();
            }}
          >
            {t}
          </Button>
        ))}
      </nav>
      {!modal && feedback}
      {!management && tab === "Minha carreira" && (
        <>
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <div>
              <p className="text-xs text-muted-foreground">Cargo atual</p>
              <h2 className="mt-1 text-lg font-semibold">
                {state.roles.find((r) => r.id === own?.role)?.title ??
                  "Cargo não informado"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {state.sectors.find((s) => s.id === own?.sector)?.name}
              </p>
            </div>
            <Button asChild>
              <Link href="/pdi">
                Meu PDI
                <ArrowUpRight />
              </Link>
            </Button>
          </section>
        </>
      )}
      {(tab === "Trilhas de Carreira" || tab === "Minha carreira") && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="min-w-52 text-xs">
              Setor
              <Select
                aria-label="Setor do mapa"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
              >
                {visibleSectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </label>
            {management && (
              <Button size="sm" onClick={() => begin("role")}>
                Nova posição
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Estágio de 4h e 6h são opções independentes. A efetivação CLT exige
            análise. Mudança para PJ não é promoção.
          </p>
          <CareerMap
            roles={visibleRoles.filter((r) => r.sector === sector)}
            current={own?.role}
            select={(r) => {
              clear();
              setSelectedRole(r.id);
            }}
          />
          {management && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {visibleRoles
                .filter((r) => r.sector === sector)
                .map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-lg border bg-card p-2 text-sm"
                  >
                    <span>{r.title}</span>
                    <div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => begin("role", r.id)}
                      >
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmRemove(r.id)}
                      >
                        Remover
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </>
      )}
      {management && tab === "Visão Geral" && (
        <>
          <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              [
                state.people.filter((p) => p.contract !== "PJ").length,
                "Colaboradores no plano",
              ],
              [
                catalog?.positions.filter(employeePosition).length ?? 0,
                "Cargos cadastrados",
              ],
              [
                visibleSectors.filter((s) =>
                  visibleRoles.some((r) => r.sector === s.id && r.positionId),
                ).length,
                "Setores estruturados",
              ],
              [
                f?.movements.filter(
                  (m) => m.kind === "Promoção" && m.status === "Em análise",
                ).length ?? 0,
                "Promoções em análise",
              ],
            ].map(([n, label]) => (
              <article key={label} className="rounded-xl border bg-card p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <strong className="text-2xl">{n}</strong>
              </article>
            ))}
          </section>
          <section className="grid gap-3 md:grid-cols-2">
            {[true, false].map((bySector) => (
              <div
                key={String(bySector)}
                className="rounded-xl border bg-card p-4"
              >
                <h2 className="mb-3 font-semibold">
                  Colaboradores por {bySector ? "setor" : "cargo"}
                </h2>
                {(bySector
                  ? visibleSectors.map((s) => ({ id: s.id, name: s.name }))
                  : state.roles
                      .filter((r) =>
                        state.people.some(
                          (p) => p.contract !== "PJ" && p.role === r.id,
                        ),
                      )
                      .map((r) => ({ id: r.id, name: r.title }))
                ).map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between border-b py-2 text-sm"
                  >
                    <span>{item.name}</span>
                    <span>
                      {
                        state.people.filter(
                          (p) =>
                            p.contract !== "PJ" &&
                            (bySector
                              ? p.sector === item.id
                              : p.role === item.id),
                        ).length
                      }
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </section>
        </>
      )}
      {tab === "Cargos e Salários" && management && f && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-48 flex-1">
              <Search size={15} className="absolute left-3 top-3" />
              <Input
                aria-label="Buscar cargos"
                placeholder="Buscar cargo…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-9"
              />
            </label>
            <Select
              aria-label="Filtrar setor dos cargos"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-auto"
            >
              <option value="">Todos os setores</option>
              {visibleSectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Button size="sm" onClick={() => begin("role")}>
              Nova posição
            </Button>
          </div>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted text-xs">
                <tr>
                  {[
                    "Cargo / posição",
                    "Setor",
                    "Vínculo",
                    "Mínimo",
                    "Referência",
                    "Máximo",
                    "",
                  ].map((h, i) => (
                    <th key={i} className="p-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRoles
                  .filter(
                    (r) =>
                      (!sector || r.sector === sector) &&
                      r.title
                        .toLocaleLowerCase("pt-BR")
                        .includes(search.toLocaleLowerCase("pt-BR")),
                  )
                  .map((r) => {
                    const band = f.bands.find(
                      (b) =>
                        b.role === r.id && b.contract === (r.contract ?? "CLT"),
                    );
                    return (
                      <tr key={r.id} className="border-t">
                        <td className="p-3 font-medium">{r.title}</td>
                        <td className="p-3">
                          {state.sectors.find((s) => s.id === r.sector)?.name}
                        </td>
                        <td className="p-3">
                          {r.contract ?? "CLT"}
                          {r.dailyHours && ` · ${r.dailyHours}h/dia`}
                        </td>
                        {[band?.min, band?.reference, band?.max].map((n, i) => (
                          <td key={i} className="whitespace-nowrap p-3">
                            {n === undefined ? "—" : brl(n)}
                          </td>
                        ))}
                        <td className="p-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => begin("role", r.id)}
                          >
                            Editar cargo
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => begin("band", band?.id, r.id)}
                          >
                            {r.contract === "Estágio"
                              ? "Bolsa-auxílio"
                              : "Faixa salarial"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {management && tab === "Promoções e Reajustes" && f && (
        <details className="rounded-xl border bg-card p-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Períodos e orçamento
          </summary>
          <div className="mt-3 space-y-2">
            <Button size="sm" onClick={() => begin("cycle")}>
              Novo período
            </Button>
            {f.cycles.map((c) => {
              const b = budget(state, c.id);
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                >
                  <span>
                    {c.name} · {c.start} a {c.end}
                  </span>
                  <span>
                    Disponível: {brl(b.available)} · Comprometido:{" "}
                    {brl(b.committed)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => begin("cycle", c.id)}
                  >
                    Editar período
                  </Button>
                </div>
              );
            })}
          </div>
        </details>
      )}
      {management && tab === "Promoções e Reajustes" && f && (
        <>
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <h2 className="section-title">Promoções e reajustes</h2>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                RH conduz · Diretoria aprova · nenhuma solicitação ou indicação
                por colaboradores e líderes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => begin("rates")}>
                Encargos e provisões
              </Button>
              {scope.rh && (
                <Button onClick={() => begin("movement")}>
                  <Sparkles />
                  Nova análise
                </Button>
              )}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {f.movements
              .filter(
                (m) =>
                  state.people.find((p) => p.id === m.person)?.contract !==
                  "PJ",
              )
              .map((m) => (
                <button
                  className="rounded-xl border bg-card p-5 text-left transition-shadow hover:shadow-lg"
                  key={m.id}
                  onClick={() => {
                    clear();
                    setSelectedMovement(m.id);
                  }}
                >
                  <div className="flex justify-between gap-2">
                    <Badge>{m.kind}</Badge>
                    <Badge>{m.status}</Badge>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">
                    {state.people.find((p) => p.id === m.person)?.name}
                  </h3>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {f.cycles.find((c) => c.id === m.cycle)?.name}
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-4">
                    <div>
                      <p className="text-[10px] text-muted-foreground">
                        Valor bruto mensal proposto
                      </p>
                      <p className="mt-1 font-semibold">{brl(m.proposed)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground">
                        Impacto mensal adicional
                      </p>
                      <p className="mt-1 font-semibold">
                        {brl(impact(m).monthly)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
          </div>
        </>
      )}
      {!management && tab === "Histórico e conquistas" && (
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="section-title mb-6">Sua trajetória efetivada</h2>
          <div className="space-y-6">
            {state.history
              .filter((h) => h.person === own?.id)
              .map((h) => (
                <article
                  className="relative border-l-2 border-orange-200 pl-6"
                  key={h.id}
                >
                  <span className="absolute -left-1.5 top-1 size-2.5 rounded-full bg-primary" />
                  <p className="text-[11px] text-muted-foreground">{h.date}</p>
                  <h3 className="mt-2 text-sm font-semibold">{h.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {h.from ? `${h.from} → ` : ""}
                    {h.to}
                  </p>
                </article>
              ))}
          </div>
          <p className="mt-6 text-xs leading-5 text-muted-foreground">
            Este histórico apresenta apenas fatos demonstrativos já efetivados.
            Não exibe análises, previsões ou garantias de movimentação.
          </p>
        </section>
      )}
      {confirmRemove && management && (
        <Modal
          title="Remover posição da trilha?"
          close={() => setConfirmRemove(null)}
        >
          <p className="mb-4 text-sm">
            As posições ligadas a ela ficarão sem origem. Registros históricos
            serão preservados.
          </p>
          {error && <p role="alert">{error}</p>}
          <Button
            onClick={() => {
              const id = confirmRemove;
              if (
                state.people.some((p) => p.role === id) ||
                f?.movements.some((m) => m.targetRole === id)
              ) {
                setError(
                  "Esta posição está vinculada a um colaborador ou análise e deve ser preservada.",
                );
                return;
              }
              set({
                ...state,
                roles: state.roles.map((r) =>
                  r.id === id
                    ? { ...r, removed: true }
                    : r.parent === id
                      ? { ...r, parent: undefined }
                      : r,
                ),
              });
              setConfirmRemove(null);
            }}
          >
            Remover posição
          </Button>
        </Modal>
      )}
      {role && (
        <Modal
          title={`Cargo · ${role.title}`}
          close={() => setSelectedRole(null)}
        >
          <RoleDetails role={role} />
          <AcademyReferences scope={scope} kind="career" target={role.id} />
          {management && (
            <Button
              className="mt-5"
              variant="outline"
              onClick={() => {
                setSelectedRole(null);
                begin("role", role.id);
              }}
            >
              Personalizar cargo
            </Button>
          )}
        </Modal>
      )}
      {edit && management && (
        <Modal
          title={
            edit.kind === "movement"
              ? "Simulação de reconhecimento"
              : edit.kind === "publication"
                ? "Publicação autorizada pelo RH"
                : edit.kind === "rates"
                  ? "Parâmetros financeiros ilustrativos"
                  : "Personalização administrativa"
          }
          close={() => {
            setEdit(null);
            clear();
          }}
        >
          {feedback}
          {editor()}
        </Modal>
      )}
      {movement && management && f && (
        <Modal
          title="Análise de reconhecimento · confidencial"
          close={() => {
            setSelectedMovement(null);
            clear();
          }}
        >
          {feedback}
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <Badge>
                  {movement.kind} · {movement.status}
                </Badge>
                <h3 className="mt-3 text-xl font-semibold">
                  {state.people.find((p) => p.id === movement.person)?.name}
                </h3>
                <p className="mt-2 text-xs text-muted-foreground">
                  Data de efeito: {movement.effective} · {movement.months} meses
                  na reserva
                </p>
              </div>
              {scope.rh &&
                ["Rascunho", "Ajustes solicitados"].includes(
                  movement.status,
                ) && (
                  <Button
                    variant="outline"
                    onClick={() => begin("movement", movement.id)}
                  >
                    Editar análise
                  </Button>
                )}
            </div>
            {["Promoção", "Efetivação"].includes(movement.kind) && (
              <p className="rounded-xl border bg-card p-4 text-sm">
                Destino analisado:{" "}
                <strong>
                  {state.roles.find((r) => r.id === movement.targetRole)?.title}
                </strong>{" "}
                ·{" "}
                {
                  state.sectors.find(
                    (sec) =>
                      sec.id ===
                      state.roles.find((r) => r.id === movement.targetRole)
                        ?.sector,
                  )?.name
                }
                . O cargo atual só muda na efetivação local pelo RH.
              </p>
            )}
            <ImpactCards value={impact(movement)} />
            <section className="rounded-xl border bg-card p-4">
              <h4 className="mb-3 font-semibold">Mérito e contexto</h4>
              <p className="whitespace-pre-wrap text-sm leading-6">
                {movement.merit || "Sem fundamentação cadastrada."}
              </p>
              <p className="mt-4 text-xs text-muted-foreground">
                Atual: {brl(movement.current)} · Proposto:{" "}
                {brl(movement.proposed)}. Encargos {movement.rates.charges}% e
                provisões {movement.rates.provisions}% são parâmetros
                ilustrativos preservados nesta análise.
              </p>
            </section>
            <section className="rounded-xl bg-accent p-4 text-sm leading-6">
              <h4 className="font-semibold">Análise de viabilidade</h4>
              <p>
                Disponível no ciclo:{" "}
                {brl(budget(state, movement.cycle).available)} · Reserva desta
                análise: {brl(impact(movement).reserve)}.
              </p>
              <p>
                {["Aprovado", "Efetivado"].includes(movement.status)
                  ? "A reserva desta análise já está incluída no orçamento comprometido."
                  : impact(movement).reserve <=
                      budget(state, movement.cycle).available
                    ? "A simulação cabe no orçamento atualmente disponível."
                    : "A simulação excede o orçamento atualmente disponível."}
              </p>
              <p className="mt-2 text-xs">
                Orçamento e indicadores são subsídios à decisão. Não há regra
                financeira definitiva, recomendação automática ou efeito real
                sobre remuneração.
              </p>
            </section>
            {scope.rh &&
              ["Rascunho", "Ajustes solicitados"].includes(movement.status) && (
                <Button
                  onClick={() =>
                    act(
                      (s) => submitMovement(s, scope, movement.id),
                      "Análise enviada à Diretoria, sem reservar orçamento antes da aprovação.",
                    )
                  }
                >
                  Enviar à Diretoria
                </Button>
              )}
            {scope.director &&
              ["Em análise", "Aprovado"].includes(movement.status) && (
                <section className="space-y-3 rounded-xl border bg-card p-4">
                  <label className="block text-xs">
                    Parecer da Diretoria
                    <Textarea
                      aria-label="Parecer da Diretoria"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {movement.status === "Em análise" ? (
                      <>
                        <Button
                          onClick={() =>
                            act(
                              (s) =>
                                decideMovement(
                                  s,
                                  scope,
                                  movement.id,
                                  "approve",
                                  comment,
                                ),
                              "Aprovação e reserva demonstrativas registradas.",
                            )
                          }
                        >
                          Aprovar reconhecimento
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() =>
                            act(
                              (s) =>
                                decideMovement(
                                  s,
                                  scope,
                                  movement.id,
                                  "adjust",
                                  comment,
                                ),
                              "Ajustes solicitados ao RH.",
                            )
                          }
                        >
                          Solicitar ajustes
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() =>
                            act(
                              (s) =>
                                decideMovement(
                                  s,
                                  scope,
                                  movement.id,
                                  "reject",
                                  comment,
                                ),
                              "Análise rejeitada, sem reserva de orçamento.",
                            )
                          }
                        >
                          Rejeitar análise
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={() =>
                          act(
                            (s) =>
                              decideMovement(
                                s,
                                scope,
                                movement.id,
                                "cancel",
                                comment,
                              ),
                            "Reserva cancelada; orçamento liberado.",
                          )
                        }
                      >
                        Cancelar reserva aprovada
                      </Button>
                    )}
                  </div>
                </section>
              )}
            {scope.rh && movement.status === "Aprovado" && (
              <section className="space-y-3 rounded-xl border bg-card p-4">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={localConsent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  Confirmo que a efetivação é somente uma simulação local
                </label>
                <Button
                  disabled={!localConsent}
                  onClick={() =>
                    act(
                      (s) => implementMovement(s, scope, movement.id),
                      "Reconhecimento efetivado somente na demonstração. Publicação depende de autorização separada do RH.",
                    )
                  }
                >
                  Efetivar na demonstração
                </Button>
              </section>
            )}
            {scope.rh &&
              movement.status === "Efetivado" &&
              state.people.find((p) => p.id === movement.person)?.contract !==
                "PJ" && (
                <Button
                  variant="outline"
                  onClick={() => begin("publication", undefined, movement.id)}
                >
                  Autorizar publicação do reconhecimento efetivado
                </Button>
              )}
            <section className="rounded-xl border bg-card p-4">
              <h4 className="mb-4 font-semibold">Histórico confidencial</h4>
              {movement.events.map((e) => (
                <div
                  className="mb-4 border-l-2 border-orange-200 pl-3"
                  key={e.id}
                >
                  <p className="text-sm">{e.text}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {e.by} · {new Date(e.at).toLocaleString("pt-BR")}
                  </p>
                </div>
              ))}
            </section>
          </div>
        </Modal>
      )}
    </div>
  );
}
