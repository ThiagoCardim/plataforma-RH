"use client";
import {
  BookOpen,
  Compass,
  Sparkles,
  Flag,
  Check,
  CalendarDays,
  Target,
  TrendingUp,
  CircleDot,
} from "lucide-react";
import type { Pdi, PlanContent } from "./model";
import { progress } from "./model";
export function ProgressRing({
  value,
  size = 80,
}: {
  value: number;
  size?: number;
}) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 100 100"
        className="size-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="#EEE8E0"
          strokeWidth="7"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="#C94409"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="263.9"
          strokeDashoffset={263.9 * (1 - value / 100)}
        />
      </svg>
      <strong className="absolute inset-0 flex items-center justify-center text-xl">
        {value}%
      </strong>
    </div>
  );
}
export function FollowupAgenda({
  date,
  pending = false,
}: {
  date?: string;
  pending?: boolean;
}) {
  const valid = date && /^\d{4}-\d{2}-\d{2}$/.test(date),
    month = valid
      ? new Intl.DateTimeFormat("pt-BR", {
          month: "short",
          timeZone: "UTC",
        }).format(new Date(date + "T12:00:00Z"))
      : "";
  return (
    <section className="flex items-center gap-4 overflow-hidden rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-white p-4">
      <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-xl bg-[#292521] text-white">
        {valid ? (
          <>
            <span className="text-xs uppercase text-orange-200">{month}</span>
            <strong className="text-2xl leading-tight">{date.slice(8)}</strong>
          </>
        ) : (
          <CalendarDays size={25} />
        )}
      </div>
      <div>
        <h3 className="font-semibold">Próximo acompanhamento</h3>
        <p className="mt-1 text-sm">
          {valid
            ? new Intl.DateTimeFormat("pt-BR", {
                weekday: "long",
                timeZone: "UTC",
              }).format(new Date(date + "T12:00:00Z")) +
              ` · ${date.slice(0, 4)}`
            : pending
              ? "Acompanhamento mensal pendente"
              : "Data a definir"}
        </p>
      </div>
    </section>
  );
}
export function DevelopmentSummary({
  plan,
  content,
}: {
  plan: Pdi;
  content?: PlanContent;
}) {
  const actions = plan.published?.actions ?? content?.actions ?? [],
    done = actions.filter((a) => a.done).length,
    executing = actions.filter(
      (a) => !a.done && (a.submittedAt || a.evidence.length),
    ).length,
    pending = actions.length - done - executing;
  const all = !!actions.length && done === actions.length,
    submitted = actions.some((a) => !a.done && a.submittedAt),
    closed = plan.status === "Concluído";
  const steps = [
    { name: "Planejamento", done: !!plan.published, current: !plan.published },
    {
      name: "Execução",
      done: all,
      current: !!plan.published && !all && !submitted && !closed,
    },
    { name: "Validação", done: all, current: !closed && (submitted || all) },
    { name: "Conclusão", done: closed, current: closed },
  ];
  const skills = (content?.competencies ?? "")
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  return (
    <div className="space-y-4">
      <ol
        className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F0EDE7] p-3 sm:grid-cols-4"
        aria-label="Jornada de desenvolvimento"
      >
        {steps.map((step, index) => (
          <li
            key={step.name}
            className={`relative flex items-center gap-2 rounded-xl px-3 py-2 ${step.current ? "bg-[#292521] text-white shadow-sm" : "text-stone-600"}`}
            aria-current={step.current ? "step" : undefined}
          >
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${step.done ? "bg-primary text-white" : step.current ? "bg-white/10 text-orange-200" : "border border-stone-300"}`}
            >
              {step.done ? <Check size={15} /> : index + 1}
            </span>
            <span className="text-sm font-medium">{step.name}</span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-3 divide-x rounded-xl border bg-card py-3">
        {[
          ["Validadas", done],
          ["Em execução", executing],
          ["Pendentes", pending],
        ].map(([label, value], index) => {
          const Icon = [Check, TrendingUp, CircleDot][index];
          return (
            <div
              key={label}
              className="flex flex-wrap items-center justify-center gap-x-2 px-2"
            >
              <Icon size={16} className="text-primary" />
              <strong className="text-2xl">{value}</strong>
              <span className="w-full text-center text-xs text-muted-foreground">
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <section className="grid overflow-hidden rounded-2xl border border-orange-100 sm:grid-cols-[1.2fr_1fr]">
        <div className="bg-[#F6F1E9] p-5">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Compass size={15} />
            Direção do desenvolvimento
          </span>
          <h3 className="mt-3 text-lg font-semibold leading-snug">
            {content?.objective}
          </h3>
          {content?.context && (
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stone-600">
              {content.context}
            </p>
          )}
        </div>
        <div className="bg-card p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <Target size={18} className="text-primary" />
            Resultados esperados
          </h3>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">
            {content?.expected || "A definir no planejamento."}
          </p>
        </div>
      </section>
      {!!skills.length && (
        <section>
          <h3 className="mb-3 font-semibold">
            Competências em desenvolvimento
          </h3>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill, index) => {
              const Icon = [BookOpen, Compass, Sparkles][index % 3];
              return (
                <div
                  key={`${skill}-${index}`}
                  className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2"
                >
                  <span className="rounded-lg bg-orange-50 p-1.5 text-primary">
                    <Icon size={17} />
                  </span>
                  <span className="text-sm font-medium">{skill}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <FollowupAgenda
        date={plan.checkins?.at(-1)?.next}
        pending={!!plan.published}
      />
    </div>
  );
}
export function DevelopmentClosure({ plan }: { plan: Pdi }) {
  return (
    <div className="overflow-hidden rounded-2xl border">
      <div className="flex items-center gap-4 bg-gradient-to-br from-[#171918] to-[#483021] p-5 text-white">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full border border-orange-200/30 bg-orange-400/10">
          <Flag className="text-orange-200" size={26} />
        </span>
        <div>
          <p className="text-xs uppercase tracking-widest text-orange-200">
            Balanço do desenvolvimento
          </p>
          <h3 className="mt-1 text-xl font-semibold">
            {plan.final
              ? "Uma etapa concluída. Novos caminhos pela frente."
              : "Consolidar aprendizados, preparar o próximo passo."}
          </h3>
        </div>
      </div>
      <div className="grid gap-4 bg-[#FAF7F2] p-4 sm:grid-cols-[100px_1fr]">
        <div className="flex flex-col items-center gap-1">
          <ProgressRing value={progress(plan)} />
          <span className="text-xs">ações validadas</span>
        </div>
        {plan.final ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <h4 className="font-semibold">Avaliação final</h4>
              <p className="mt-1 text-sm">{plan.final.assessment}</p>
            </div>
            <div>
              <h4 className="font-semibold">Resultados alcançados</h4>
              <p className="mt-1 text-sm">{plan.final.results}</p>
            </div>
            <div>
              <h4 className="font-semibold">Competências desenvolvidas</h4>
              <p className="mt-1 text-sm">{plan.final.competencies}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center">
            <p className="text-sm leading-relaxed">
              Registre os resultados e os aprendizados desta jornada na
              avaliação final. O próximo plano pode ser preparado antes do
              encerramento.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
