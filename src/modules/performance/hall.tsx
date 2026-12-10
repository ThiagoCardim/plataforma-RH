"use client";
import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import { Trophy, Plus, Play, MoreHorizontal, Settings2 } from "lucide-react";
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
  deletePreparation,
  reopenPreparation,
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
    [month, setMonth] = useState(dateNow().slice(0, 7)),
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
      <HallViews
        state={state}
        scope={scope}
        tab={tab}
        navigate={setTab}
        month={month}
        setMonth={setMonth}
        open={setDetail}
      />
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
              className="aspect-square size-24 rounded-full"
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
