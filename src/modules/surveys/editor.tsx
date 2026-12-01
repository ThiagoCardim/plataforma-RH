"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Plus,
  Eye,
  X,
  GripVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TextField, AreaField, Pick, Check } from "../academy/components";
import { Tabs, Notice } from "../performance/components";
import { uid } from "../career/model";
import {
  type Questionnaire,
  type Question,
  type Section,
  type Dimension,
  surveyTypes,
  questionTypes,
  statuses,
  newSection,
  newQuestion,
} from "./model";
export function SurveyPanel({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(97vw,1080px)] overflow-y-auto rounded-2xl border bg-card p-0 shadow-2xl backdrop:bg-black/50"
    >
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b bg-card p-4">
        <h2 className="font-semibold">{title}</h2>
        <Button aria-label="Fechar painel" variant="ghost" onClick={close}>
          <X size={18} />
        </Button>
      </header>
      <div className="space-y-5 p-4 sm:p-6">{children}</div>
    </dialog>
  );
}
const choices = (xs: readonly string[]) => xs.map((id) => ({ id, name: id }));
const reorder = <T,>(xs: T[], i: number, delta: number) => {
  const next = [...xs],
    j = i + delta;
  if (j < 0 || j >= xs.length) return xs;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};
function Controls({
  name,
  index,
  total,
  up,
  down,
  copy,
  remove,
  removeDisabled = false,
}: {
  name: string;
  index: number;
  total: number;
  up: () => void;
  down: () => void;
  copy: () => void;
  remove: () => void;
  removeDisabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <GripVertical size={14} className="mr-1 text-muted-foreground" />
      <Button
        variant="ghost"
        size="sm"
        disabled={!index}
        aria-label={`Subir ${name}`}
        onClick={up}
      >
        <ArrowUp size={14} />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={index === total - 1}
        aria-label={`Descer ${name}`}
        onClick={down}
      >
        <ArrowDown size={14} />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Duplicar ${name}`}
        onClick={copy}
      >
        <Copy size={14} />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={removeDisabled}
        aria-label={`Excluir ${name}`}
        onClick={remove}
      >
        <Trash2 size={14} />
      </Button>
    </div>
  );
}
export function QuestionnairePreview({ record: r }: { record: Questionnaire }) {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-2xl border border-t-[6px] border-t-orange-500 bg-card p-6">
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge>{r.type}</Badge>
          <Badge>
            {r.anonymous
              ? "Anonimato configurado"
              : "Identificação configurada"}
          </Badge>
        </div>
        <h3 className="text-2xl font-semibold">
          {r.title || "Título do questionário"}
        </h3>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
          {r.description}
        </p>
        <p className="mt-4 text-xs text-orange-800">
          Pré-visualização interativa. Nenhuma resposta é coletada, enviada ou
          salva. O anonimato aqui é somente uma configuração, sem garantia
          operacional implementada.
        </p>
        {r.privacyNote && (
          <p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-muted-foreground">
            {r.privacyNote}
          </p>
        )}
      </div>
      {r.sections.map((section, i) => (
        <section key={section.id} className="space-y-4">
          <header className="rounded-xl bg-stone-900 p-5 text-white">
            <p className="text-xs uppercase tracking-widest text-orange-300">
              Seção {i + 1} de {r.sections.length}
            </p>
            <h4 className="mt-2 text-lg font-semibold">{section.title}</h4>
            <p className="mt-2 whitespace-pre-wrap text-sm text-stone-300">
              {section.description}
            </p>
          </header>
          {section.questions.map((q) => (
            <div
              key={q.id}
              className="space-y-3 rounded-2xl border bg-card p-5"
            >
              <p className="font-medium">
                {q.title}
                {q.required && (
                  <span
                    className="ml-1 text-orange-700"
                    aria-label="obrigatória"
                  >
                    *
                  </span>
                )}
              </p>
              {q.dimension && (
                <Badge>
                  {r.dimensions.find((d) => d.id === q.dimension)?.title}
                </Badge>
              )}
              {q.description && (
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {q.description}
                </p>
              )}
              {q.type === "Resposta curta" && (
                <input
                  aria-label={q.title}
                  placeholder="Sua resposta"
                  className="w-full rounded-lg border bg-background p-3 text-sm"
                />
              )}
              {q.type === "Resposta longa" && (
                <textarea
                  aria-label={q.title}
                  placeholder="Conte um pouco mais…"
                  className="min-h-28 w-full rounded-lg border bg-background p-3 text-sm"
                />
              )}
              {["Múltipla escolha", "Caixas de seleção"].includes(q.type) && (
                <fieldset className="space-y-3">
                  <legend className="sr-only">{q.title}</legend>
                  {q.options.map((o, j) => (
                    <label key={j} className="flex items-center gap-3 text-sm">
                      <input
                        type={
                          q.type === "Múltipla escolha" ? "radio" : "checkbox"
                        }
                        name={"preview-" + q.id}
                        value={o}
                      />
                      {o || "Opção sem título"}
                    </label>
                  ))}
                </fieldset>
              )}
              {q.type === "Escala de avaliação" && (
                <fieldset>
                  <legend className="sr-only">{q.title}</legend>
                  {Number.isInteger(q.min) &&
                  Number.isInteger(q.max) &&
                  q.max > q.min &&
                  q.max - q.min <= 20 ? (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {Array.from(
                          { length: q.max - q.min + 1 },
                          (_, n) => n + q.min,
                        ).map((n) => (
                          <label
                            key={n}
                            className="flex min-w-10 flex-col items-center gap-2 rounded-xl border p-2 text-sm"
                          >
                            <span>{n}</span>
                            <input
                              aria-label={`${q.title}: ${n}`}
                              type="radio"
                              name={"preview-" + q.id}
                              value={n}
                            />
                          </label>
                        ))}
                      </div>
                      <div className="mt-3 flex justify-between gap-4 text-xs text-muted-foreground">
                        <span>
                          {q.min} · {q.lowLabel}
                        </span>
                        <span>
                          {q.max} · {q.highLabel}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-orange-800">
                      Configure limites válidos para visualizar a escala.
                    </p>
                  )}
                </fieldset>
              )}
            </div>
          ))}
          {!section.questions.length && (
            <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
              Esta seção ainda não tem perguntas.
            </p>
          )}
        </section>
      ))}
      <Button disabled className="w-full">
        Prévia · envio de respostas indisponível
      </Button>
    </div>
  );
}
export function QuestionnaireEditor({
  initial,
  error,
  save,
  cancel,
}: {
  initial: Questionnaire;
  error: string;
  save: (q: Questionnaire) => void;
  cancel: () => void;
}) {
  const [r, set] = useState(() => structuredClone(initial)),
    [tab, setTab] = useState("Configurações"),
    [preview, setPreview] = useState(false);
  const patch = (p: Partial<Questionnaire>) => set({ ...r, ...p });
  const updateSection = (id: string, p: Partial<Section>) =>
    patch({
      sections: r.sections.map((s) => (s.id === id ? { ...s, ...p } : s)),
    });
  const updateQuestion = (section: string, id: string, p: Partial<Question>) =>
    updateSection(section, {
      questions: r.sections
        .find((s) => s.id === section)!
        .questions.map((q) => (q.id === id ? { ...q, ...p } : q)),
    });
  const updateDimension = (id: string, p: Partial<Dimension>) =>
    patch({
      dimensions: r.dimensions.map((d) => (d.id === id ? { ...d, ...p } : d)),
    });
  return (
    <div className="space-y-5">
      <Notice error={error} notice="" />
      <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
        <Button onClick={() => save(r)}>
          Salvar {r.kind === "Modelo" ? "modelo" : "pesquisa"}
        </Button>
        <Button variant="outline" onClick={() => setPreview(!preview)}>
          <Eye size={15} />
          {preview ? "Voltar ao editor" : "Pré-visualizar"}
        </Button>
        <Button variant="ghost" onClick={cancel}>
          Cancelar
        </Button>
        <span className="text-xs text-muted-foreground">
          Edições são salvas ao clicar em Salvar.
        </span>
      </div>
      {preview ? (
        <QuestionnairePreview record={r} />
      ) : (
        <>
          <Tabs
            label="Editor de questionário"
            items={["Configurações", "Perguntas e Seções", "Dimensões"]}
            value={tab}
            change={setTab}
          />
          {tab === "Configurações" && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Título"
                  value={r.title}
                  onChange={(title) => patch({ title })}
                />
                <Pick
                  label="Tipo de pesquisa"
                  value={r.type}
                  onChange={(type) =>
                    patch({ type: type as Questionnaire["type"] })
                  }
                  options={choices(surveyTypes)}
                />
              </div>
              <AreaField
                label="Descrição"
                value={r.description}
                onChange={(description) => patch({ description })}
              />
              <fieldset className="space-y-3 rounded-xl border p-4">
                <legend className="px-2 text-sm font-medium">
                  Público participante
                </legend>
                <div className="flex flex-wrap gap-5">
                  {["CLT", "Estágio", "PJ"].map((a) => (
                    <Check
                      key={a}
                      label={a}
                      checked={r.audience.includes(a)}
                      onChange={(yes) =>
                        patch({
                          audience: yes
                            ? [...r.audience, a]
                            : r.audience.filter((x) => x !== a),
                        })
                      }
                    />
                  ))}
                </div>
                <AreaField
                  label="Recorte de público, setores ou observações"
                  value={r.audienceNote}
                  onChange={(audienceNote) => patch({ audienceNote })}
                />
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField
                  label="Periodicidade (editável)"
                  value={r.periodicity}
                  onChange={(periodicity) => patch({ periodicity })}
                />
                <TextField
                  label="Prazo configurado"
                  type="date"
                  value={r.deadline}
                  onChange={(deadline) => patch({ deadline })}
                />
                <Pick
                  label="Status demonstrativo"
                  value={r.status}
                  onChange={(status) =>
                    patch({ status: status as Questionnaire["status"] })
                  }
                  options={choices(statuses)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Exemplos de periodicidade: única, mensal, trimestral, semestral,
                anual ou um intervalo personalizado. Não há geração de ciclos ou
                envio de convites nesta etapa.
              </p>
              <div className="space-y-4 rounded-xl border bg-muted/30 p-4">
                <Check
                  label="Configurar pesquisa como anônima"
                  checked={r.anonymous}
                  onChange={(anonymous) => patch({ anonymous })}
                />
                <AreaField
                  label="Texto de privacidade e anonimato"
                  value={r.privacyNote}
                  onChange={(privacyNote) => patch({ privacyNote })}
                />
                <p className="text-xs leading-6 text-muted-foreground">
                  Essa opção registra uma intenção de configuração. Não há
                  coleta de respostas nem garantia técnica de anonimato nesta
                  demonstração. O status Ativa também é apenas local, sem
                  publicação ou disponibilização para participantes.
                </p>
              </div>
            </div>
          )}
          {tab === "Dimensões" && (
            <div className="space-y-4">
              <p className="text-sm leading-6 text-muted-foreground">
                Organize os temas que as perguntas abordam. A ordem das
                dimensões é independente da ordem das seções. Não há cálculo de
                notas ou indicadores nesta etapa.
              </p>
              {r.dimensions.map((d, i) => (
                <section key={d.id} className="space-y-4 rounded-xl border p-4">
                  <Controls
                    name={`dimensão ${i + 1}`}
                    index={i}
                    total={r.dimensions.length}
                    up={() =>
                      patch({ dimensions: reorder(r.dimensions, i, -1) })
                    }
                    down={() =>
                      patch({ dimensions: reorder(r.dimensions, i, 1) })
                    }
                    copy={() =>
                      patch({
                        dimensions: [
                          ...r.dimensions,
                          { ...d, id: uid(), title: d.title + " · cópia" },
                        ],
                      })
                    }
                    remove={() => {
                      if (
                        confirm(
                          "Excluir esta dimensão? As perguntas serão preservadas, sem vínculo com ela.",
                        )
                      )
                        patch({
                          dimensions: r.dimensions.filter((x) => x.id !== d.id),
                          sections: r.sections.map((s) => ({
                            ...s,
                            questions: s.questions.map((q) =>
                              q.dimension === d.id
                                ? { ...q, dimension: "" }
                                : q,
                            ),
                          })),
                        });
                    }}
                  />
                  <TextField
                    label={`Nome da dimensão ${i + 1}`}
                    value={d.title}
                    onChange={(title) => updateDimension(d.id, { title })}
                  />
                  <AreaField
                    label={`Descrição da dimensão ${i + 1}`}
                    value={d.description}
                    onChange={(description) =>
                      updateDimension(d.id, { description })
                    }
                  />
                </section>
              ))}
              {!r.dimensions.length && (
                <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
                  Adicione uma dimensão e vincule as perguntas pelo editor.
                </p>
              )}
              <Button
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
                <Plus size={15} />
                Adicionar dimensão
              </Button>
            </div>
          )}
          {tab === "Perguntas e Seções" && (
            <div className="space-y-6">
              <p className="text-sm text-muted-foreground">
                Use as setas para reorganizar. Cada pergunta pode ser movida
                para outra seção e vinculada a uma dimensão.
              </p>
              {r.sections.map((section, si) => (
                <section
                  key={section.id}
                  className="overflow-hidden rounded-2xl border"
                >
                  <header className="space-y-4 border-t-4 border-t-orange-500 bg-muted/30 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Badge>Seção {si + 1}</Badge>
                      <Controls
                        name={`seção ${si + 1}`}
                        index={si}
                        total={r.sections.length}
                        up={() =>
                          patch({ sections: reorder(r.sections, si, -1) })
                        }
                        down={() =>
                          patch({ sections: reorder(r.sections, si, 1) })
                        }
                        copy={() =>
                          patch({
                            sections: [
                              ...r.sections,
                              {
                                ...structuredClone(section),
                                id: uid(),
                                title: section.title + " · cópia",
                                questions: section.questions.map((q) => ({
                                  ...structuredClone(q),
                                  id: uid(),
                                })),
                              },
                            ],
                          })
                        }
                        removeDisabled={r.sections.length === 1}
                        remove={() => {
                          if (
                            confirm(
                              "Excluir esta seção e suas perguntas? Não existem respostas coletadas nesta demonstração.",
                            )
                          )
                            patch({
                              sections: r.sections.filter(
                                (s) => s.id !== section.id,
                              ),
                            });
                        }}
                      />
                    </div>
                    <TextField
                      label={`Título da seção ${si + 1}`}
                      value={section.title}
                      onChange={(title) => updateSection(section.id, { title })}
                    />
                    <AreaField
                      label={`Descrição da seção ${si + 1}`}
                      value={section.description}
                      onChange={(description) =>
                        updateSection(section.id, { description })
                      }
                    />
                  </header>
                  <div className="space-y-4 p-4 sm:p-5">
                    {section.questions.map((q, qi) => (
                      <article
                        key={q.id}
                        className="space-y-4 rounded-xl border bg-card p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-medium text-primary">
                            Pergunta {si + 1}.{qi + 1}
                          </p>
                          <Controls
                            name={`pergunta ${si + 1}.${qi + 1}`}
                            index={qi}
                            total={section.questions.length}
                            up={() =>
                              updateSection(section.id, {
                                questions: reorder(section.questions, qi, -1),
                              })
                            }
                            down={() =>
                              updateSection(section.id, {
                                questions: reorder(section.questions, qi, 1),
                              })
                            }
                            copy={() =>
                              updateSection(section.id, {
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
                              updateSection(section.id, {
                                questions: section.questions.filter(
                                  (x) => x.id !== q.id,
                                ),
                              })
                            }
                          />
                        </div>
                        <TextField
                          label={`Enunciado ${si + 1}.${qi + 1}`}
                          value={q.title}
                          onChange={(title) =>
                            updateQuestion(section.id, q.id, { title })
                          }
                        />
                        <AreaField
                          label={`Descrição ou instrução ${si + 1}.${qi + 1}`}
                          value={q.description}
                          onChange={(description) =>
                            updateQuestion(section.id, q.id, { description })
                          }
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                          <Pick
                            label={`Tipo da pergunta ${si + 1}.${qi + 1}`}
                            value={q.type}
                            options={choices(questionTypes)}
                            onChange={(type) =>
                              updateQuestion(section.id, q.id, {
                                type: type as Question["type"],
                              })
                            }
                          />
                          <Pick
                            label={`Dimensão da pergunta ${si + 1}.${qi + 1}`}
                            value={q.dimension}
                            options={[
                              { id: "", name: "Sem dimensão" },
                              ...r.dimensions.map((d) => ({
                                id: d.id,
                                name: d.title,
                              })),
                            ]}
                            onChange={(dimension) =>
                              updateQuestion(section.id, q.id, { dimension })
                            }
                          />
                        </div>
                        {["Múltipla escolha", "Caixas de seleção"].includes(
                          q.type,
                        ) && (
                          <AreaField
                            label={`Opções ${si + 1}.${qi + 1} (uma por linha)`}
                            value={q.options.join("\n")}
                            onChange={(v) =>
                              updateQuestion(section.id, q.id, {
                                options: v.split("\n"),
                              })
                            }
                          />
                        )}{" "}
                        {q.type === "Escala de avaliação" && (
                          <div className="grid gap-4 sm:grid-cols-2">
                            <TextField
                              label={`Mínimo ${si + 1}.${qi + 1}`}
                              type="number"
                              min="0"
                              step="1"
                              value={q.min}
                              onChange={(v) =>
                                updateQuestion(section.id, q.id, {
                                  min: Number(v),
                                })
                              }
                            />
                            <TextField
                              label={`Máximo ${si + 1}.${qi + 1}`}
                              type="number"
                              min="1"
                              step="1"
                              value={q.max}
                              onChange={(v) =>
                                updateQuestion(section.id, q.id, {
                                  max: Number(v),
                                })
                              }
                            />
                            <TextField
                              label={`Rótulo inicial ${si + 1}.${qi + 1}`}
                              value={q.lowLabel}
                              onChange={(lowLabel) =>
                                updateQuestion(section.id, q.id, { lowLabel })
                              }
                            />
                            <TextField
                              label={`Rótulo final ${si + 1}.${qi + 1}`}
                              value={q.highLabel}
                              onChange={(highLabel) =>
                                updateQuestion(section.id, q.id, { highLabel })
                              }
                            />
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-4">
                          <Check
                            label={`Pergunta ${si + 1}.${qi + 1} obrigatória`}
                            checked={q.required}
                            onChange={(required) =>
                              updateQuestion(section.id, q.id, { required })
                            }
                          />
                          <Pick
                            label={`Mover pergunta ${si + 1}.${qi + 1} para seção`}
                            value={section.id}
                            options={r.sections.map((s) => ({
                              id: s.id,
                              name: s.title,
                            }))}
                            onChange={(target) => {
                              if (target === section.id) return;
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
                              });
                            }}
                          />
                        </div>
                      </article>
                    ))}
                    {!section.questions.length && (
                      <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
                        Sua próxima pergunta começa aqui.
                      </p>
                    )}
                    <Button
                      variant="outline"
                      onClick={() =>
                        updateSection(section.id, {
                          questions: [...section.questions, newQuestion()],
                        })
                      }
                    >
                      <Plus size={15} />
                      Adicionar pergunta à seção {si + 1}
                    </Button>
                  </div>
                </section>
              ))}
              <Button
                onClick={() =>
                  patch({ sections: [...r.sections, newSection()] })
                }
              >
                <Plus size={15} />
                Adicionar seção
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
