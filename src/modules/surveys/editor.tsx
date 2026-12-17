"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Plus,
  X,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  Settings,
  Save,
  FileQuestion,
  Layers,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner, Field, Area, Pick, IconAction } from "./ui";
import { uid } from "../career/model";
import {
  newSection,
  newQuestion,
  surveyTypes,
  questionTypes,
  copyRecord,
  type Questionnaire,
  type Question,
  type Section,
} from "./model";
import { ResponseFlow } from "./respond";
import { limits, surveyStatuses, statusOf } from "./engine";
export function SurveyPanel({
  title,
  close,
  children,
  side = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  side?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current,
      opener = document.activeElement as HTMLElement | null;
    el?.showModal();
    return () => {
      el?.close();
      opener?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      className={`survey-dialog ${side ? "survey-drawer" : ""}`}
    >
      <header>
        <h2>{title}</h2>
        <IconAction label="Fechar painel" click={close}>
          <X size={18} />
        </IconAction>
      </header>
      <div className="survey-dialog-content">{children}</div>
    </dialog>
  );
}
export const move = <T,>(xs: T[], i: number, d: number) => {
  const result = [...xs],
    j = i + d;
  if (j < 0 || j >= xs.length) return xs;
  [result[i], result[j]] = [result[j], result[i]];
  return result;
};
export function OrderActions({
  label,
  index,
  total,
  change,
  duplicate,
  remove,
}: {
  label: string;
  index: number;
  total: number;
  change: (d: number) => void;
  duplicate?: () => void;
  remove?: () => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      <IconAction
        label={`Subir ${label}`}
        disabled={!index}
        click={() => change(-1)}
      >
        <ArrowUp size={14} />
      </IconAction>
      <IconAction
        label={`Descer ${label}`}
        disabled={index === total - 1}
        click={() => change(1)}
      >
        <ArrowDown size={14} />
      </IconAction>
      {duplicate && (
        <IconAction label={`Duplicar ${label}`} click={duplicate}>
          <Copy size={14} />
        </IconAction>
      )}
      {remove && (
        <IconAction label={`Excluir ${label}`} click={remove}>
          <Trash2 size={14} />
        </IconAction>
      )}
    </div>
  );
}
export function QuestionnairePreview({ record }: { record: Questionnaire }) {
  return <ResponseFlow record={record} preview close={() => {}} />;
}
export function QuestionnaireEditor({
  initial,
  error,
  save,
  cancel,
  saveModel,
}: {
  initial: Questionnaire;
  error: string;
  save: (r: Questionnaire) => void;
  cancel: () => void;
  saveModel?: (r: Questionnaire) => void;
}) {
  const [r, set] = useState(() => structuredClone(initial)),
    [selected, setSelected] = useState(initial.sections[0]?.id),
    [preview, setPreview] = useState(false),
    [settings, setSettings] = useState(!initial.title),
    [confirm, setConfirm] = useState<{ title: string; run: () => void }>();
  const locked = !!r.published;
  const patch = (p: Partial<Questionnaire>) => set((v) => ({ ...v, ...p }));
  const section = r.sections.find((s) => s.id === selected) ?? r.sections[0];
  const sectionPatch = (p: Partial<Section>) =>
    patch({
      sections: r.sections.map((s) =>
        s.id === section.id ? { ...s, ...p } : s,
      ),
    });
  const questionPatch = (id: string, p: Partial<Question>) =>
    sectionPatch({
      questions: section.questions.map((q) =>
        q.id === id ? { ...q, ...p } : q,
      ),
    });
  const addQuestion = (type: Question["type"]) => {
    const q = newQuestion();
    sectionPatch({
      questions: [
        ...section.questions,
        {
          ...q,
          type,
          min: type === "Escala de satisfação" ? 1 : 0,
          max: type === "Escala de satisfação" ? 5 : 10,
          lowLabel:
            type === "Escala de satisfação"
              ? "Discordo totalmente"
              : q.lowLabel,
          highLabel:
            type === "Escala de satisfação"
              ? "Concordo totalmente"
              : q.highLabel,
        },
      ],
    });
  };
  const addSection = () => {
    const s = newSection();
    patch({ sections: [...r.sections, s] });
    setSelected(s.id);
  };
  return (
    <div className="space-y-4">
      <div className="survey-editor-toolbar">
        <Button variant="ghost" onClick={cancel}>
          <ArrowLeft size={16} />
          Voltar
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">
            Editor de {r.kind === "Modelo" ? "modelo" : "questionário"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {r.title || "Nova pesquisa"}
          </p>
        </div>
        <Button variant="outline" onClick={() => setSettings(!settings)}>
          <Settings size={15} />
          Configurações
        </Button>
        <Button variant="outline" onClick={() => setPreview(!preview)}>
          <Eye size={15} />
          {preview ? "Voltar ao editor" : "Pré-visualizar"}
        </Button>
        {!locked && (
          <Button onClick={() => save(r)}>
            <Save size={15} />
            Salvar {r.kind === "Modelo" ? "modelo" : "pesquisa"}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="survey-error">
          {error}
        </p>
      )}
      {locked && (
        <div className="survey-privacy">
          <ShieldCheck size={17} />
          Versão publicada preservada. Duplique esta pesquisa para alterar
          perguntas ou público.
        </div>
      )}
      {settings && (
        <section className="survey-panel">
          <h3>Configurações da aplicação</h3>
          <fieldset
            disabled={locked}
            className="grid gap-3 md:grid-cols-2 mt-4"
          >
            <Field
              label="Título"
              required
              value={r.title}
              change={(title) => patch({ title })}
            />
            <Pick
              label="Tipo de pesquisa"
              value={r.type}
              change={(type) =>
                patch({
                  type: type as Questionnaire["type"],
                  audience:
                    type === "Pesquisa de Parceria (PJ)"
                      ? ["PJ"]
                      : type === "Clima Organizacional" || type === "eNPS"
                        ? ["CLT", "Estágio"]
                        : r.audience,
                })
              }
              options={surveyTypes.map((id) => ({ id, name: id }))}
            />
            <div className="md:col-span-2">
              <Area
                label="Descrição"
                required
                value={r.description}
                change={(description) => patch({ description })}
              />
            </div>
            <fieldset className="survey-audience">
              <legend>Público elegível</legend>
              {["CLT", "Estágio", "PJ"].map((a) => (
                <label key={a}>
                  <input
                    type="checkbox"
                    checked={r.audience.includes(a)}
                    onChange={(e) =>
                      patch({
                        audience: e.target.checked
                          ? [...r.audience, a]
                          : r.audience.filter((x) => x !== a),
                      })
                    }
                  />
                  {a}
                </label>
              ))}
            </fieldset>
            <Field
              label="Período de referência"
              value={r.reference ?? ""}
              change={(reference) => patch({ reference })}
              placeholder="1º semestre de 2027"
            />
            <Field
              label="Abertura"
              type="date"
              value={r.opening ?? ""}
              change={(opening) => patch({ opening })}
            />
            <Field
              label="Encerramento"
              type="date"
              value={r.deadline}
              change={(deadline) => patch({ deadline })}
            />
            <Field
              label="Periodicidade"
              value={r.periodicity}
              change={(periodicity) => patch({ periodicity })}
            />
            <Pick
              label={locked ? "Situação" : "Situação de preparação"}
              value={statusOf(r)}
              change={(status) =>
                patch({ status: status as Questionnaire["status"] })
              }
              options={(locked
                ? surveyStatuses
                : surveyStatuses.slice(0, 2)
              ).map((id) => ({ id, name: id }))}
            />
            <div className="md:col-span-2">
              <Area
                label="Instruções ao participante"
                value={r.instructions ?? ""}
                change={(instructions) => patch({ instructions })}
              />
            </div>
            <label className="flex gap-2 items-center text-sm">
              <input
                type="checkbox"
                checked={r.reminders ?? false}
                onChange={(e) => patch({ reminders: e.target.checked })}
              />
              Preparar lembretes aos participantes pendentes
            </label>
            <p className="text-xs text-muted-foreground">
              A publicação é manual. Nenhum lembrete real será enviado nesta
              demonstração.
            </p>
          </fieldset>
        </section>
      )}
      {preview ? (
        <ResponseFlow record={r} preview close={() => setPreview(false)} />
      ) : (
        <div className="survey-editor-grid">
          <aside className="survey-sections">
            <h3>
              <Layers size={16} />
              Seções
            </h3>
            {r.sections.map((s, i) => (
              <div key={s.id} className={section?.id === s.id ? "active" : ""}>
                <button type="button" onClick={() => setSelected(s.id)}>
                  {String(i + 1).padStart(2, "0")}. {s.title}
                </button>
                {!locked && (
                  <OrderActions
                    label={`seção ${i + 1}`}
                    index={i}
                    total={r.sections.length}
                    change={(d) => patch({ sections: move(r.sections, i, d) })}
                    duplicate={() => {
                      const cloned = {
                        ...structuredClone(s),
                        id: uid(),
                        title: s.title + " · cópia",
                        questions: s.questions.map((q) => ({
                          ...structuredClone(q),
                          id: uid(),
                        })),
                      };
                      patch({ sections: [...r.sections, cloned] });
                      setSelected(cloned.id);
                    }}
                    remove={
                      r.sections.length > 1
                        ? () =>
                            setConfirm({
                              title: "Excluir seção e suas perguntas?",
                              run: () => {
                                const list = r.sections.filter(
                                  (x) => x.id !== s.id,
                                );
                                patch({ sections: list });
                                if (selected === s.id) setSelected(list[0].id);
                              },
                            })
                        : undefined
                    }
                  />
                )}
              </div>
            ))}
            {!locked && (
              <Button variant="ghost" onClick={addSection}>
                <Plus size={14} />
                Nova seção
              </Button>
            )}
          </aside>
          <main className="min-w-0 space-y-3">
            <Banner
              title={r.title || "Sua próxima pesquisa"}
              description="Sua opinião contribui para nossa evolução."
            />
            {section && (
              <>
                <fieldset disabled={locked} className="survey-panel grid gap-3">
                  <Field
                    label="Título da seção"
                    value={section.title}
                    change={(title) => sectionPatch({ title })}
                  />
                  <Area
                    label="Descrição da seção"
                    value={section.description}
                    change={(description) => sectionPatch({ description })}
                  />
                </fieldset>
                {section.questions.map((q, i) => (
                  <article key={q.id} className="survey-question-editor">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>Pergunta {String(i + 1).padStart(2, "0")}</strong>
                      {!locked && (
                        <OrderActions
                          label={`pergunta ${i + 1}`}
                          index={i}
                          total={section.questions.length}
                          change={(d) =>
                            sectionPatch({
                              questions: move(section.questions, i, d),
                            })
                          }
                          duplicate={() =>
                            sectionPatch({
                              questions: [
                                ...section.questions,
                                {
                                  ...structuredClone(q),
                                  id: uid(),
                                  title: q.title + " · cópia",
                                },
                              ],
                            })
                          }
                          remove={() =>
                            setConfirm({
                              title: "Excluir esta pergunta?",
                              run: () =>
                                sectionPatch({
                                  questions: section.questions.filter(
                                    (x) => x.id !== q.id,
                                  ),
                                }),
                            })
                          }
                        />
                      )}
                    </div>
                    <fieldset disabled={locked} className="grid gap-3">
                      <Field
                        label={`Enunciado da pergunta ${i + 1}`}
                        value={q.title}
                        change={(title) => questionPatch(q.id, { title })}
                      />
                      <Area
                        label="Instrução adicional"
                        value={q.description}
                        change={(description) =>
                          questionPatch(q.id, { description })
                        }
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Pick
                          label="Tipo de resposta"
                          value={q.type}
                          options={questionTypes.map((id) => ({
                            id,
                            name: id,
                          }))}
                          change={(type) =>
                            questionPatch(q.id, {
                              type: type as Question["type"],
                            })
                          }
                        />
                        <Pick
                          label="Dimensão"
                          value={q.dimension}
                          options={[
                            { id: "", name: "Sem dimensão" },
                            ...r.dimensions.map((d) => ({
                              id: d.id,
                              name: d.title,
                            })),
                          ]}
                          change={(dimension) =>
                            questionPatch(q.id, { dimension })
                          }
                        />
                      </div>
                      {["Múltipla escolha", "Caixas de seleção"].includes(
                        q.type,
                      ) && (
                        <Area
                          label="Alternativas (uma por linha)"
                          value={q.options.join("\n")}
                          change={(v) =>
                            questionPatch(q.id, { options: v.split("\n") })
                          }
                        />
                      )}{" "}
                      {q.type === "Escala de avaliação" && (
                        <div className="grid grid-cols-2 gap-3">
                          <Field
                            label="Mínimo da escala"
                            type="number"
                            min={0}
                            value={q.min}
                            change={(v) => questionPatch(q.id, { min: +v })}
                          />
                          <Field
                            label="Máximo da escala"
                            type="number"
                            min={1}
                            max={20}
                            value={q.max}
                            change={(v) => questionPatch(q.id, { max: +v })}
                          />
                        </div>
                      )}
                      {[
                        "Escala de avaliação",
                        "Escala de satisfação",
                        "eNPS de 0 a 10",
                      ].includes(q.type) && (
                        <>
                          <p className="text-xs text-muted-foreground">
                            Escala: {limits(q)[0]} a {limits(q)[1]}
                          </p>
                          <div className="grid grid-cols-2 gap-3">
                            <Field
                              label="Rótulo inicial"
                              value={q.lowLabel}
                              change={(lowLabel) =>
                                questionPatch(q.id, { lowLabel })
                              }
                            />
                            <Field
                              label="Rótulo final"
                              value={q.highLabel}
                              change={(highLabel) =>
                                questionPatch(q.id, { highLabel })
                              }
                            />
                          </div>
                        </>
                      )}
                      <div className="flex flex-wrap gap-3 items-end">
                        <label className="flex items-center gap-2 text-sm pb-2">
                          <input
                            type="checkbox"
                            checked={q.required}
                            onChange={(e) =>
                              questionPatch(q.id, {
                                required: e.target.checked,
                              })
                            }
                          />
                          Obrigatória
                        </label>
                        {q.type === "Escala de satisfação" && (
                          <label className="flex items-center gap-2 text-sm pb-2">
                            <input
                              type="checkbox"
                              checked={q.allowNotApplicable ?? false}
                              onChange={(e) =>
                                questionPatch(q.id, {
                                  allowNotApplicable: e.target.checked,
                                })
                              }
                            />
                            Permitir “Não se aplica”
                          </label>
                        )}
                        <div className="flex-1">
                          <Pick
                            label="Mover para seção"
                            value={section.id}
                            options={r.sections.map((s) => ({
                              id: s.id,
                              name: s.title,
                            }))}
                            change={(target) =>
                              patch({
                                sections: r.sections.map((s) =>
                                  s.id === section.id
                                    ? {
                                        ...s,
                                        questions: s.questions.filter(
                                          (x) => x.id !== q.id,
                                        ),
                                      }
                                    : s.id === target
                                      ? { ...s, questions: [...s.questions, q] }
                                      : s,
                                ),
                              })
                            }
                          />
                        </div>
                      </div>
                    </fieldset>
                  </article>
                ))}
              </>
            )}
            {!locked && (
              <Button
                variant="outline"
                onClick={() => addQuestion("Resposta curta")}
              >
                <Plus size={15} />
                Adicionar pergunta
              </Button>
            )}
          </main>
          <aside className="survey-insert">
            <h3>
              <FileQuestion size={16} />
              Ferramentas
            </h3>
            <fieldset disabled={locked}>
              {questionTypes.map((type) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => addQuestion(type)}
                >
                  <Plus size={12} />
                  {type}
                </button>
              ))}
              <button type="button" onClick={addSection}>
                <Plus size={13} />
                Seção
              </button>
            </fieldset>
            <details>
              <summary>Dimensões de análise</summary>
              <fieldset disabled={locked} className="space-y-3 mt-3">
                {r.dimensions.map((d, i) => (
                  <div key={d.id}>
                    <Field
                      label={`Dimensão ${i + 1}`}
                      value={d.title}
                      change={(title) =>
                        patch({
                          dimensions: r.dimensions.map((x) =>
                            x.id === d.id ? { ...x, title } : x,
                          ),
                        })
                      }
                    />
                    <OrderActions
                      label={`dimensão ${i + 1}`}
                      index={i}
                      total={r.dimensions.length}
                      change={(delta) =>
                        patch({ dimensions: move(r.dimensions, i, delta) })
                      }
                      remove={() =>
                        setConfirm({
                          title:
                            "Excluir dimensão? As perguntas serão preservadas.",
                          run: () =>
                            patch({
                              dimensions: r.dimensions.filter(
                                (x) => x.id !== d.id,
                              ),
                              sections: r.sections.map((s) => ({
                                ...s,
                                questions: s.questions.map((q) =>
                                  q.dimension === d.id
                                    ? { ...q, dimension: "" }
                                    : q,
                                ),
                              })),
                            }),
                        })
                      }
                    />
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    patch({
                      dimensions: [
                        ...r.dimensions,
                        { id: uid(), title: "Nova dimensão", description: "" },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  Dimensão
                </Button>
              </fieldset>
            </details>
            <Button variant="ghost" onClick={() => setPreview(true)}>
              <Eye size={14} />
              Pré-visualizar
            </Button>
            {saveModel && (
              <Button
                variant="outline"
                onClick={() => saveModel(copyRecord(r, "Modelo"))}
              >
                <Save size={14} />
                Salvar como modelo
              </Button>
            )}
          </aside>
        </div>
      )}
      {confirm && (
        <SurveyPanel
          title="Confirmar exclusão"
          close={() => setConfirm(undefined)}
        >
          <p>{confirm.title}</p>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setConfirm(undefined)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                confirm.run();
                setConfirm(undefined);
              }}
            >
              Excluir
            </Button>
          </div>
        </SurveyPanel>
      )}
    </div>
  );
}
