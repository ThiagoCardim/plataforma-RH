export type HomeAccess = {
  people: boolean;
  dashboard: boolean;
  management: boolean;
  leader: boolean;
  career: boolean;
  pdi: boolean;
  performance: boolean;
  offboarding: boolean;
  recruitment: "hr" | "director" | "leader" | null;
};
export type Shortcut = {
  id: string;
  title: string;
  description: string;
  href: string;
  icon:
    | "people"
    | "dashboard"
    | "journey"
    | "career"
    | "remote"
    | "performance"
    | "trophy"
    | "academy"
    | "culture"
    | "policies"
    | "referrals"
    | "goals";
};
/** Presentation catalog follows existing page guards; it never grants access. Persist IDs, never user-provided URLs. */
export function availableShortcuts(a: HomeAccess): Shortcut[] {
  return [
    {
      id: "onboarding",
      title: "Onboarding",
      description: "Acompanhe sua jornada",
      href: "/onboarding-offboarding",
      icon: "journey" as const,
    },
    {
      id: "home-office",
      title: "Home Office",
      description: "Escalas e relatórios",
      href: "/home-office",
      icon: "remote" as const,
    },
    {
      id: "academy",
      title: "YouCon Academy",
      description: "Conteúdos e aprendizagem",
      href: "/youcon-academy",
      icon: "academy" as const,
    },
    {
      id: "policies",
      title: "Políticas e Compliance",
      description: "Consulte os documentos",
      href: "/politicas-compliance",
      icon: "policies" as const,
    },
    {
      id: "culture",
      title: "Cultura",
      description: "Nossa história e valores",
      href: "/cultura",
      icon: "culture" as const,
    },
    {
      id: "youconnect",
      title: "YouConnect",
      description: "Programa de indicações",
      href: "/programa-de-indicacao-de-vagas",
      icon: "referrals" as const,
    },
    {
      id: "hall",
      title: "Hall de Destaques",
      description: "Reconhecimentos publicados",
      href: "/hall-de-destaques",
      icon: "trophy" as const,
    },
    ...(a.people
      ? [
          {
            id: "people",
            title: "Colaboradores",
            description: "Base Central de Pessoas",
            href: "/gente-gestao/pessoas",
            icon: "people" as const,
          },
        ]
      : []),
    ...(a.dashboard
      ? [
          {
            id: "dashboard",
            title: "Dashboard Gerencial",
            description: "Abra a visão gerencial",
            href: "/gente-gestao/dashboard",
            icon: "dashboard" as const,
          },
        ]
      : []),
    ...(a.offboarding
      ? [
          {
            id: "offboarding",
            title: "Offboarding",
            description: "Acompanhe os processos",
            href: "/offboarding",
            icon: "journey" as const,
          },
        ]
      : []),
    ...(a.career
      ? [
          {
            id: "career",
            title: "Plano de Carreira",
            description: "Caminhos de desenvolvimento",
            href: "/plano-de-carreira",
            icon: "career" as const,
          },
        ]
      : []),
    ...(a.pdi
      ? [
          {
            id: "pdi",
            title: "PDI",
            description: "Planos de desenvolvimento",
            href: "/pdi",
            icon: "career" as const,
          },
        ]
      : []),
    ...(a.performance
      ? [
          {
            id: "performance",
            title: "Avaliação de Desempenho",
            description: "Consulte as avaliações",
            href: "/avaliacao-de-desempenho",
            icon: "performance" as const,
          },
        ]
      : []),
    ...(a.management || (a.leader && a.performance)
      ? [
          {
            id: "leader-goals",
            title: "Metas dos Líderes",
            description: "Metas e acompanhamento",
            href: "/metas-dos-lideres",
            icon: "goals" as const,
          },
        ]
      : []),
    ...(a.management
      ? [
          {
            id: "surveys",
            title: "Pesquisas Internas",
            description: "Clima e questionários",
            href: "/pesquisas-internas",
            icon: "performance" as const,
          },
        ]
      : []),
    ...(a.recruitment
      ? [
          {
            id: "selection",
            title: "Processo Seletivo",
            description: "Acompanhe o Kanban",
            href: "/recrutamento/processo-seletivo",
            icon: "people" as const,
          },
        ]
      : []),
    ...(a.recruitment === "hr"
      ? [
          {
            id: "resumes",
            title: "Banco de Currículos",
            description: "Consulte os talentos",
            href: "/recrutamento/talentos",
            icon: "people" as const,
          },
          {
            id: "admission",
            title: "Admissão Digital",
            description: "Processos de admissão",
            href: "/recrutamento/admissao",
            icon: "journey" as const,
          },
        ]
      : []),
  ];
}
export type HomePreferences = { version: 1; ids: string[] };
export function defaultShortcuts(options: Shortcut[], a: HomeAccess) {
  const priority = a.management
    ? [
        "people",
        "selection",
        "leader-goals",
        "surveys",
        "home-office",
        "policies",
      ]
    : a.leader
      ? [
          "home-office",
          "onboarding",
          "leader-goals",
          "pdi",
          "academy",
          "performance",
        ]
      : [
          "onboarding",
          "home-office",
          "academy",
          "policies",
          "culture",
          "youconnect",
        ];
  const available = new Set(options.map((x) => x.id));
  return [...new Set([...priority, ...options.map((x) => x.id)])]
    .filter((id) => available.has(id))
    .slice(0, 6);
}
export function sanitizePreferences(
  value: unknown,
  options: Shortcut[],
  defaults: string[],
): HomePreferences {
  const v = value as Partial<HomePreferences> | null;
  const ids = v?.version === 1 && Array.isArray(v.ids) ? v.ids : defaults;
  const allowed = new Set(options.map((x) => x.id));
  return {
    version: 1,
    ids: [
      ...new Set(
        ids.filter(
          (id): id is string => typeof id === "string" && allowed.has(id),
        ),
      ),
    ].slice(0, 6),
  };
}
/** Demo-only view model: future adapters can supply published highlights from Culture/Hall without changing the home layout. */
export type HomeHighlight = {
  id: string;
  name: string;
  category: string;
  photo: string;
};
export const demoHighlights: HomeHighlight[] = [
  {
    id: "home-demo-1",
    name: "Marina Demo",
    category: "Destaque de Arquitetura",
    photo: "/demo/hall/portraits.png#1",
  },
  {
    id: "home-demo-2",
    name: "Caio Demo",
    category: "Destaque de Engenharia",
    photo: "/demo/hall/portraits.png#0",
  },
  {
    id: "home-demo-3",
    name: "Luana Demo",
    category: "Destaque Cultural",
    photo: "/demo/hall/portraits.png#3",
  },
];
export const demoNews = [
  {
    id: "connections",
    tag: "Encontros",
    title: "Conexões que fazem a diferença",
    excerpt: "Um espaço para compartilhar aprendizados e celebrar boas ideias.",
    body: "Este comunicado fictício exemplifica uma chamada para encontros e trocas da equipe. Aqui poderão aparecer temas, programação e orientações publicados pela YouCon. Não representa um evento agendado ou uma convocação real.",
    link: "/cultura",
    linkLabel: "Conhecer nossa cultura",
  },
  {
    id: "learning",
    tag: "Aprendizagem",
    title: "Seu próximo aprendizado começa com curiosidade",
    excerpt: "Explore conteúdos e descubra caminhos para aprender algo novo.",
    body: "Uma pausa para aprender também abre novas perspectivas. Este conteúdo demonstrativo apresenta o espaço de comunicados e direciona à experiência de aprendizagem já disponível na plataforma. Não anuncia cursos ou lançamentos institucionais reais.",
    link: "/youcon-academy",
    linkLabel: "Explorar YouCon Academy",
  },
  {
    id: "talent",
    tag: "Comunidade",
    title: "Uma boa conexão pode abrir novos caminhos",
    excerpt: "Conheça o YouConnect e a experiência de indicação de talentos.",
    body: "O YouConnect reúne a experiência de indicação de candidatos e acompanhamento de recompensas demonstrativas. Este é um exemplo de novidade para a página inicial; não anuncia uma campanha real, não garante premiações e não realiza pagamentos.",
    link: "/programa-de-indicacao-de-vagas",
    linkLabel: "Conhecer YouConnect",
  },
];
