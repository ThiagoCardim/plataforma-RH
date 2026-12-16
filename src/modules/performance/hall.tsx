"use client";
import { useState, useCallback, useRef } from "react";
import {
  Trophy,
  Plus,
  Play,
  MoreHorizontal,
  Settings,
  ArrowUp,
  ArrowDown,
  Eye,
  Pencil,
  Trash2,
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
  deletePreparation,
  reopenPreparation,
  movePreparation,
  releaseCeremony,
  latestPublishedMonth,
  type AwardDraft,
} from "./hall-model";
import { CategoryEditor, CampaignEditor } from "./hall-settings";
import { Portrait, Ceremony } from "./ceremony";
import { HallViews } from "./hall-views";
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
  const [tab, setTab] = useState("Visão Geral"),
    [selection, setSelection] = useState("");
  const month =
    selection || latestPublishedMonth(state) || dateNow().slice(0, 7);
  const [manage, setManage] = useState(false),
    [ceremonyMonth, setCeremonyMonth] = useState(dateNow().slice(0, 7));
  const [draft, setDraft] = useState<Partial<Award>>(),
    [detail, setDetail] = useState<Award>();
  const [confirm, setConfirm] = useState<
    | { action: "delete" | "validate"; id: string }
    | { action: "publish"; month: string; ids: string[] }
  >();
  const [ceremony, setCeremony] = useState(false),
    [preview, setPreview] = useState(false);
  const [category, setCategory] = useState<Category>(),
    [campaign, setCampaign] = useState<Campaign>();
  const trigger = useRef<HTMLButtonElement>(null);
  const closeCeremony = useCallback(() => {
    setCeremony(false);
    trigger.current?.focus();
  }, []);
  const prepared = state.awards
    .filter((a) => a.month === ceremonyMonth)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const pending = prepared.filter((a) => a.status !== "Publicado");
  const start = (privatePreview: boolean) => {
    setManage(false);
    setDraft(undefined);
    setPreview(privatePreview);
    setCeremony(true);
  };
  if (!ready) return <p role="status">Carregando reconhecimentos…</p>;
  return (
    <div className="hall-refreshed min-w-0 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Hall de Destaques</h1>
          <span className="text-xs">
            Demonstração local · dados fictícios neste navegador
          </span>
        </div>
        {management && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              ref={trigger}
              onClick={() => setManage(true)}
            >
              <Play size={16} />
              Modo Cerimônia
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setManage(true);
                setDraft({ month: ceremonyMonth, order: pending.length + 1 });
              }}
            >
              <Plus size={16} />
              Preparar reconhecimento
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="Gerenciar Hall de Destaques"
              title="Gerenciar Hall de Destaques"
              onClick={() => setManage(true)}
            >
              <Settings size={18} />
            </Button>
          </div>
        )}
      </header>
      <nav
        aria-label="Abas do Hall de Destaques"
        className="grid grid-cols-2 gap-1 rounded-xl border bg-white p-1 sm:grid-cols-3 xl:grid-cols-5"
      >
        {[
          "Visão Geral",
          "Destaques do Mês",
          "Ranking Geral",
          "Histórico",
          "Minhas Conquistas",
        ].map((t) => (
          <Button
            className="min-w-0 whitespace-normal last:col-span-2 sm:last:col-span-1"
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
      {notice && !ceremony && (
        <p
          role="status"
          className="fixed bottom-6 right-6 z-[110] rounded-xl bg-stone-900 px-4 py-3 text-sm text-white shadow-lg"
        >
          {notice}
        </p>
      )}
      {error && !ceremony && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900"
        >
          {error}
        </p>
      )}
      <HallViews
        state={state}
        scope={scope}
        tab={tab}
        navigate={setTab}
        month={month}
        setMonth={setSelection}
        open={setDetail}
      />
      {management && manage && (
        <Modal
          wide
          title="Preparar cerimônia"
          close={() => {
            setManage(false);
            setDraft(undefined);
          }}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <PeriodSelect
                value={ceremonyMonth}
                onChange={setCeremonyMonth}
                label="Competência da cerimônia"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    setDraft({
                      month: ceremonyMonth,
                      order: pending.length + 1,
                    })
                  }
                >
                  <Plus size={16} />
                  Novo reconhecimento
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!prepared.length}
                  onClick={() => start(true)}
                >
                  <Eye size={16} />
                  Pré-visualizar
                </Button>
                <Button
                  size="sm"
                  disabled={!prepared.length}
                  onClick={() => start(false)}
                >
                  <Play size={16} />
                  Iniciar cerimônia
                </Button>
              </div>
            </div>
            <div className="flex gap-4 text-sm">
              <span>{pending.length} preparados</span>
              <span>{prepared.length - pending.length} publicados</span>
            </div>
            <div className="space-y-2">
              {prepared.map((a) => {
                const p = state.people.find((p) => p.id === a.person),
                  index = pending.findIndex((x) => x.id === a.id);
                return (
                  <article
                    key={a.id}
                    className="flex items-center gap-3 rounded-xl border bg-white p-3"
                  >
                    <Portrait
                      photo={p?.photo || a.photo}
                      name={p?.name ?? "Profissional"}
                      className="aspect-square size-12 shrink-0 rounded-full"
                    />
                    <div className="min-w-0 flex-1">
                      <strong className="block text-sm">{p?.name}</strong>
                      <p className="text-sm text-stone-600">
                        {a.category.name} · {a.status}
                      </p>
                    </div>
                    <span className="text-sm text-stone-500">{a.order}º</span>
                    <details className="relative">
                      <summary
                        className="cursor-pointer list-none rounded-lg border p-2"
                        aria-label={`Ações de ${p?.name}`}
                      >
                        <MoreHorizontal size={18} />
                      </summary>
                      <div className="absolute right-0 z-20 grid min-w-48 gap-1 rounded-xl border bg-white p-2 shadow-lg">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDetail(a)}
                        >
                          <Eye size={15} />
                          Ver reconhecimento
                        </Button>
                        {a.status !== "Publicado" && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setDraft(a)}
                            >
                              <Pencil size={15} />
                              Editar
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={index < 1}
                              onClick={() =>
                                void act((s) =>
                                  movePreparation(s, scope, a.id, -1),
                                )
                              }
                            >
                              <ArrowUp size={15} />
                              Mover para cima
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={index === pending.length - 1}
                              onClick={() =>
                                void act((s) =>
                                  movePreparation(s, scope, a.id, 1),
                                )
                              }
                            >
                              <ArrowDown size={15} />
                              Mover para baixo
                            </Button>
                            {a.status === "Rascunho" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setConfirm({ action: "validate", id: a.id })
                                }
                              >
                                Revisar vencedor
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setConfirm({ action: "delete", id: a.id })
                              }
                            >
                              <Trash2 size={15} />
                              Excluir
                            </Button>
                          </>
                        )}
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>
            {!prepared.length && (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm">
                Nenhum reconhecimento preparado nesta competência.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <details className="rounded-xl border p-3">
              <summary className="cursor-pointer text-sm font-semibold">
                Categorias e campanhas
              </summary>
              <div className="mt-3 flex flex-wrap gap-2">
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
                    size="sm"
                    variant="outline"
                    onClick={() => setCategory(c)}
                  >
                    {c.name}
                  </Button>
                ))}
                {state.campaigns.map((c) => (
                  <Button
                    key={c.id}
                    size="sm"
                    variant="outline"
                    onClick={() => setCampaign(c)}
                  >
                    {c.name}
                  </Button>
                ))}
              </div>
            </details>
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
            key={`${draft.id ?? "new"}:${draft.month}`}
            state={state}
            initial={draft}
            save={async (a, cat) => {
              const ok = await act((s) => {
                const old = s.awards.find((x) => x.id === a.id),
                  base =
                    old?.status === "Validado"
                      ? reopenPreparation(s, scope, a.id)
                      : s;
                const preparedState = ensureSeason(base),
                  camp = preparedState.campaigns.find(
                    (x) =>
                      x.year === Number(a.month.slice(0, 4)) &&
                      x.semester === (Number(a.month.slice(5)) <= 6 ? 1 : 2),
                  );
                if (!camp)
                  throw Error(
                    "Configure uma campanha para o semestre selecionado.",
                  );
                return saveAward(
                  preparedState,
                  scope,
                  {
                    ...a,
                    phrase: a.message,
                    photo: s.people.find((p) => p.id === a.person)?.photo ?? "",
                    source: undefined,
                  },
                  cat,
                  camp.id,
                );
              }, "Rascunho salvo. Reconhecimento ainda não publicado.");
              if (ok) {
                setDraft(undefined);
                setCeremonyMonth(a.month);
              }
              return ok;
            }}
          />
        </Modal>
      )}
      {management && confirm && (
        <Modal
          title={
            confirm.action === "publish"
              ? "Liberar reconhecimentos?"
              : confirm.action === "delete"
                ? "Excluir reconhecimento preparado?"
                : "Revisar vencedor?"
          }
          close={() => setConfirm(undefined)}
        >
          <p className="mb-4 text-sm">
            {confirm.action === "publish"
              ? `${confirm.ids.length} reconhecimentos de ${periodLabel(confirm.month)} ficarão disponíveis no Hall e nas notificações demonstrativas dos homenageados.`
              : "Confirme para continuar. Os reconhecimentos publicados serão preservados."}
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
                const ok = await act(
                  (s) => {
                    if (confirm.action === "publish")
                      return releaseCeremony(
                        s,
                        scope,
                        confirm.month,
                        confirm.ids,
                        true,
                      );
                    if (confirm.action === "validate")
                      return validateAward(s, scope, confirm.id);
                    const a = s.awards.find((a) => a.id === confirm.id);
                    return deletePreparation(
                      a?.status === "Validado"
                        ? reopenPreparation(s, scope, confirm.id)
                        : s,
                      scope,
                      confirm.id,
                    );
                  },
                  confirm.action === "publish"
                    ? "Reconhecimentos liberados."
                    : "Alteração salva.",
                );
                if (ok) {
                  if (confirm.action === "publish") {
                    setSelection("");
                    setTab("Destaques do Mês");
                  }
                  setConfirm(undefined);
                }
              }}
            >
              {confirm.action === "publish"
                ? "Liberar reconhecimentos"
                : "Confirmar"}
            </Button>
          </div>
        </Modal>
      )}
      {detail && (
        <Modal
          title={
            detail.status === "Publicado"
              ? "Detalhe da conquista"
              : "Pré-visualização privada"
          }
          close={() => setDetail(undefined)}
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <Portrait
              photo={
                state.people.find((p) => p.id === detail.person)?.photo ||
                detail.photo
              }
              name={
                state.people.find((p) => p.id === detail.person)?.name ??
                "Profissional"
              }
              className="aspect-square size-24 rounded-full"
            />
            <Trophy className="text-[#C4A064]" />
            <h3 className="text-2xl font-semibold">
              {state.people.find((p) => p.id === detail.person)?.name}
            </h3>
            <p className="font-medium">
              {detail.category.name} · {periodLabel(detail.month)}
            </p>
            <p className="whitespace-pre-wrap leading-7">{detail.message}</p>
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
          awards={prepared}
          people={state.people}
          preview={preview}
          close={closeCeremony}
          sectorName={(id) => state.areas.find((a) => a.id === id)?.name ?? id}
          onRelease={(ids) => {
            closeCeremony();
            setConfirm({ action: "publish", month: ceremonyMonth, ids });
          }}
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
            className="aspect-square size-16 rounded-full"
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
