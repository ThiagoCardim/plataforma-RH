"use client";
import { useState } from "react";
import {
  Plus,
  ChevronDown,
  ShieldCheck,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Scope } from "../career/model";
import {
  Banner,
  Metric,
  Gauge,
  Distribution,
  Bar,
  Trend,
  Pick,
  FilterBar,
  Empty,
  IconAction,
  Area,
} from "./ui";
import {
  metrics,
  dimensionsMetrics,
  dimensionsOf,
  questionsOf,
  tallyOf,
  isSatisfaction,
  isEnps,
  numeric,
  numberLabel,
  statusOf,
  comparable,
  moderate,
  methodology,
  potentiallyIdentifying,
  type Historical,
  type SurveyData,
  type Initiative,
} from "./engine";
import { SurveyPanel } from "./editor";
import { freshInitiative } from "./forms";
export function SurveyResults({
  data,
  scope,
  selected,
  select,
  mutate,
  initiative,
  historical,
  deleteHistorical,
  error = "",
}: {
  data: SurveyData;
  scope: Scope;
  selected: string;
  select: (s: string) => void;
  mutate: (
    fn: (s: SurveyData) => SurveyData,
    message?: string,
  ) => Promise<boolean>;
  initiative: (i: Initiative) => void;
  historical: (h?: Historical) => void;
  deleteHistorical: (id: string) => void;
  error?: string;
}) {
  const [dim, setDim] = useState(""),
    [year, setYear] = useState(""),
    [moderation, setModeration] = useState<{
      question: string;
      index: number;
      text: string;
    }>();
  const surveys = data.records.filter(
      (r) =>
        r.kind === "Pesquisa" &&
        !!r.published &&
        (!year || (r.opening ?? r.deadline).startsWith(year)),
    ),
    r = surveys.find((r) => r.id === selected),
    h = data.historical.find((h) => h.id === selected),
    m = r ? metrics(data, r, dim) : undefined,
    dims = r ? dimensionsMetrics(data, r) : [];
  const prev = r
    ? data.records
        .filter(
          (x) =>
            x.kind === "Pesquisa" &&
            x.id !== r.id &&
            x.type === r.type &&
            x.published &&
            (x.opening ?? x.deadline) < (r.opening ?? r.deadline),
        )
        .sort((a, b) =>
          (b.opening ?? b.deadline).localeCompare(a.opening ?? a.deadline),
        )[0]
    : undefined;
  return (
    <>
      <FilterBar
        tools={
          <Pick
            label="Pesquisa / aplicação"
            value={selected}
            change={(id) => {
              select(id);
              setDim("");
            }}
            options={[
              { id: "", name: "Selecione uma aplicação" },
              ...surveys.map((r) => ({
                id: r.id,
                name: r.title + " · " + (r.reference ?? ""),
              })),
              ...data.historical.map((h) => ({
                id: h.id,
                name: `Histórico manual · ${h.title} · ${h.semester}º sem. ${h.year}`,
              })),
            ]}
          />
        }
      >
        <Pick
          label="Ano"
          value={year}
          change={(v) => {
            setYear(v);
            select("");
            setDim("");
          }}
          options={[
            { id: "", name: "Todos os períodos" },
            ...[
              ...new Set(
                data.records
                  .map((r) => (r.opening ?? r.deadline).slice(0, 4))
                  .concat(data.historical.map((h) => String(h.year))),
              ),
            ]
              .sort()
              .reverse()
              .map((id) => ({ id, name: id })),
          ]}
        />
        <Pick
          label="Dimensão"
          value={dim}
          change={setDim}
          options={[
            { id: "", name: "Todas as dimensões" },
            ...(r
              ? dimensionsOf(r).map((d) => ({ id: d.id, name: d.title }))
              : []),
          ]}
        />
        <Button
          variant="ghost"
          onClick={() => {
            setDim("");
            setYear("");
          }}
        >
          Limpar filtros
        </Button>
      </FilterBar>
      {r && m ? (
        <>
          <div className="survey-metrics">
            <Metric
              label="eNPS"
              value={numberLabel(m.enps)}
              detail="Índice de -100 a +100"
              dark
            />
            <Metric
              label="Satisfação geral"
              value={numberLabel(m.satisfaction, "%")}
              detail="Alternativas favoráveis 4 e 5"
            />
            <Metric
              label="Participação consolidada"
              value={numberLabel(m.participation, "%")}
              detail={`${m.participants} de ${m.eligible ?? "—"} elegíveis · lotes de 5`}
            />
          </div>
          <div className="survey-result-pair">
            <section className="survey-panel">
              <h3>Como está nossa recomendação?</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <Gauge value={m.enps} />
                <Distribution {...m} />
              </div>
            </section>
            <section className="survey-panel">
              <h3>Comparativo entre aplicações</h3>
              {dims
                .filter((d) => !dim || d.id === dim)
                .map((d) => {
                  const old = prev
                    ? dimensionsMetrics(data, prev).find(
                        (x) => x.title === d.title,
                      )?.value
                    : data.historical
                        .filter((h) => h.methodology === methodology)
                        .sort(
                          (a, b) => b.year - a.year || b.semester - a.semester,
                        )[0]
                        ?.dimensions.find((x) => x.name === d.title)?.value;
                  return (
                    <div className="survey-compare-row" key={d.id}>
                      <div>
                        <span>{d.title}</span>
                        <strong>{numberLabel(d.value, "%")}</strong>
                      </div>
                      <Bar
                        value={old}
                        color="#a8a39c"
                        label={`${d.title} · anterior`}
                      />
                      <Bar value={d.value} label={`${d.title} · atual`} />
                    </div>
                  );
                })}
              <p className="survey-chart-note">
                Laranja: aplicação selecionada · Cinza: aplicação anterior com
                metodologia equivalente.
              </p>
            </section>
          </div>
          <section className="survey-panel">
            <h3>Evolução histórica</h3>
            <Trend
              title={
                r.type === "eNPS"
                  ? "Evolução histórica do eNPS"
                  : "Evolução histórica da satisfação"
              }
              enps={r.type === "eNPS"}
              rows={comparable(data, r.type)
                .slice(-6)
                .map((x) => (r.type === "eNPS" ? { ...x, value: x.enps } : x))}
            />
          </section>
          <div className="survey-question-results">
            {questionsOf(r)
              .filter((q) => !dim || q.dimension === dim)
              .map((q) => {
                const t = tallyOf(data, r.id, q.id),
                  pool = data.tallies[r.id]?.[q.id],
                  text = ["Resposta curta", "Resposta longa"].includes(q.type),
                  labels =
                    q.type === "Escala de satisfação" || isSatisfaction(q)
                      ? [
                          "Discordo totalmente",
                          "Discordo parcialmente",
                          "Neutro",
                          "Concordo parcialmente",
                          "Concordo totalmente",
                        ]
                      : [];
                return (
                  <details key={q.id} className="survey-history-item">
                    <summary>
                      <div>
                        <span className="survey-section-label">
                          {dimensionsOf(r).find((d) => d.id === q.dimension)
                            ?.title ?? (isEnps(q) ? "eNPS" : "Percepções")}
                        </span>
                        <h3 className="font-semibold mt-1">{q.title}</h3>
                      </div>
                      <ChevronDown size={18} className="shrink-0" />
                    </summary>
                    <div>
                      {text ? (
                        <>
                          {statusOf(r) !== "Encerrada" ? (
                            <div className="survey-privacy">
                              <ShieldCheck size={17} />
                              Comentários protegidos durante a coleta.
                            </div>
                          ) : pool && pool.total >= 5 ? (
                            <>
                              <p className="survey-chart-note mb-3">
                                Comentários independentes, organizados apenas
                                por pergunta. Revise nomes e detalhes
                                identificáveis antes de liberar cada texto.
                              </p>
                              {pool.approved.length ? (
                                pool.approved.map((v, i) => (
                                  <p className="survey-comment mb-2" key={i}>
                                    {v}
                                  </p>
                                ))
                              ) : (
                                <Empty>
                                  Nenhum comentário liberado após a revisão.
                                </Empty>
                              )}
                              {pool.comments.length > 0 && (
                                <details className="survey-history-item mt-4">
                                  <summary>
                                    Revisar comentários protegidos
                                    <ChevronDown size={15} />
                                  </summary>
                                  <div className="space-y-2">
                                    {[...new Set(pool.comments)]
                                      .sort()
                                      .map((text, i) => (
                                        <div key={i} className="survey-comment">
                                          <p>
                                            {potentiallyIdentifying(text)
                                              ? "Texto retido por possível identificação. Edite antes de liberar."
                                              : text}
                                          </p>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className="mt-2"
                                            onClick={() =>
                                              setModeration({
                                                question: q.id,
                                                index:
                                                  pool.comments.indexOf(text),
                                                text,
                                              })
                                            }
                                          >
                                            Revisar divulgação
                                          </Button>
                                        </div>
                                      ))}
                                  </div>
                                </details>
                              )}
                            </>
                          ) : (
                            <Empty>
                              Comentários protegidos: mínimo de cinco respostas
                              válidas à pergunta.
                            </Empty>
                          )}
                        </>
                      ) : !t ? (
                        <div className="survey-privacy">
                          <ShieldCheck size={17} />
                          Aguardando um lote mínimo de cinco respostas válidas
                          para este indicador.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {Object.entries(t.counts)
                            .sort(([a], [b]) =>
                              numeric(q)
                                ? Number(a) - Number(b)
                                : a.localeCompare(b),
                            )
                            .map(([value, count]) => (
                              <div key={value}>
                                <div className="flex justify-between gap-3 text-xs">
                                  <span>{labels[+value - 1] ?? value}</span>
                                  <strong>
                                    {numberLabel((count / t.count) * 100, "%")}
                                  </strong>
                                </div>
                                <Bar
                                  value={(count / t.count) * 100}
                                  label={value}
                                  color={
                                    isSatisfaction(q)
                                      ? +value >= 4
                                        ? "#549c7c"
                                        : +value === 3
                                          ? "#d5b367"
                                          : "#d87d70"
                                      : "var(--primary)"
                                  }
                                />
                              </div>
                            ))}
                          <p className="survey-chart-note">
                            {t.count} respostas válidas liberadas em lotes.
                            {q.type === "Caixas de seleção"
                              ? " Múltiplas alternativas por resposta; os percentuais podem ultrapassar 100%."
                              : ""}
                          </p>
                        </div>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="mt-3"
                        onClick={() =>
                          initiative({
                            ...freshInitiative(),
                            survey: r.id,
                            dimension: q.dimension,
                            question: q.id,
                            title: "",
                          })
                        }
                      >
                        <Plus size={14} />
                        Criar iniciativa
                      </Button>
                    </div>
                  </details>
                );
              })}
          </div>
          <details className="survey-history-item">
            <summary>
              Metodologia e privacidade
              <ChevronDown size={16} />
            </summary>
            <div className="text-sm space-y-2">
              <p>
                eNPS: percentual de promotores (9 e 10) menos detratores (0 a
                6). Neutros: 7 e 8.
              </p>
              <p>
                Satisfação: respostas 4 ou 5 divididas pelas respostas válidas
                às escalas de cinco pontos. Textos, eNPS e não aplicáveis ficam
                fora do cálculo.
              </p>
              <p>
                Ausência de respostas é exibida como “—”. Cada pergunta libera
                somente lotes de pelo menos cinco respostas. Não há recortes por
                setor, vínculo ou pessoa.
              </p>
              <p>
                Este navegador contém uma simulação local. As proteções de
                produção ainda dependem de implementação no servidor,
                armazenamento e controle de acesso.
              </p>
            </div>
          </details>
        </>
      ) : h ? (
        <>
          <Banner
            title={h.title}
            description={`${h.semester}º semestre de ${h.year} · resultado histórico cadastrado manualmente`}
          />
          <div className="survey-metrics">
            <Metric label="eNPS registrado" value={numberLabel(h.enps)} />
            <Metric
              label="Satisfação registrada"
              value={numberLabel(h.satisfaction, "%")}
            />
            <Metric
              label="Participação"
              value={numberLabel(
                h.eligible ? (h.participants / h.eligible) * 100 : undefined,
                "%",
              )}
              detail={`${h.participants} de ${h.eligible} elegíveis`}
            />
          </div>
          {h.promoters !== undefined &&
            h.neutrals !== undefined &&
            h.detractors !== undefined && (
              <section className="survey-panel">
                <h3>Distribuição histórica informada</h3>
                <Distribution
                  promoters={h.promoters}
                  neutrals={h.neutrals}
                  detractors={h.detractors}
                  percentages
                />
              </section>
            )}
          <section className="survey-panel">
            <h3>Dimensões e perguntas registradas</h3>
            {[...h.dimensions, ...h.questions].length ? (
              [...h.dimensions, ...h.questions].map((d, i) => (
                <div key={i} className="mt-3">
                  <div className="flex justify-between text-xs">
                    <span>{d.name}</span>
                    <strong>{numberLabel(d.value, "%")}</strong>
                  </div>
                  <Bar value={d.value} />
                </div>
              ))
            ) : (
              <Empty>Não informadas no resultado original.</Empty>
            )}
            <p className="survey-chart-note">
              Metodologia:{" "}
              {h.methodology === methodology
                ? "Favoráveis 4 e 5 · escala de cinco pontos"
                : h.methodology}
            </p>
            <p className="text-sm mt-3 whitespace-pre-wrap">{h.notes}</p>
            <div className="flex gap-2 mt-3">
              <Button variant="outline" onClick={() => historical(h)}>
                <Pencil size={14} />
                Editar
              </Button>
              <Button variant="ghost" onClick={() => deleteHistorical(h.id)}>
                <Trash2 size={14} />
                Excluir registro histórico
              </Button>
            </div>
          </section>
        </>
      ) : (
        <Empty>
          Selecione uma aplicação para acompanhar os resultados consolidados.
        </Empty>
      )}
      <details className="survey-history-item">
        <summary>
          <span>
            Resultados históricos externos · {data.historical.length} registros
          </span>
          <ChevronDown size={16} />
        </summary>
        <div className="space-y-2">
          {data.historical
            .slice()
            .sort((a, b) => b.year - a.year || b.semester - a.semester)
            .map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between gap-2 border-b py-3 text-sm"
              >
                <button className="text-left" onClick={() => select(h.id)}>
                  {h.title} · {h.semester}º sem. {h.year}
                  <small className="block text-muted-foreground mt-1">
                    Cadastro manual ·{" "}
                    {h.methodology === methodology
                      ? "metodologia equivalente"
                      : "metodologia própria"}
                  </small>
                </button>
                <IconAction
                  label={`Editar histórico ${h.year}`}
                  click={() => historical(h)}
                >
                  <Pencil size={14} />
                </IconAction>
              </div>
            ))}
          <Button size="sm" onClick={() => historical()}>
            <Plus size={14} />
            Cadastrar resultado histórico
          </Button>
        </div>
      </details>
      {moderation && r && (
        <SurveyPanel
          title="Revisar comentário antes da divulgação"
          close={() => setModeration(undefined)}
        >
          {error && (
            <p className="survey-error" role="alert">
              {error}
            </p>
          )}
          <Area
            label="Texto sem identificação"
            value={moderation.text}
            change={(text) => setModeration({ ...moderation, text })}
          />
          <div className="flex gap-2 mt-3">
            <Button
              onClick={async () => {
                if (
                  await mutate(
                    (s) =>
                      moderate(
                        s,
                        scope,
                        r.id,
                        moderation.question,
                        moderation.index,
                        true,
                        moderation.text,
                      ),
                    "Comentário revisado e liberado.",
                  )
                )
                  setModeration(undefined);
              }}
            >
              <Check size={14} />
              Liberar texto revisado
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                if (
                  await mutate(
                    (s) =>
                      moderate(
                        s,
                        scope,
                        r.id,
                        moderation.question,
                        moderation.index,
                        false,
                        "",
                      ),
                    "Comentário descartado da divulgação.",
                  )
                )
                  setModeration(undefined);
              }}
            >
              <X size={14} />
              Descartar
            </Button>
            <Button variant="ghost" onClick={() => setModeration(undefined)}>
              Cancelar
            </Button>
          </div>
        </SurveyPanel>
      )}
    </>
  );
}
