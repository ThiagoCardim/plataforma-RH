"use client";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ShieldCheck,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/fields";
import { Banner, Bar, Empty } from "./ui";
import { SurveyPanel } from "./editor";
import {
  limits,
  numeric,
  optionsOf,
  questionsOf,
  validateAnswers,
  type Answer,
} from "./engine";
import type { Questionnaire, Question } from "./model";
export function AnswerInput({
  question: q,
  value,
  change,
}: {
  question: Question;
  value?: Answer;
  change: (a: Answer) => void;
}) {
  if (q.type === "Resposta curta")
    return (
      <Input
        aria-label={q.title}
        maxLength={5000}
        value={typeof value === "string" ? value : ""}
        onChange={(e) => change(e.target.value)}
        placeholder="Sua resposta"
      />
    );
  if (q.type === "Resposta longa")
    return (
      <Textarea
        aria-label={q.title}
        rows={4}
        maxLength={5000}
        value={typeof value === "string" ? value : ""}
        onChange={(e) => change(e.target.value)}
        placeholder="Compartilhe sua percepção, sem identificar pessoas."
      />
    );
  if (numeric(q)) {
    const [min, max] = limits(q);
    return (
      <fieldset>
        <legend className="sr-only">{q.title}</legend>
        <div className={`survey-scale ${max === 5 ? "survey-scale-five" : ""}`}>
          {Array.from({ length: max - min + 1 }, (_, i) => i + min).map((n) => (
            <label key={n} className={value === n ? "selected" : ""}>
              <input
                type="radio"
                name={"answer-" + q.id}
                checked={value === n}
                onChange={() => change(n)}
              />
              <strong>{n}</strong>
              {min === 1 && max === 5 && (
                <span>
                  {
                    [
                      "Discordo totalmente",
                      "Discordo parcialmente",
                      "Neutro",
                      "Concordo parcialmente",
                      "Concordo totalmente",
                    ][n - 1]
                  }
                </span>
              )}
            </label>
          ))}
        </div>
        {q.allowNotApplicable && min === 1 && max === 5 && (
          <label className="flex items-center gap-2 text-sm mt-4">
            <input
              type="radio"
              name={"answer-" + q.id}
              checked={value === "Não se aplica"}
              onChange={() => change("Não se aplica")}
            />
            Não se aplica
          </label>
        )}
        <div className="mt-3 flex justify-between gap-3 text-xs text-muted-foreground">
          <span>{q.lowLabel || "Menor avaliação"}</span>
          <span>{q.highLabel || "Maior avaliação"}</span>
        </div>
      </fieldset>
    );
  }
  return (
    <fieldset className="survey-choices">
      <legend className="sr-only">{q.title}</legend>
      {optionsOf(q).map((o, i) => {
        const multi = q.type === "Caixas de seleção",
          selected = multi
            ? Array.isArray(value) && value.includes(o)
            : value === o;
        return (
          <label key={i} className={selected ? "selected" : ""}>
            <input
              type={multi ? "checkbox" : "radio"}
              name={"answer-" + q.id}
              checked={selected}
              onChange={() =>
                change(
                  multi
                    ? selected
                      ? (value as string[]).filter((x) => x !== o)
                      : [...(Array.isArray(value) ? value : []), o]
                    : o,
                )
              }
            />
            <span>{o}</span>
            {selected && <Check size={16} />}
          </label>
        );
      })}
    </fieldset>
  );
}
export function ResponseFlow({
  record: r,
  preview = false,
  send,
  close,
}: {
  record: Questionnaire;
  preview?: boolean;
  send?: (a: Record<string, Answer>) => Promise<void>;
  close: () => void;
}) {
  const qs = questionsOf(r),
    [at, setAt] = useState(0),
    [answers, setAnswers] = useState<Record<string, Answer>>({}),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  const q = qs[at],
    sections = r.published?.sections ?? r.sections,
    section = sections.find((s) => s.questions.some((x) => x.id === q?.id));
  function next() {
    try {
      validateAnswers(
        {
          ...r,
          published: undefined,
          sections: [
            {
              id: "preview",
              title: "Pergunta",
              description: "",
              questions: [q],
            },
          ],
        },
        { ...(answers[q.id] === undefined ? {} : { [q.id]: answers[q.id] }) },
      );
      setError("");
      if (at < qs.length - 1) setAt(at + 1);
      else {
        validateAnswers(r, answers);
        setConfirm(true);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }
  if (done)
    return (
      <div className="survey-thanks">
        <CheckCircle2 size={56} />
        <h2>
          {preview ? "Prévia concluída" : "Obrigada por compartilhar sua voz!"}
        </h2>
        <p>
          {preview
            ? "Nenhuma resposta foi salva."
            : "Sua participação foi registrada nesta demonstração. Cada percepção ajuda a construir uma YouCon melhor."}
        </p>
        <Button onClick={close}>Voltar às pesquisas</Button>
      </div>
    );
  return (
    <div className="survey-response">
      <Banner title="Sua voz importa." description={r.title} />
      <div className="survey-privacy">
        <ShieldCheck size={18} />
        <p>
          {preview
            ? "Prévia interativa · nenhum envio será salvo."
            : "Demonstração com dados fictícios. Use apenas respostas de teste. A proteção real do anonimato dependerá da integração segura."}
        </p>
      </div>
      {r.instructions && <p className="text-sm">{r.instructions}</p>}
      {qs.length ? (
        <section className="survey-response-question">
          <div className="flex justify-between text-xs mb-3">
            <strong>
              Pergunta {at + 1} de {qs.length}
            </strong>
            <span>{Math.round(((at + 1) / qs.length) * 100)}%</span>
          </div>
          <Bar value={((at + 1) / qs.length) * 100} />
          <p className="survey-section-label mt-6">{section?.title}</p>
          <h3 className="mt-2 mb-4 text-xl font-semibold">
            {q.title}
            {q.required && <span className="text-primary"> *</span>}
          </h3>
          {q.description && (
            <p className="mb-4 text-sm text-muted-foreground">
              {q.description}
            </p>
          )}
          <AnswerInput
            question={q}
            value={answers[q.id]}
            change={(v) => setAnswers({ ...answers, [q.id]: v })}
          />
          {error && (
            <p role="alert" className="survey-error mt-4">
              {error}
            </p>
          )}
          <div className="mt-7 flex justify-between gap-2">
            <Button
              variant="ghost"
              disabled={!at || busy}
              onClick={() => {
                setAt(at - 1);
                setError("");
              }}
            >
              <ArrowLeft size={16} />
              Voltar
            </Button>
            <Button onClick={next} disabled={busy}>
              {at === qs.length - 1 ? "Revisar envio" : "Continuar"}
              <ArrowRight size={16} />
            </Button>
          </div>
        </section>
      ) : (
        <Empty>
          Adicione perguntas ao questionário para visualizar a experiência de
          resposta.
        </Empty>
      )}
      {confirm && (
        <SurveyPanel
          title={preview ? "Concluir pré-visualização" : "Confirmar envio"}
          close={() => setConfirm(false)}
        >
          <p className="text-sm">
            {preview
              ? "Finalizar esta prévia sem salvar respostas?"
              : "Enviar suas respostas de teste? Após o envio, não será possível participar novamente desta aplicação."}
          </p>
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirm(false)}
            >
              Revisar respostas
            </Button>
            <Button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (!preview) await send?.(answers);
                  setConfirm(false);
                  setDone(true);
                } catch (e) {
                  setError((e as Error).message);
                  setConfirm(false);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Send size={15} />
              {busy
                ? "Enviando…"
                : preview
                  ? "Concluir prévia"
                  : "Confirmar envio"}
            </Button>
          </div>
        </SurveyPanel>
      )}
    </div>
  );
}
