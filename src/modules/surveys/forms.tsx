"use client";
import { useState } from "react";
import { Plus, Trash2, Save, Send, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uid, dateNow, type Scope } from "../career/model";
import {
  Upload,
  FileControls,
} from "../people/components/document-file-controls";
import { Field, Area, Pick, IconAction, Status, Empty } from "./ui";
import { SurveyPanel } from "./editor";
import {
  dateLabel,
  methodology,
  dimensionsOf,
  questionsOf,
  initiativeStatuses,
  type Historical,
  type Initiative,
  type Improvement,
  type SurveyData,
} from "./engine";
export function HistoricalForm({
  initial,
  error,
  save,
  close,
}: {
  initial?: Historical;
  error: string;
  save: (h: Historical) => void;
  close: () => void;
}) {
  const [h, set] = useState<Historical>(
    () =>
      initial ?? {
        id: uid(),
        title: "",
        year: new Date().getFullYear(),
        semester: 1,
        eligible: 0,
        participants: 0,
        dimensions: [],
        questions: [],
        methodology: "",
        notes: "",
      },
  );
  const patch = (p: Partial<Historical>) => set({ ...h, ...p });
  const opt = (v: string) => (v === "" ? undefined : Number(v));
  return (
    <SurveyPanel
      title={
        initial ? "Editar resultado histórico" : "Cadastrar resultado histórico"
      }
      close={close}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save(h);
        }}
      >
        {error && (
          <p className="survey-error" role="alert">
            {error}
          </p>
        )}
        <div className="survey-grid-fields">
          <div className="full">
            <Field
              label="Nome da pesquisa"
              value={h.title}
              required
              change={(title) => patch({ title })}
            />
          </div>
          <Field
            label="Ano"
            type="number"
            value={h.year}
            min={2000}
            max={new Date().getFullYear() + 1}
            change={(v) => patch({ year: +v })}
          />
          <Pick
            label="Semestre"
            value={String(h.semester)}
            options={[
              { id: "1", name: "1º semestre" },
              { id: "2", name: "2º semestre" },
            ]}
            change={(v) => patch({ semester: +v as 1 | 2 })}
          />
          <Field
            label="Profissionais elegíveis"
            type="number"
            min={0}
            value={h.eligible}
            change={(v) => patch({ eligible: +v })}
          />
          <Field
            label="Participantes"
            type="number"
            min={0}
            value={h.participants}
            change={(v) => patch({ participants: +v })}
          />
          <Field
            label="eNPS (opcional)"
            type="number"
            min={-100}
            max={100}
            value={h.enps ?? ""}
            change={(v) => patch({ enps: opt(v) })}
          />
          <Field
            label="Satisfação geral (%)"
            type="number"
            min={0}
            max={100}
            value={h.satisfaction ?? ""}
            change={(v) => patch({ satisfaction: opt(v) })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {(["promoters", "neutrals", "detractors"] as const).map((key, i) => (
            <Field
              key={key}
              label={["Promotores (%)", "Neutros (%)", "Detratores (%)"][i]}
              type="number"
              min={0}
              max={100}
              value={h[key] ?? ""}
              change={(v) => patch({ [key]: opt(v) })}
            />
          ))}
        </div>
        {(["dimensions", "questions"] as const).map((key, idx) => (
          <section className="survey-panel" key={key}>
            <h3>
              {idx ? "Resultados por pergunta" : "Resultados por dimensão"}
            </h3>
            <div className="space-y-3 mt-3">
              {h[key].map((d, i) => (
                <div key={i} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Field
                      label={idx ? "Pergunta" : "Dimensão"}
                      value={d.name}
                      change={(name) =>
                        patch({
                          [key]: h[key].map((x, j) =>
                            i === j ? { ...x, name } : x,
                          ),
                        })
                      }
                    />
                  </div>
                  <div className="w-28">
                    <Field
                      label="Favoráveis (%)"
                      type="number"
                      min={0}
                      max={100}
                      value={d.value ?? ""}
                      change={(v) =>
                        patch({
                          [key]: h[key].map((x, j) =>
                            i === j ? { ...x, value: opt(v) } : x,
                          ),
                        })
                      }
                    />
                  </div>
                  <IconAction
                    label="Remover resultado"
                    click={() =>
                      patch({ [key]: h[key].filter((_, j) => j !== i) })
                    }
                  >
                    <Trash2 size={15} />
                  </IconAction>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  patch({ [key]: [...h[key], { name: "", value: undefined }] })
                }
              >
                <Plus size={14} />
                Adicionar {idx ? "pergunta" : "dimensão"}
              </Button>
            </div>
          </section>
        ))}
        <Pick
          label="Metodologia de satisfação"
          value={h.methodology === methodology ? methodology : "other"}
          change={(v) =>
            patch({ methodology: v === methodology ? methodology : "" })
          }
          options={[
            { id: "other", name: "Outra metodologia / descrever" },
            { id: methodology, name: "Favoráveis 4 e 5 · escala de 5 pontos" },
          ]}
        />
        {h.methodology !== methodology && (
          <Area
            label="Metodologia utilizada"
            required
            value={h.methodology}
            change={(v) => patch({ methodology: v })}
          />
        )}
        <Area
          label="Observações"
          value={h.notes}
          change={(notes) => patch({ notes })}
        />
        <p className="survey-chart-note">
          Dados ausentes permanecem vazios. Somente metodologias equivalentes
          serão comparadas. Resultados com menos de cinco participantes ficam
          protegidos.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit">
            <Save size={15} />
            Salvar histórico
          </Button>
        </div>
      </form>
    </SurveyPanel>
  );
}
export const freshInitiative = (): Initiative => ({
  id: uid(),
  title: "",
  description: "",
  survey: "",
  dimension: "",
  question: "",
  owner: "",
  due: dateNow(),
  priority: "Média",
  status: "Pendente",
  evidence: "",
  files: [],
  history: [],
});
export function InitiativeForm({
  initial,
  data,
  scope,
  owners,
  error,
  save,
  close,
  remove,
  publish,
}: {
  initial: Initiative;
  data: SurveyData;
  scope: Scope;
  owners: string[];
  error: string;
  save: (i: Initiative) => void;
  close: () => void;
  remove?: () => void;
  publish?: () => void;
}) {
  const [i, set] = useState(() => structuredClone(initial));
  const patch = (p: Partial<Initiative>) => set({ ...i, ...p }),
    r = data.records.find((r) => r.id === i.survey);
  return (
    <SurveyPanel
      title={
        data.initiatives.some((x) => x.id === i.id)
          ? "Acompanhamento da iniciativa"
          : "Nova iniciativa"
      }
      close={close}
      side
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save(i);
        }}
      >
        {error && (
          <p className="survey-error" role="alert">
            {error}
          </p>
        )}
        <div className="flex gap-2 items-center justify-between">
          <Status value={i.status} />
          <span className="text-xs text-muted-foreground">
            Gestão · {scope.name}
          </span>
        </div>
        <Field
          label="Título"
          required
          value={i.title}
          change={(title) => patch({ title })}
        />
        <Area
          label="Descrição"
          required
          value={i.description}
          change={(description) => patch({ description })}
        />
        <div className="survey-grid-fields">
          <Pick
            label="Origem"
            value={i.survey}
            change={(survey) => patch({ survey, dimension: "", question: "" })}
            options={[
              { id: "", name: "Iniciativa independente" },
              ...data.records
                .filter((r) => r.kind === "Pesquisa")
                .map((r) => ({
                  id: r.id,
                  name: r.title + " · " + (r.reference ?? ""),
                })),
            ]}
          />
          <Pick
            label="Dimensão"
            value={i.dimension}
            change={(dimension) => patch({ dimension, question: "" })}
            options={[
              { id: "", name: "Todas / não se aplica" },
              ...(r
                ? dimensionsOf(r).map((d) => ({ id: d.id, name: d.title }))
                : []),
            ]}
          />
          <div className="full">
            <Pick
              label="Pergunta vinculada"
              value={i.question}
              change={(question) => patch({ question })}
              options={[
                { id: "", name: "Não vincular pergunta" },
                ...(r
                  ? questionsOf(r)
                      .filter(
                        (q) => !i.dimension || q.dimension === i.dimension,
                      )
                      .map((q) => ({ id: q.id, name: q.title }))
                  : []),
              ]}
            />
          </div>
          <label className="survey-field">
            <span>Responsável *</span>
            <input
              className="rounded-lg border p-2.5 text-sm w-full min-w-0"
              list="survey-owners"
              required
              value={i.owner}
              onChange={(e) => patch({ owner: e.target.value })}
            />
            <datalist id="survey-owners">
              {owners.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </label>
          <Field
            label="Prazo"
            required
            type="date"
            value={i.due}
            change={(due) => patch({ due })}
          />
          <Pick
            label="Prioridade"
            value={i.priority}
            options={["Baixa", "Média", "Alta"].map((id) => ({ id, name: id }))}
            change={(priority) =>
              patch({ priority: priority as Initiative["priority"] })
            }
          />
          <Pick
            label="Situação"
            value={i.status}
            options={initiativeStatuses.map((id) => ({ id, name: id }))}
            change={(status) =>
              patch({ status: status as Initiative["status"] })
            }
          />
        </div>
        <Area
          label="Acompanhamento e evidências"
          value={i.evidence}
          change={(evidence) => patch({ evidence })}
        />
        <Upload
          label="Anexar evidência"
          onFile={(f) => patch({ files: [...i.files, f] })}
        />
        {i.files.map((f, n) => (
          <div className="survey-upload-row" key={n}>
            <Paperclip size={14} />
            <span className="flex-1 min-w-0">{f.name}</span>
            <FileControls file={f} />
            <IconAction
              label={`Remover ${f.name}`}
              click={() => patch({ files: i.files.filter((_, j) => j !== n) })}
            >
              <Trash2 size={14} />
            </IconAction>
          </div>
        ))}
        <details className="survey-history-item">
          <summary>Histórico de acompanhamento</summary>
          <div>
            {i.history.length ? (
              i.history
                .slice()
                .reverse()
                .map((h, n) => (
                  <div className="survey-initiative-history" key={n}>
                    <strong>{dateLabel(h.date)}</strong>
                    <p>{h.text}</p>
                    {h.note && (
                      <p className="whitespace-pre-wrap mt-1">{h.note}</p>
                    )}
                    {h.files?.map((f, index) => (
                      <div className="survey-upload-row" key={index}>
                        <span className="flex-1">{f.name}</span>
                        <FileControls file={f} />
                      </div>
                    ))}
                  </div>
                ))
            ) : (
              <Empty>Nenhum acompanhamento registrado.</Empty>
            )}
          </div>
        </details>
        <div className="flex flex-wrap justify-end gap-2">
          {remove && (
            <Button type="button" variant="ghost" onClick={remove}>
              <Trash2 size={14} />
              Excluir
            </Button>
          )}
          {publish && (
            <Button type="button" variant="outline" onClick={publish}>
              <Send size={14} />
              Divulgar melhoria
            </Button>
          )}
          <Button type="submit">
            <Save size={15} />
            Salvar iniciativa
          </Button>
        </div>
      </form>
    </SurveyPanel>
  );
}
export function PublicationForm({
  initial,
  initiative,
  error,
  save,
  close,
  remove,
}: {
  initial?: Improvement;
  initiative: Initiative;
  error: string;
  save: (p: Improvement) => void;
  close: () => void;
  remove?: () => void;
}) {
  const [p, set] = useState<Improvement>(
      () =>
        initial ?? {
          id: uid(),
          initiative: initiative.id,
          title: initiative.title,
          description: "",
          category: "Melhoria",
          date: dateNow(),
          status: initiative.status,
        },
    ),
    [confirm, setConfirm] = useState(false);
  const patch = (v: Partial<Improvement>) => set({ ...p, ...v });
  return (
    <SurveyPanel title="Divulgar melhoria" close={close}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setConfirm(true);
        }}
      >
        {error && (
          <p className="survey-error" role="alert">
            {error}
          </p>
        )}
        <p className="survey-privacy">
          Publique somente informações institucionais. Não inclua respostas,
          comentários ou registros internos.
        </p>
        <Field
          label="Título público"
          required
          value={p.title}
          change={(title) => patch({ title })}
        />
        <Area
          label="Descrição pública"
          required
          value={p.description}
          change={(description) => patch({ description })}
        />
        <div className="survey-grid-fields">
          <Field
            label="Categoria"
            required
            value={p.category}
            change={(category) => patch({ category })}
          />
          <Field
            label="Data"
            required
            type="date"
            value={p.date}
            change={(date) => patch({ date })}
          />
          <Pick
            label="Situação divulgada"
            value={p.status}
            options={initiativeStatuses.map((id) => ({ id, name: id }))}
            change={(status) => patch({ status })}
          />
        </div>
        <Upload
          label="Adicionar imagem (opcional)"
          onFile={(image) => patch({ image })}
        />
        {p.image && (
          <div className="survey-upload-row">
            <span className="flex-1">{p.image.name}</span>
            <FileControls file={p.image} />
            <IconAction
              label="Remover imagem"
              click={() => patch({ image: undefined })}
            >
              <Trash2 size={14} />
            </IconAction>
          </div>
        )}
        <div className="flex justify-end gap-2">
          {remove && (
            <Button type="button" variant="ghost" onClick={remove}>
              Retirar publicação
            </Button>
          )}
          <Button type="submit">
            <Send size={15} />
            Revisar e publicar
          </Button>
        </div>
      </form>
      {confirm && (
        <SurveyPanel
          title="Confirmar divulgação"
          close={() => setConfirm(false)}
        >
          <h3 className="font-semibold">{p.title}</h3>
          <p className="text-sm whitespace-pre-wrap">{p.description}</p>
          <p className="text-xs text-muted-foreground">
            Esta publicação ficará visível no mural Você falou, nós fizemos.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Voltar
            </Button>
            <Button
              onClick={() => {
                setConfirm(false);
                save(p);
              }}
            >
              Confirmar publicação
            </Button>
          </div>
        </SurveyPanel>
      )}
    </SurveyPanel>
  );
}
