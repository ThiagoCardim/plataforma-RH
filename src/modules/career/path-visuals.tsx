"use client";
import {
  Building2,
  HardHat,
  BadgeCheck,
  Users,
  ArrowUpRight,
  MoveUpRight,
  Mountain,
  Route,
  MoreHorizontal,
  Plus,
  Sprout,
  Layers,
  Gem,
  Award,
  BookOpen,
  Target,
  Compass,
  Brain,
  Zap,
  HeartHandshake,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Level } from "./path-model";
export function CareerOverview({
  explore,
}: {
  explore: (name: string) => void;
}) {
  return (
    <div className="space-y-5">
      <section className="career-summit relative isolate overflow-hidden rounded-2xl bg-stone-950 text-white">
        <div className="relative z-10 grid items-center gap-3 p-6 md:grid-cols-[1.1fr_1fr] md:p-8">
          <div>
            <p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[.16em] text-orange-300">
              <Mountain size={16} />
              Sua próxima perspectiva
            </p>
            <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight lg:text-4xl">
              Existem diferentes caminhos para chegar ao topo
              <span className="text-white">.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-stone-300">
              Na YouCon, crescer não significa necessariamente liderar pessoas.
              Significa desenvolver seu potencial, ampliar seu impacto e
              construir uma trajetória alinhada às suas competências e
              aspirações.
            </p>
          </div>
          <svg
            viewBox="0 0 480 260"
            className="mx-auto max-h-60 w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="career-mountain" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#55534e" />
                <stop offset="1" stopColor="#171715" />
              </linearGradient>
            </defs>
            <circle cx="265" cy="89" r="74" fill="#f97316" opacity=".07" />
            <circle
              cx="265"
              cy="89"
              r="102"
              fill="none"
              stroke="#fff"
              opacity=".06"
            />
            <path
              d="M22 246 157 77 223 163 303 24 461 246Z"
              fill="url(#career-mountain)"
              stroke="#62605a"
              strokeWidth="1"
            />
            <path
              d="m271 81 32-57 38 55-29-12-13 17-13-14Z"
              fill="#fff"
              opacity=".25"
            />
            <path
              className="career-route career-route-a"
              pathLength="1"
              d="M64 246c23-92 74-61 119-101 38-33 37-79 73-93"
              fill="none"
              stroke="#f97316"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              className="career-route career-route-b"
              pathLength="1"
              d="M427 246c-15-54-46-50-61-88-22-53-18-89-55-110"
              fill="none"
              stroke="#ffcf99"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle
              className="career-traveler career-traveler-a"
              r="5"
              fill="#ffb369"
            />
            <circle
              className="career-traveler career-traveler-b"
              r="5"
              fill="#ffe3bd"
            />
            <circle cx="255" cy="52" r="5" fill="#f97316" />
            <circle cx="311" cy="48" r="5" fill="#ffcf99" />
            <path
              d="M303 24V6l24 8-24 8"
              fill="#f97316"
              stroke="#f97316"
              strokeWidth="2"
            />
            <path d="M15 247H465" stroke="#fff" opacity=".15" />
          </svg>
        </div>
      </section>
      <div className="grid gap-3 md:grid-cols-2">
        {[
          {
            name: "Carreira técnica",
            icon: Route,
            text: "Conhecimento, maturidade, autonomia e complexidade dos projetos. Excelência técnica, referência para o setor e participação em decisões.",
            items: ["Excelência técnica", "Autonomia", "Impacto"],
          },
          {
            name: "Carreira de liderança",
            icon: Users,
            text: "Gestão de pessoas, organização e planejamento. Desenvolvimento do setor, processos e resultados, com espaço para a atuação operacional.",
            items: ["Pessoas", "Planejamento", "Resultados"],
          },
        ].map(({ name, icon: Icon, text, items }) => (
          <article
            key={name}
            className="relative career-overview-card rounded-xl border bg-card p-5"
          >
            <div className="mb-3 flex items-center gap-3">
              <span className="rounded-xl bg-orange-50 p-2.5 text-primary">
                <Icon size={23} />
              </span>
              <h3 className="text-lg font-semibold">{name}</h3>
            </div>
            <p className="text-sm leading-6 text-muted-foreground">{text}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {items.map((item) => (
                <Badge key={item}>{item}</Badge>
              ))}
            </div>
          </article>
        ))}
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">
          Explore as possibilidades
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { name: "Arquitetura", icon: Building2 },
            { name: "Engenharia", icon: HardHat },
            { name: "Aprovação", icon: BadgeCheck },
            { name: "Liderança", icon: Users },
          ].map(({ name, icon: Icon }) => (
            <button
              key={name}
              onClick={() => explore(name)}
              className="career-overview-card group flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition hover:border-orange-300 hover:shadow-sm motion-reduce:transition-none"
            >
              <Icon size={21} className="shrink-0 text-primary" />
              <span className="flex-1 text-sm font-semibold">{name}</span>
              <ArrowUpRight
                size={17}
                className="text-muted-foreground transition-transform group-hover:-translate-y-0.5 motion-reduce:transform-none"
              />
            </button>
          ))}
        </div>
      </section>
      <section aria-labelledby="career-drivers">
        <h2 id="career-drivers" className="mb-3 text-lg font-semibold">
          O que impulsiona sua evolução?
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              name: "Conhecimento",
              icon: BookOpen,
              text: "Aprofundar o que você sabe e aplicar novos aprendizados no trabalho.",
            },
            {
              name: "Performance",
              icon: Target,
              text: "Entregar com qualidade, consistência e atenção aos resultados.",
            },
            {
              name: "Autonomia",
              icon: Compass,
              text: "Tomar decisões responsáveis e conduzir suas entregas com segurança.",
            },
            {
              name: "Maturidade profissional",
              icon: Brain,
              text: "Lidar com desafios, ouvir feedbacks e agir com responsabilidade.",
            },
            {
              name: "Iniciativa",
              icon: Zap,
              text: "Identificar oportunidades, propor melhorias e transformar ideias em ações.",
            },
            {
              name: "Cultura e colaboração",
              icon: HeartHandshake,
              text: "Compartilhar conhecimento, apoiar o time e praticar os valores da YouCon.",
            },
          ].map(({ name, icon: Icon, text }) => (
            <article
              key={name}
              className="career-overview-card rounded-xl border bg-card p-4"
            >
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Icon size={18} className="shrink-0 text-primary" />
                {name}
              </h3>
              <p className="text-sm leading-6 text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>
      <p className="mx-auto max-w-3xl py-3 text-center text-sm leading-7 text-muted-foreground">
        O crescimento é uma construção, não uma contagem de tempo. Cada
        trajetória é única. Evoluir significa ampliar suas competências, assumir
        novos desafios e gerar cada vez mais valor.
      </p>
    </div>
  );
}
export function AscendingPath({
  levels,
  currentLevel,
  management,
  select,
  edit,
  move,
  remove,
  newLevel,
}: {
  levels: Level[];
  currentLevel?: string;
  management: boolean;
  select: (l: Level) => void;
  edit: (l: Level) => void;
  move: (l: Level, direction: -1 | 1) => void;
  remove: (l: Level) => void;
  newLevel: () => void;
}) {
  const ordered = [...levels].sort(
    (a, b) => a.order - b.order || a.id.localeCompare(b.id),
  );
  const leadership = ordered[0]?.path === "leadership";
  const groups: Level[][] = [];
  if (leadership) ordered.forEach((l) => groups.push([l]));
  else {
    const interns = ordered.filter((l) => l.intern),
      rest = ordered.filter((l) => !l.intern);
    if (interns.length) groups.push(interns);
    for (let i = 0; i < rest.length; i += 3) groups.push(rest.slice(i, i + 3));
  }
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <MoveUpRight size={18} className="text-primary" />
          {leadership ? "Carreira de liderança" : "Carreira técnica"}
        </div>
        {management && (
          <Button size="sm" onClick={newLevel}>
            <Plus />
            Novo nível
          </Button>
        )}
      </header>
      <div className="career-topography overflow-x-auto p-4 md:p-6">
        <div
          className="relative flex min-w-[680px] items-end gap-3 pb-2"
          style={{ minHeight: leadership ? 300 : 410 }}
        >
          {groups.map((group, i) => (
            <div
              key={group[0].id}
              className="relative z-10 flex min-w-40 flex-1 flex-col-reverse gap-2"
              style={{ paddingBottom: Math.min(i * 32, 160) }}
            >
              {group.map((l) => (
                <article
                  key={l.id}
                  data-stage={
                    l.intern
                      ? "intern"
                      : l.path === "leadership"
                        ? "leader"
                        : l.name.startsWith("Sênior")
                          ? "senior"
                          : l.name.startsWith("Pleno")
                            ? "mid"
                            : "junior"
                  }
                  data-current={l.id === currentLevel}
                  className="career-level group relative rounded-xl border bg-white shadow-sm"
                >
                  <button
                    onClick={() => select(l)}
                    className="w-full p-4 text-left"
                  >
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
                      {l.intern
                        ? "O começo de uma trajetória"
                        : l.path === "leadership"
                          ? "Liderança"
                          : "Desenvolvimento técnico"}
                    </p>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="career-level-icon rounded-lg p-2">
                        {l.intern ? (
                          <Sprout size={18} />
                        ) : l.path === "leadership" ? (
                          <Award size={18} />
                        ) : l.name.startsWith("Sênior") ? (
                          <Gem size={18} />
                        ) : (
                          <Layers size={18} />
                        )}
                      </span>
                      {l.id === currentLevel && (
                        <span className="rounded-full bg-stone-900 px-2 py-1 text-[10px] font-semibold text-white">
                          Você está aqui
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold">{l.name}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {l.intern
                        ? "Ingresso direto em 4h ou 6h"
                        : "Conhecer este nível"}{" "}
                      <ArrowUpRight size={12} className="inline" />
                    </p>
                    {management && !l.published && (
                      <span className="mt-2 inline-block text-[10px] text-amber-700">
                        Não publicado
                      </span>
                    )}
                  </button>
                  {management && (
                    <details className="absolute right-1 top-1">
                      <summary
                        aria-label={`Opções do nível ${l.name}`}
                        className="cursor-pointer list-none rounded p-1 hover:bg-muted"
                      >
                        <MoreHorizontal size={16} />
                      </summary>
                      <div className="absolute right-0 z-30 grid min-w-40 rounded-xl border bg-card p-1 shadow-xl">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="justify-start"
                          onClick={(e) => {
                            e.currentTarget
                              .closest("details")
                              ?.removeAttribute("open");
                            edit(l);
                          }}
                        >
                          Editar nível
                        </Button>
                        {[-1, 1].map((d) => (
                          <Button
                            key={d}
                            size="sm"
                            variant="ghost"
                            className="justify-start"
                            disabled={
                              d === -1
                                ? ordered[0].id === l.id
                                : ordered.at(-1)?.id === l.id
                            }
                            onClick={(e) => {
                              e.currentTarget
                                .closest("details")
                                ?.removeAttribute("open");
                              move(l, d as -1 | 1);
                            }}
                          >
                            {d === -1 ? "Mover antes" : "Mover depois"}
                          </Button>
                        ))}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="justify-start text-destructive"
                          onClick={(e) => {
                            e.currentTarget
                              .closest("details")
                              ?.removeAttribute("open");
                            remove(l);
                          }}
                        >
                          Excluir nível
                        </Button>
                      </div>
                    </details>
                  )}
                </article>
              ))}
            </div>
          ))}
          {!groups.length && (
            <p className="text-sm text-muted-foreground">
              Nenhum nível publicado nesta trilha.
            </p>
          )}
        </div>
      </div>
      <footer className="border-t px-4 py-2 text-xs text-muted-foreground">
        Possibilidades de desenvolvimento, sem prazo obrigatório ou progressão
        automática. Os dois caminhos têm a mesma importância.
      </footer>
    </section>
  );
}
