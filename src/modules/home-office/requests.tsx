"use client";
import { useState } from "react";
import { ArrowUpRight, CalendarDays, Clock3, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/fields";
import { type State, type Exception, type Scope } from "./model";
import { Avatar, StatusBadge, dateLabel, stamp } from "./components";
import { Modal } from "../onboarding/components";
export const requestLabel = (e: Exception) =>
  e.status === "Autorizado"
    ? "Aprovada"
    : e.status === "Cancelado"
      ? "Cancelada"
      : e.status;
export function RequestList({
  state,
  items,
  open,
}: {
  state: State;
  items: Exception[];
  open: (e: Exception) => void;
}) {
  return (
    <div className="space-y-2">
      {items.map((e) => {
        const p = state.people.find((p) => p.id === e.person)!;
        return (
          <button
            key={e.id}
            onClick={() => open(e)}
            className="home-request-row group grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border bg-white p-4 text-left shadow-sm transition-colors hover:border-orange-300 md:grid-cols-[auto_minmax(140px,1fr)_180px_minmax(160px,1.5fr)_auto_auto]"
          >
            <Avatar name={p.name} />
            <span>
              <strong className="block text-sm">{p.name}</strong>
              <span className="text-xs">{p.sector}</span>
            </span>
            <span className="hidden text-sm md:block">
              <span className="flex items-center gap-1.5">
                <CalendarDays size={14} />
                {dateLabel(e.date)}
              </span>
              <span className="mt-1 block text-xs">
                {e.period === "Dia completo" ? "Integral" : e.period}
              </span>
            </span>
            <span className="hidden truncate text-sm md:block">{e.reason}</span>
            <StatusBadge text={requestLabel(e)} />
            <ArrowUpRight
              className="hidden text-stone-400 group-hover:text-primary md:block"
              size={17}
            />
          </button>
        );
      })}
      {!items.length && (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <Clock3 className="mx-auto mb-3 text-stone-400" />
          <p className="text-sm">Nenhuma solicitação encontrada.</p>
        </div>
      )}
    </div>
  );
}
export function RequestDetails({
  item,
  person,
  scope,
  today,
  feedback,
  close,
  decide,
  cancel,
  canCancel,
}: {
  item: Exception;
  person: State["people"][number];
  scope: Scope;
  today: string;
  feedback: React.ReactNode;
  close: () => void;
  decide: (approve: boolean, note: string) => boolean | Promise<boolean>;
  cancel: () => void;
  canCancel: boolean;
}) {
  const [note, setNote] = useState(""),
    [error, setError] = useState("");
  async function finish(approve: boolean) {
    if (!approve && !note.trim()) {
      setError("Informe o motivo da recusa.");
      return;
    }
    if (await decide(approve, note)) close();
  }
  return (
    <Modal title="Solicitação de Home Office" close={close}>
      {feedback}
      <div className="space-y-5">
        <header className="flex items-center gap-3">
          <Avatar name={person.name} />
          <div className="flex-1">
            <h3 className="font-semibold">{person.name}</h3>
            <p className="text-sm">{person.sector}</p>
          </div>
          <StatusBadge text={requestLabel(item)} />
        </header>
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-4">
          <div>
            <p className="text-xs">Data</p>
            <strong className="text-sm">{dateLabel(item.date)}</strong>
          </div>
          <div>
            <p className="text-xs">Período</p>
            <strong className="text-sm">
              {item.period === "Dia completo" ? "Integral" : item.period}
            </strong>
          </div>
        </div>
        <section>
          <h4 className="mb-1 text-sm font-semibold">Motivo</h4>
          <p className="whitespace-pre-wrap text-sm">{item.reason}</p>
        </section>
        <p className="text-xs">Solicitada em {stamp(item.at)}</p>
        {item.approvedName && (
          <section className="rounded-xl border bg-stone-50 p-4">
            <h4 className="mb-2 text-sm font-semibold">Decisão e parecer</h4>
            <p className="whitespace-pre-wrap text-sm">
              {item.decisionNote || "Sem observações adicionais."}
            </p>
            <p className="mt-3 text-xs">
              {item.approvedName}
              {item.approvedAt ? ` · ${stamp(item.approvedAt)}` : ""}
            </p>
          </section>
        )}
        {scope.mode === "rh" && item.status === "Pendente" && (
          <section className="space-y-3 border-t pt-4">
            <label className="block text-sm font-medium">
              Parecer
              <Textarea
                aria-label="Parecer do RH"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setError("");
                }}
                placeholder="Obrigatório para recusar; opcional para aprovar."
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {item.date < today && (
              <p className="text-sm">
                A data já passou. A solicitação pode ser recusada; para outra
                data, faça uma nova solicitação.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button disabled={item.date < today} onClick={() => finish(true)}>
                <Check />
                Aprovar
              </Button>
              <Button variant="outline" onClick={() => finish(false)}>
                <X />
                Recusar
              </Button>
            </div>
          </section>
        )}
        {canCancel &&
          (scope.mode === "rh" || person.user === scope.user) &&
          ["Pendente", "Autorizado"].includes(item.status) && (
            <Button variant="ghost" onClick={cancel}>
              Cancelar solicitação
            </Button>
          )}
      </div>
    </Modal>
  );
}
