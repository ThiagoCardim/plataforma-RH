import { dateNow } from "../career/model";
import type { PdiState, Pdi, PlanContent } from "./model";

/** Local examples for the registry's synthetic fixtures only; never replaces a person's plan. */
export function withVisualExamples(state: PdiState): PdiState {
  const day = dateNow();
  const shift = (n: number) =>
    new Date(Date.parse(day + "T12:00:00Z") + n * 86400000)
      .toISOString()
      .slice(0, 10);
  const examples: Pdi[] = [];
  state.people
    .filter((p) => /^demo-\d+$/.test(p.id) && p.contract !== "PJ")
    .forEach((person, index) => {
      if (state.plans.some((p) => p.person === person.id) || index % 7 === 6)
        return;
      const mode = index % 7;
      const start = shift(mode === 5 ? -120 : -20),
        end = shift(mode === 5 ? -5 : mode === 0 ? 12 : 60);
      const at = start + "T12:00:00Z";
      const content: PlanContent = {
        title: "Desenvolvimento profissional",
        objective: [
          "Ampliar a autonomia nas revisões técnicas",
          "Aprimorar o planejamento das entregas",
          "Desenvolver comunicação e colaboração",
        ][index % 3],
        competencies: "Planejamento, comunicação e autonomia",
        context: "Plano demonstrativo para acompanhamento do desenvolvimento.",
        expected:
          "Aplicar os aprendizados nas entregas e compartilhar boas práticas.",
        start,
        end,
        actions: [
          "Organizar o planejamento das entregas",
          "Realizar uma revisão acompanhada",
          "Compartilhar aprendizados com a equipe",
        ].map((title, i) => ({
          id: `pdi-visual-${person.id}-action-${i}`,
          title,
          description: "Aplicar o aprendizado em uma atividade acompanhada.",
          responsible: person.name,
          expected: "Registrar a prática e os aprendizados.",
          due: i === 0 || (i === 2 && mode === 1) ? shift(-2) : end,
          done: mode === 5 || i < (mode === 1 ? 2 : mode === 0 ? 1 : 0),
          validatedBy:
            mode === 5 || i < (mode === 1 ? 2 : mode === 0 ? 1 : 0)
              ? "Liderança demonstrativa"
              : undefined,
          evidence: [],
        })),
      };
      const published = [0, 1, 5].includes(mode);
      examples.push({
        id: `pdi-visual-v1-${person.id}`,
        person: person.id,
        leader: person.leader,
        cycle: {
          id: `individual-${person.id}`,
          name: "Período individual",
          start,
          end,
          status: mode === 5 ? "Encerrado" : "Ativo",
        },
        status:
          mode === 5
            ? "Concluído"
            : published
              ? "Aprovado"
              : mode === 2
                ? "Em aprovação"
                : mode === 3
                  ? "Ajustes solicitados"
                  : "Rascunho",
        draft: structuredClone(content),
        published: published ? structuredClone(content) : undefined,
        versions: published
          ? [
              {
                number: 1,
                at,
                by: "RH demonstrativo",
                content: structuredClone(content),
              },
            ]
          : [],
        checkins:
          published && mode !== 5
            ? [
                {
                  id: `checkin-${person.id}`,
                  month: day.slice(0, 7),
                  at: shift(-3) + "T12:00:00Z",
                  by: "Liderança demonstrativa",
                  evolution: "Mais autonomia na organização das entregas.",
                  positives:
                    "Aplicação das práticas de revisão e planejamento.",
                  difficulties:
                    "Priorizar atividades em semanas de maior demanda.",
                  guidance:
                    "Organizar prioridades e revisar o planejamento semanal.",
                  adjustments:
                    "Compartilhar os próximos aprendizados com a equipe.",
                  next: shift(20),
                },
              ]
            : [],
        feedbacks: published
          ? [
              {
                id: `feedback-${person.id}`,
                at,
                by: "Liderança demonstrativa",
                text: "Reconhecemos a evolução na organização das atividades.",
              },
            ]
          : [],
        history: [
          {
            id: `created-${person.id}`,
            at,
            by: "Demonstração local",
            text: "Exemplo fictício para validação visual, sem efeitos em dados reais.",
          },
        ],
        final:
          mode === 5
            ? {
                at: end + "T12:00:00Z",
                by: "Liderança demonstrativa",
                assessment: "Objetivos de desenvolvimento alcançados.",
                results: "Maior autonomia nas revisões.",
                competencies: "Planejamento e comunicação.",
              }
            : undefined,
      });
    });
  return examples.length
    ? { ...state, plans: [...state.plans, ...examples] }
    : state;
}
