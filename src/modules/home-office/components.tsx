"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Trash2,
  CheckCircle2,
  Clock3,
  MessageSquare,
} from "lucide-react";
import {
  type Scope,
  type Occurrence,
  type Payload,
  type Report,
  type Person,
  day,
  blank,
  requiredPeriods,
  canReview,
  submissionStatus,
  reviewStatus,
} from "./model";
export const dateLabel = (d: string) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
export const stamp = (d: string) =>
  new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
export function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-orange-100 bg-orange-50 text-xs font-semibold text-orange-800">
      {name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
export function StatusBadge({ text }: { text: string }) {
  return (
    <Badge
      className={
        text === "Validado" || text === "Autorizado" || text === "Aprovada"
          ? "border-emerald-100 bg-emerald-50 text-emerald-800"
          : text === "Não entregue no prazo" ||
              text === "Recusada" ||
              text === "Recusado"
            ? "border-rose-100 bg-rose-50 text-rose-800"
            : text === "Em esclarecimento" ||
                text === "Ajustes solicitados" ||
                text === "Pendente"
              ? "border-amber-100 bg-amber-50 text-amber-800"
              : ""
      }
    >
      {text}
    </Badge>
  );
}
export function ReportPanel({
  scope,
  person,
  occ,
  report,
  active,
  now,
  save,
  note,
  review,
}: {
  scope: Scope;
  person: Person;
  occ: Occurrence;
  report?: Report;
  active: boolean;
  now: Date;
  save: (payload: Payload, submit: boolean) => boolean | Promise<boolean>;
  note: (text: string) => boolean | Promise<boolean>;
  review: (
    action: "approve" | "clarify" | "comment" | "reject",
    text: string,
  ) => boolean | Promise<boolean>;
}) {
  const [payload, set] = useState<Payload>(() =>
    structuredClone(report?.draft ?? blank(occ.period)),
  );
  const [comment, setComment] = useState("");
  const own = person.user === scope.user;
  const writable =
    own &&
    active &&
    occ.date === day(now) &&
    !report?.original &&
    occ.status === "Autorizado" &&
    occ.requiresReport;
  const displayed = report?.original?.payload ?? payload;
  const edit = (id: string, patch: Partial<Payload["activities"][number]>) =>
    set((p) => ({
      ...p,
      activities: p.activities.map((a) =>
        a.id === id ? { ...a, ...patch } : a,
      ),
    }));
  const allowedReview = active && !!report && canReview(scope, person, report);
  const late = !report?.original && occ.date < day(now) && active;
  return (
    <div className="space-y-5">
      <p className="inline-flex rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold">
        {writable
          ? "Preenchimento"
          : allowedReview
            ? "Análise do relatório"
            : "Consulta"}
      </p>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex gap-3">
          <Avatar name={person.name} />
          <div>
            <h3 className="text-lg font-semibold">{person.name}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {dateLabel(occ.date)} · {occ.period} · {person.sector}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge text={submissionStatus(occ, report, now, active)} />
          {report?.original && (
            <StatusBadge text={reviewStatus(report, person)} />
          )}
        </div>
      </header>
      <div className="rounded-xl border bg-card p-4 text-xs leading-5">
        <p>
          {report?.original
            ? `Envio original de ${report.original.name} em ${stamp(report.original.at)}. Este conteúdo permanece preservado.`
            : writable
              ? "Envie hoje até 23h59 de Brasília. Você pode salvar rascunhos durante o dia."
              : !active
                ? "Ocorrência alterada ou cancelada. O registro anterior está preservado e não gera nova obrigação."
                : late
                  ? "O prazo do envio original encerrou. Uma justificativa posterior não apaga o atraso."
                  : "O preenchimento fica disponível no próprio dia do home office autorizado."}
        </p>
      </div>
      {requiredPeriods(occ.period).map((period) => (
        <section
          className="space-y-3 rounded-xl border bg-card p-4"
          key={period}
        >
          <h4 className="flex items-center gap-2 font-semibold">
            <Clock3 size={16} className="text-primary" />
            {period}
          </h4>
          {displayed.activities
            .filter((a) => a.period === period)
            .map((a, i) => (
              <div
                key={a.id}
                className="space-y-3 rounded-lg border bg-background p-4"
              >
                {writable ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-xs font-semibold">
                        Atividade {i + 1}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Remover atividade ${period} ${i + 1}`}
                        disabled={
                          payload.activities.filter((x) => x.period === period)
                            .length <= 1
                        }
                        onClick={() =>
                          set({
                            ...payload,
                            activities: payload.activities.filter(
                              (x) => x.id !== a.id,
                            ),
                          })
                        }
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <label className="block text-xs">
                      Atividade, projeto ou demanda
                      <Input
                        aria-label={`Projeto ${period} ${i + 1}`}
                        value={a.project}
                        onChange={(e) =>
                          edit(a.id, { project: e.target.value })
                        }
                        placeholder="Ex.: projeto Aurora — revisão da etapa inicial"
                      />
                    </label>
                    <label className="block text-xs">
                      O que realizei
                      <Textarea
                        aria-label={`Trabalho ${period} ${i + 1}`}
                        value={a.work}
                        onChange={(e) => edit(a.id, { work: e.target.value })}
                        placeholder="Descreva objetivamente o trabalho realizado."
                      />
                    </label>
                    <label className="block text-xs">
                      Resultado ou avanço
                      <Textarea
                        aria-label={`Resultado ${period} ${i + 1}`}
                        value={a.result}
                        onChange={(e) => edit(a.id, { result: e.target.value })}
                        placeholder="O que avançou ou foi concluído?"
                      />
                    </label>
                    <label className="block text-xs">
                      Link ou referência (opcional)
                      <Input
                        aria-label={`Referência ${period} ${i + 1}`}
                        value={a.reference}
                        onChange={(e) =>
                          edit(a.id, { reference: e.target.value })
                        }
                        placeholder="https://…"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <h5 className="text-sm font-semibold">
                      {a.project || "Atividade não preenchida"}
                    </h5>
                    <p className="whitespace-pre-wrap text-sm leading-6">
                      {a.work || "Sem descrição."}
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-6">
                      <strong>Resultado:</strong> {a.result || "Não informado."}
                    </p>
                    {/^https?:\/\//i.test(a.reference) && (
                      <a
                        href={a.reference}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary underline"
                      >
                        Abrir referência da entrega
                      </a>
                    )}
                  </>
                )}
              </div>
            ))}
          {writable && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                set({
                  ...payload,
                  activities: [
                    ...payload.activities,
                    {
                      id: crypto.randomUUID(),
                      period,
                      project: "",
                      work: "",
                      result: "",
                      reference: "",
                    },
                  ],
                })
              }
            >
              <Plus />
              Atividade da {period.toLowerCase()}
            </Button>
          )}
        </section>
      ))}
      <section className="rounded-xl border bg-card p-4">
        {writable ? (
          <>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={payload.hasBlocker}
                onChange={(e) =>
                  set({ ...payload, hasBlocker: e.target.checked })
                }
              />
              Ficou alguma pendência ou impedimento?
            </label>
            {payload.hasBlocker && (
              <label className="mt-3 block text-xs">
                Explique brevemente
                <Textarea
                  aria-label="Pendências e impedimentos"
                  value={payload.blocker}
                  onChange={(e) => set({ ...payload, blocker: e.target.value })}
                />
              </label>
            )}
          </>
        ) : (
          <p className="whitespace-pre-wrap text-sm">
            <strong>Pendências:</strong>{" "}
            {displayed.hasBlocker
              ? displayed.blocker || "Não detalhadas."
              : "Nenhuma informada."}
          </p>
        )}
      </section>
      <section className="space-y-2 rounded-xl border p-4">
        <h4 className="font-semibold">Anexos</h4>
        {writable && (
          <label className="inline-flex cursor-pointer rounded-lg border px-3 py-2 text-sm">
            Adicionar arquivo
            <input
              type="file"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.some((f) => f.size > 10 * 1024 * 1024)) {
                  e.target.setCustomValidity("Use arquivos de até 10 MB.");
                  e.target.reportValidity();
                  return;
                }
                e.target.setCustomValidity("");
                set({
                  ...payload,
                  attachments: [
                    ...(payload.attachments ?? []),
                    ...files.map((f) => ({
                      id: crypto.randomUUID(),
                      name: f.name,
                      url: URL.createObjectURL(f),
                      size: f.size,
                    })),
                  ],
                });
              }}
            />
          </label>
        )}
        {(displayed.attachments ?? []).map((f) => (
          <div
            key={f.id}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <a
              href={f.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {f.name}
            </a>
            {writable && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  set({
                    ...payload,
                    attachments: payload.attachments?.filter(
                      (x) => x.id !== f.id,
                    ),
                  })
                }
              >
                Remover
              </Button>
            )}
          </div>
        ))}
      </section>
      {writable && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => save(payload, false)}>
            Salvar rascunho
          </Button>
          <Button onClick={() => save(payload, true)}>
            <CheckCircle2 />
            Enviar relatório de hoje
          </Button>
        </div>
      )}
      {allowedReview && (
        <section className="space-y-3 rounded-xl border border-orange-200 bg-accent p-4">
          <h4 className="font-semibold">
            {person.isLeader ? "Análise da Diretoria" : "Análise da liderança"}
          </h4>
          <label className="block text-xs">
            Observações
            <Textarea
              aria-label="Observações"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                if (await review("comment", comment)) setComment("");
              }}
            >
              Registrar comentário
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                if (await review("clarify", comment)) setComment("");
              }}
            >
              Solicitar ajustes
            </Button>
            <Button
              onClick={async () => {
                if (await review("approve", comment)) setComment("");
              }}
            >
              Validar relatório
            </Button>
            <Button
              variant="outline"
              className="text-destructive"
              onClick={async () => {
                if (await review("reject", comment)) setComment("");
              }}
            >
              Recusar relatório
            </Button>
          </div>
        </section>
      )}
      {own && report?.original && (
        <p className="text-xs text-muted-foreground">
          A revisão será feita por outro aprovador autorizado. Você não pode
          validar seu próprio relatório.
        </p>
      )}
      {own && active && (late || report?.clarification) && (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h4 className="flex items-center gap-2 font-semibold">
            <MessageSquare size={16} />
            {late ? "Justificativa de atraso" : "Complementação solicitada"}
          </h4>
          <p className="text-xs text-muted-foreground">
            {late
              ? "Este registro não será um envio original nem converterá o atraso em entrega pontual."
              : "Sua resposta será registrada separadamente, preservando o original e seu horário."}
          </p>
          <Textarea
            aria-label="Complementação ou justificativa"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <Button
            variant="outline"
            onClick={async () => {
              if (await note(comment)) setComment("");
            }}
          >
            {late ? "Registrar justificativa" : "Enviar complementação"}
          </Button>
        </section>
      )}
      <section className="rounded-xl border bg-card p-4">
        <h4 className="mb-4 font-semibold">Histórico e complementações</h4>
        {report?.notes.length ? (
          report.notes.map((n) => (
            <article
              key={n.id}
              className="mb-4 border-l-2 border-orange-200 pl-3"
            >
              <p className="text-xs font-semibold">{n.kind}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6">
                {n.text}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {n.name} · {stamp(n.at)}
              </p>
            </article>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">
            Nenhuma revisão ou complementação registrada.
          </p>
        )}
      </section>
    </div>
  );
}
