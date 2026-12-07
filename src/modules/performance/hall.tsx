"use client";
import { useState, useCallback, useRef, type CSSProperties } from "react";
import Link from "next/link";
import {
  Trophy,
  Medal,
  Plus,
  Play,
  MoreHorizontal,
  SlidersHorizontal,
  Settings2,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/fields";
import { Input } from "@/components/ui/input";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
import { Modal } from "../onboarding/components";
import { admin, uid, dateNow, type Scope } from "../career/model";
import {
  eligible,
  ensureSeason,
  saveAward,
  validateAward,
  publishAward,
  saveCategory,
  saveCampaign,
  type PerformanceState,
  type Award,
  type Category,
  type Campaign,
} from "./model";
import type { MonthlyContext } from "./monthly-store";
import { useHall } from "./hall-store";
import {
  generalRanking,
  deletePreparation,
  reopenPreparation,
  type AwardDraft,
} from "./hall-model";
import { CategoryEditor, CampaignEditor } from "./hall-settings";
import { Portrait, Ceremony } from "./ceremony";
import "./hall.css";
export function HallWorkspace({
  initial,
  scope,
  context,
}: {
  initial: PerformanceState;
  scope: Scope;
  context: MonthlyContext;
}) {
  const { state, ready, act, error, notice } = useHall(initial, scope, context),
    management = admin(scope);
  const [tab, setTab] = useState("Destaques do Mês"),
    [month, setMonth] = useState(dateNow().slice(0, 7)),
    [rankMonth, setRankMonth] = useState(""),
    [sector, setSector] = useState(""),
    [filters, setFilters] = useState(false),
    [manage, setManage] = useState(false),
    [status, setStatus] = useState("Rascunho"),
    [draft, setDraft] = useState<Partial<Award>>(),
    [detail, setDetail] = useState<Award>(),
    [confirm, setConfirm] = useState<{
      id: string;
      action: "delete" | "publish" | "validate" | "reopen";
    }>(),
    [ceremony, setCeremony] = useState(false),
    [preview, setPreview] = useState(false),
    [settings, setSettings] = useState(false),
    [category, setCategory] = useState<Category>(),
    [campaign, setCampaign] = useState<Campaign>();
  const trigger = useRef<HTMLButtonElement>(null),
    closeCeremony = useCallback(() => {
      setCeremony(false);
      trigger.current?.focus();
    }, []);
  const own = state.people.find((p) => p.user === scope.user),
    published = state.awards.filter((a) => a.status === "Publicado"),
    monthly = published.filter((a) => a.month === month),
    mine = published.filter((a) => a.person === own?.id),
    ranks = generalRanking(state, rankMonth, sector);
  const displayAwards = (rows: Award[]) =>
    rows
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((a) => {
        const p = state.people.find((p) => p.id === a.person);
        if (!p) return null;
        return (
          <button
            key={a.id}
            onClick={() => setDetail(a)}
            className="hall-card group overflow-hidden rounded-2xl border border-amber-200/40 bg-stone-950 text-left text-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl motion-reduce:transform-none motion-reduce:transition-none"
          >
            <div className="relative aspect-[4/3] overflow-hidden">
              <Portrait
                photo={p.photo ?? a.photo}
                name={p.name}
                className="aspect-[4/5] w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-transparent" />
              <span className="absolute left-4 top-4 rounded-full bg-stone-950/80 p-2 text-amber-200">
                <Trophy size={22} />
              </span>
              <div className="absolute inset-x-4 bottom-3">
                <p className="text-xs font-medium text-amber-200">
                  {a.category.name}
                </p>
                <h3 className="mt-1 text-2xl font-semibold">{p.name}</h3>
              </div>
            </div>
            <div className="p-4">
              <p className="line-clamp-3 text-sm leading-6 text-stone-200">
                {a.message}
              </p>
              <span className="mt-3 flex items-center gap-1 text-xs text-orange-200">
                Conhecer a conquista <ArrowUpRight size={14} />
              </span>
            </div>
          </button>
        );
      });
  if (!ready) return <p role="status">Carregando reconhecimentos…</p>;
  return (
    <div className="min-w-0 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Hall de Destaques</h1>
          <span className="text-xs">
            Demonstração local · dados fictícios neste navegador
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/politicas-compliance"
            className="self-center px-2 text-sm underline"
          >
            Políticas Internas
          </Link>
          {management && (
            <>
              <Button
                size="sm"
                variant="outline"
                ref={trigger}
                onClick={() => {
                  setPreview(false);
                  setCeremony(true);
                }}
              >
                <Play />
                Modo Cerimônia
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setManage(true);
                  setDraft({ month, order: 1 });
                }}
              >
                <Plus />
                Preparar reconhecimento
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setManage(true)}
              >
                Gerenciar
              </Button>
            </>
          )}
        </div>
      </header>
      <nav
        aria-label="Abas do Hall de Destaques"
        className="grid grid-cols-3 gap-1 rounded-xl border bg-white p-1"
      >
        {["Destaques do Mês", "Ranking Geral", "Minhas Conquistas"].map((t) => (
          <Button
            className="min-w-0 whitespace-normal"
            size="sm"
            variant={tab === t ? "default" : "ghost"}
            key={t}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </nav>
      {notice && (
        <p
          role="status"
          className="fixed bottom-6 right-6 z-[110] rounded-xl bg-stone-900 px-4 py-3 text-sm text-white shadow-lg"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900"
        >
          {error}
        </p>
      )}
      {tab === "Destaques do Mês" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Trophy className="text-amber-600" />
              Pessoas que fazem a diferença
            </h2>
            <PeriodSelect value={month} onChange={setMonth} label="Período" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {displayAwards(monthly)}
          </div>
          {!monthly.length && (
            <div className="rounded-2xl border bg-white p-8 text-center">
              <Trophy className="mx-auto mb-3 text-amber-600" />
              <h3 className="font-semibold">
                Os homenageados deste mês ainda não foram publicados.
              </h3>
            </div>
          )}
        </>
      )}
      {tab === "Ranking Geral" && (
        <>
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold">
                Cada conquista, um novo degrau.
              </h2>
              <p className="mt-1 text-sm">
                Reconhecimentos publicados ·{" "}
                {rankMonth ? periodLabel(rankMonth) : "Todos os períodos"}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              aria-expanded={filters}
              onClick={() => setFilters(!filters)}
            >
              <SlidersHorizontal />
              Filtros
            </Button>
          </header>
          {filters && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!rankMonth}
                  onChange={(e) => setRankMonth(e.target.checked ? month : "")}
                />
                Filtrar período
              </label>
              {rankMonth && (
                <PeriodSelect
                  value={rankMonth}
                  onChange={setRankMonth}
                  label="Período"
                />
              )}
              <Select
                className="w-full sm:w-60"
                aria-label="Setor do ranking"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
              >
                <option value="">Todos os setores</option>
                {[...new Set(state.people.map((p) => p.sector))].map((s) => (
                  <option value={s} key={s}>
                    {state.areas.find((a) => a.id === s)?.name ?? s}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <section className="rounded-2xl bg-gradient-to-br from-stone-950 via-stone-900 to-orange-950 p-3 sm:p-5">
            <div className="hall-stair-grid">
              {ranks.slice(0, 6).map((r) => (
                <button
                  key={r.person.id}
                  style={
                    { "--stair": Math.min(r.position - 1, 5) } as CSSProperties
                  }
                  onClick={() => {
                    const a = published.find(
                      (a) =>
                        a.person === r.person.id &&
                        (!rankMonth || a.month === rankMonth),
                    );
                    if (a) setDetail(a);
                  }}
                  className="hall-stair-person group text-left transition motion-reduce:transition-none"
                >
                  <div
                    className={`hall-step-face rounded-2xl border bg-white p-3 shadow-xl ${r.position === 1 && r.count > 0 ? "border-amber-300 ring-1 ring-amber-200" : "border-white/20"}`}
                  >
                    <span
                      className={`mb-2 inline-flex rounded-full px-2 py-1 text-sm font-semibold ${r.position === 1 && r.count > 0 ? "bg-amber-100 text-amber-900" : "bg-stone-100"}`}
                    >
                      {r.count ? r.position + "º" : "—"}
                    </span>
                    <Portrait
                      photo={
                        r.person.photo ??
                        published.find((a) => a.person === r.person.id)
                          ?.photo ??
                        ""
                      }
                      name={r.person.name}
                      className="aspect-square w-full rounded-xl"
                    />
                    <strong className="mt-3 block text-sm">
                      {r.person.name}
                    </strong>
                    <span className="block text-xs">
                      {state.areas.find((a) => a.id === r.person.sector)
                        ?.name ?? r.person.sector}
                    </span>
                    <span className="mt-2 block text-lg font-semibold text-primary">
                      {r.count}{" "}
                      <span className="text-xs font-normal">
                        {r.count === 1 ? "reconhecimento" : "reconhecimentos"}
                      </span>
                    </span>
                  </div>
                  <div className="hall-step-base" aria-hidden="true" />
                </button>
              ))}
            </div>
            {ranks.length > 6 && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {ranks.slice(6).map((r) => (
                  <div
                    key={r.person.id}
                    className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/95 p-3"
                  >
                    <span className="text-sm font-semibold">
                      {r.count ? r.position + "º" : "—"}
                    </span>
                    <Portrait
                      photo={
                        r.person.photo ??
                        published.find((a) => a.person === r.person.id)
                          ?.photo ??
                        ""
                      }
                      name={r.person.name}
                      className="aspect-square size-12 shrink-0 rounded-lg"
                    />
                    <span className="min-w-0 flex-1">
                      <strong className="block text-sm">{r.person.name}</strong>
                      <span className="block text-xs">
                        {state.areas.find((a) => a.id === r.person.sector)
                          ?.name ?? r.person.sector}
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-primary">
                      {r.count}
                      <span className="block text-xs font-normal">
                        {r.count === 1 ? "reconhecimento" : "reconhecimentos"}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-stone-300">
              Empates compartilham a posição. Sem homenagens no período, o
              profissional fica sem classificação.
            </p>
          </section>
          <details className="rounded-xl border bg-white p-4">
            <summary className="cursor-pointer font-semibold">
              Histórico de reconhecimentos
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {displayAwards(
                published.filter(
                  (a) =>
                    (!rankMonth || a.month === rankMonth) &&
                    (!sector ||
                      state.people.find((p) => p.id === a.person)?.sector ===
                        sector),
                ),
              )}
            </div>
          </details>
        </>
      )}
      {tab === "Minhas Conquistas" && (
        <>
          <header className="flex items-center gap-3">
            <Portrait
              photo={own?.photo ?? ""}
              name={own?.name ?? "Meu perfil"}
              className="aspect-square size-20 rounded-2xl"
            />
            <div>
              <h2 className="text-xl font-semibold">
                {own?.name ?? "Minhas conquistas"}
              </h2>
              <p className="text-sm">
                {mine.length} reconhecimentos publicados
              </p>
            </div>
          </header>
          <div className="flex flex-wrap gap-3">
            {mine.map((a) => (
              <button
                key={a.id}
                onClick={() => setDetail(a)}
                className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm"
              >
                <Medal className="text-amber-700" />
                {a.category.badge} · {periodLabel(a.month)}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {displayAwards(mine)}
          </div>
          {!mine.length && (
            <p className="rounded-xl border bg-white p-6 text-center text-sm">
              Suas conquistas publicadas aparecerão aqui.
            </p>
          )}
        </>
      )}
      {management && manage && (
        <Modal
          wide
          title="Preparar e gerenciar reconhecimentos"
          close={() => setManage(false)}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setDraft({ month, order: 1 })}>
                <Plus />
                Novo reconhecimento
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setManage(false);
                  setPreview(true);
                  setCeremony(true);
                }}
              >
                <Play />
                Prévia da cerimônia
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSettings(true)}
              >
                <Settings2 />
                Configurações
              </Button>
              <Select
                className="w-auto"
                aria-label="Situação dos reconhecimentos"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option>Rascunho</option>
                <option>Validado</option>
                <option>Publicado</option>
              </Select>
            </div>
            {state.awards
              .filter((a) => a.status === status)
              .map((a) => (
                <article
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3"
                >
                  <div>
                    <strong className="text-sm">
                      {state.people.find((p) => p.id === a.person)?.name}
                    </strong>
                    <p className="text-xs">
                      {a.category.name} · {periodLabel(a.month)} · Ordem{" "}
                      {a.order}
                    </p>
                  </div>
                  <details className="relative">
                    <summary
                      className="cursor-pointer list-none rounded-lg border p-2"
                      aria-label={`Ações de ${state.people.find((p) => p.id === a.person)?.name}`}
                    >
                      <MoreHorizontal size={18} />
                    </summary>
                    <div className="absolute right-0 z-20 grid min-w-44 gap-1 rounded-xl border bg-white p-2 shadow-lg">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDetail(a)}
                      >
                        Pré-visualizar
                      </Button>
                      {a.status === "Rascunho" && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDraft(a)}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setConfirm({ id: a.id, action: "validate" })
                            }
                          >
                            Revisar vencedor
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setConfirm({ id: a.id, action: "delete" })
                            }
                          >
                            Excluir
                          </Button>
                        </>
                      )}
                      {a.status === "Validado" && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setConfirm({ id: a.id, action: "publish" })
                            }
                          >
                            Publicar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setConfirm({ id: a.id, action: "reopen" })
                            }
                          >
                            Voltar para edição
                          </Button>
                        </>
                      )}
                    </div>
                  </details>
                </article>
              ))}
          </div>
        </Modal>
      )}
      {management && draft && (
        <Modal
          title="Preparar reconhecimento"
          close={() => setDraft(undefined)}
        >
          {error && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <Preparation
            state={state}
            initial={draft}
            save={async (a, cat) => {
              const next = ensureSeason(state, a.month + "-01"),
                camp = next.campaigns.find(
                  (c) =>
                    c.year === Number(a.month.slice(0, 4)) &&
                    c.semester === (Number(a.month.slice(5)) <= 6 ? 1 : 2),
                )!;
              const ok = await act((s) =>
                saveAward(
                  ensureSeason(s, a.month + "-01"),
                  scope,
                  {
                    ...a,
                    phrase: a.message,
                    photo: s.people.find((p) => p.id === a.person)?.photo ?? "",
                    source: undefined,
                  },
                  cat,
                  camp.id,
                ),
              );
              if (ok) setDraft(undefined);
              return ok;
            }}
          />
        </Modal>
      )}
      {management && confirm && (
        <Modal
          title={
            {
              delete: "Excluir rascunho?",
              validate: "Confirmar revisão do vencedor?",
              publish: "Publicar reconhecimento?",
              reopen: "Voltar para edição?",
            }[confirm.action]
          }
          close={() => setConfirm(undefined)}
        >
          <p className="mb-4 text-sm">
            {confirm.action === "publish"
              ? "A homenagem ficará visível no Hall. Esta ação não realiza pagamentos nem altera a carreira."
              : confirm.action === "delete"
                ? "O rascunho será excluído."
                : "Confirme para continuar."}
          </p>
          {error && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setConfirm(undefined)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                const ok = await act((s) =>
                  confirm.action === "delete"
                    ? deletePreparation(s, scope, confirm.id)
                    : confirm.action === "validate"
                      ? validateAward(s, scope, confirm.id)
                      : confirm.action === "reopen"
                        ? reopenPreparation(s, scope, confirm.id)
                        : publishAward(s, scope, confirm.id, true),
                );
                if (ok) setConfirm(undefined);
              }}
            >
              Confirmar
            </Button>
          </div>
        </Modal>
      )}
      {detail && (
        <Modal
          title={
            detail.status === "Publicado"
              ? "Reconhecimento publicado"
              : "Pré-visualização privada"
          }
          close={() => setDetail(undefined)}
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <Portrait
              photo={
                state.people.find((p) => p.id === detail.person)?.photo ??
                detail.photo
              }
              name={
                state.people.find((p) => p.id === detail.person)?.name ?? ""
              }
              className="aspect-square size-40 rounded-2xl"
            />
            <Trophy className="text-amber-600" />
            <h3 className="text-2xl font-semibold">
              {state.people.find((p) => p.id === detail.person)?.name}
            </h3>
            <p className="font-medium text-primary">
              {detail.category.name} · {periodLabel(detail.month)}
            </p>
            <p className="whitespace-pre-wrap leading-7">{detail.message}</p>
          </div>
        </Modal>
      )}
      {management && settings && (
        <Modal title="Configurações do Hall" close={() => setSettings(false)}>
          <div className="space-y-3">
            <h3 className="font-semibold">Categorias</h3>
            <Button
              size="sm"
              onClick={() =>
                setCategory({
                  id: uid(),
                  name: "",
                  kind: "Operacional",
                  sector: state.areas[0]?.id ?? "",
                  contracts: ["CLT", "Estágio", "PJ"],
                  badge: "",
                  criteria: "Consultar Políticas Internas.",
                  enabled: true,
                })
              }
            >
              Nova categoria
            </Button>
            {state.categories.map((c) => (
              <Button
                key={c.id}
                variant="outline"
                size="sm"
                className="m-1"
                onClick={() => setCategory(c)}
              >
                {c.name}
              </Button>
            ))}
            <h3 className="font-semibold">Campanhas existentes</h3>
            {state.campaigns.map((c) => (
              <Button
                size="sm"
                variant="outline"
                className="m-1"
                key={c.id}
                onClick={() => setCampaign(c)}
              >
                {c.name}
              </Button>
            ))}
          </div>
        </Modal>
      )}
      {management && category && (
        <Modal title="Categoria" close={() => setCategory(undefined)}>
          <CategoryEditor
            state={state}
            initial={category}
            save={(c) => {
              void act((s) => saveCategory(s, scope, c)).then((ok) => {
                if (ok) setCategory(undefined);
              });
              return true;
            }}
          />
        </Modal>
      )}
      {management && campaign && (
        <Modal title="Campanha" close={() => setCampaign(undefined)}>
          <CampaignEditor
            state={state}
            initial={campaign}
            save={(c) => {
              void act((s) => saveCampaign(s, scope, c)).then((ok) => {
                if (ok) setCampaign(undefined);
              });
              return true;
            }}
          />
        </Modal>
      )}
      {management && ceremony && (
        <Ceremony
          people={state.people}
          awards={state.awards.filter(
            (a) => a.month === month && (preview || a.status === "Publicado"),
          )}
          preview={preview}
          close={closeCeremony}
        />
      )}
    </div>
  );
}
function Preparation({
  state,
  initial,
  save,
}: {
  state: PerformanceState;
  initial: Partial<Award>;
  save: (a: AwardDraft, cat: string) => Promise<boolean>;
}) {
  const [cat, setCat] = useState(
      initial.category?.id ?? state.categories.find((c) => c.enabled)?.id ?? "",
    ),
    [person, setPerson] = useState(initial.person ?? ""),
    [month, setMonth] = useState(initial.month ?? dateNow().slice(0, 7)),
    [message, setMessage] = useState(initial.message ?? ""),
    [order, setOrder] = useState(String(initial.order ?? 1)),
    [preview, setPreview] = useState(false);
  const c = state.categories.find((c) => c.id === cat),
    p = state.people.find((p) => p.id === person);
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        void save(
          {
            id: initial.id ?? uid(),
            person,
            month,
            message,
            order: Number(order),
          },
          cat,
        );
      }}
    >
      <label className="text-sm">
        Categoria
        <Select
          required
          aria-label="Categoria"
          value={cat}
          onChange={(e) => {
            setCat(e.target.value);
            setPerson("");
          }}
        >
          {state.categories
            .filter((c) => c.enabled)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </Select>
      </label>
      <PeriodSelect
        value={month}
        onChange={setMonth}
        label="Período"
        required
      />
      <label className="text-sm">
        Profissional
        <Select
          required
          aria-label="Profissional homenageado"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        >
          <option value="">Selecione</option>
          {state.people
            .filter((p) => !p.archived && c && eligible(c, p))
            .map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
        </Select>
      </label>
      <label className="text-sm">
        Ordem de apresentação
        <Input
          required
          type="number"
          min="1"
          step="1"
          value={order}
          onChange={(e) => setOrder(e.target.value)}
        />
      </label>
      <label className="text-sm sm:col-span-2">
        Mensagem personalizada
        <Textarea
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      {p && (
        <div className="flex items-center gap-3 sm:col-span-2">
          <Portrait
            photo={p.photo ?? ""}
            name={p.name}
            className="aspect-square size-16 rounded-xl"
          />
          <span className="text-sm">Foto da Base de Colaboradores</span>
        </div>
      )}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit">Salvar rascunho</Button>
        <Button
          type="button"
          variant="outline"
          disabled={!p || !message.trim()}
          onClick={() => setPreview(!preview)}
        >
          Pré-visualizar
        </Button>
      </div>
      {preview && p && (
        <section className="rounded-xl border bg-stone-950 p-5 text-center text-white sm:col-span-2">
          <Trophy className="mx-auto mb-3 text-amber-300" />
          <h3 className="text-xl font-semibold">{p.name}</h3>
          <p className="text-sm text-amber-200">{c?.name}</p>
          <p className="mt-3 whitespace-pre-wrap">{message}</p>
          <p className="mt-3 text-xs">Prévia não publicada</p>
        </section>
      )}
    </form>
  );
}
