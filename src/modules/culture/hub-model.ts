import {
  admin,
  assert,
  uid,
  validDate,
  type Scope,
  type Contract,
} from "../career/model";
import { current, initialRegistry, type Registry } from "../people/registry";
import type { Attachment } from "../documents/model";
import type { CultureState } from "./model";
export const tabs = [
  "#SomosYouCon",
  "Nossa Essência",
  "Nossa Jornada",
] as const;
// Stable content slots preserve every previously edited banner, independent of navigation.
const bannerSections = [
  "#SomosYouCon",
  "Nossa Essência",
  "Cultura na Prática",
  "Atitudes que Inspiram",
  "Nossa Jornada",
  "Rituais e Eventos",
];
export type Tab = (typeof tabs)[number];
export const statuses = [
  "Rascunho",
  "Aguardando aprovação",
  "Ajustes solicitados",
  "Aprovado e publicado",
  "Rejeitado",
  "Arquivado",
] as const;
export type Status = (typeof statuses)[number];
export type Audience = { contracts: Contract[]; sectors: string[] };
export const everyone = (): Audience => ({
  contracts: ["CLT", "Estágio", "PJ"],
  sectors: [],
});
export type Person = {
  id: string;
  user: string;
  name: string;
  photo?: string;
  sector: string;
  contract: Contract;
  active: boolean;
};
export type Media = {
  id: string;
  title: string;
  body: string;
  image?: Attachment;
  video?: Attachment;
  audience: Audience;
  archived: boolean;
  demo: boolean;
};
export type Banner = Media & { kicker: string };
export type Value = Media & {
  symbol: string;
  positive: string[];
  incompatible: string[];
  examples: string[];
};
export type Event = Media & {
  date: string;
  time: string;
  location: string;
  category: string;
  extra: string;
};
export type Milestone = Media & {
  date: string;
  category: string;
  photos: Attachment[];
};
export type Album = Media & {
  date: string;
  event?: string;
  photos: Attachment[];
};
export type Payload = {
  title: string;
  body: string;
  category: string;
  value?: string;
  recipient?: string;
  files: Attachment[];
  audience: Audience;
  onWall: boolean;
};
export type Decision = {
  id: string;
  at: string;
  by: string;
  name: string;
  status: Status;
  note: string;
  snapshot: Payload;
};
export type Submission = {
  id: string;
  kind: "Publicação" | "Experiência" | "Reconhecimento";
  author: string;
  createdAt: string;
  updatedAt: string;
  status: Status;
  draft: Payload;
  published?: Payload;
  publishedAt?: string;
  history: Decision[];
  demo: boolean;
};
export type Comment = {
  id: string;
  target: string;
  author: string;
  text: string;
  at: string;
  hidden: boolean;
  history: { at: string; by: string; reason: string }[];
};
export type Hub = {
  version: 2;
  org: string;
  people: Person[];
  sectors: string[];
  banners: Banner[];
  identity: Media[];
  values: Value[];
  phrases: Media[];
  posts: Submission[];
  events: Event[];
  milestones: Milestone[];
  albums: Album[];
  comments: Comment[];
  reactions: { target: string; users: string[]; count?: number }[];
  saved: { user: string; ids: string[] }[];
  legacy?: CultureState;
  institutionHistory: {
    at: string;
    by: string;
    collection: string;
    item: unknown;
  }[];
};
export type Collection =
  | "banners"
  | "identity"
  | "values"
  | "phrases"
  | "events"
  | "milestones"
  | "albums";
export type Institution = Banner | Value | Event | Milestone | Album | Media;
const now = () => new Date().toISOString();
export const dateLabel = (v: string) =>
  v.length === 4
    ? v
    : new Date(v.length === 10 ? v + "T12:00:00Z" : v).toLocaleDateString(
        "pt-BR",
        { day: "2-digit", month: "long", year: "numeric" },
      );
const guard = (s: Hub, c: Scope, manage = false) => {
  assert(s.org === c.org, "Organização não autorizada.");
  if (manage) assert(admin(c), "Gestão exclusiva de RH e Diretoria.");
};
export function syncDirectory(s: Hub, r: Registry): Hub {
  const people = r.people.map((p) => {
    const e = current(p) ?? p.engagements.at(-1);
    return {
      id: p.id,
      user: `demo-account:${p.id}`,
      name: p.name,
      photo: p.photo,
      sector: e?.department ?? "",
      contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
        e?.type ?? "clt"
      ],
      active: !!current(p),
    };
  });
  return {
    ...s,
    people: [
      ...people,
      ...s.people
        .filter((p) => !people.some((x) => x.id === p.id))
        .map((p) => ({ ...p, active: false })),
    ],
    sectors: r.settings.sectors.filter((x) => x.active).map((x) => x.name),
  };
}
export const actor = (s: Hub, c: Scope) =>
  s.people.find((p) => p.user === c.user) ?? {
    id: c.user,
    user: c.user,
    name: c.name,
    sector: "",
    contract: c.contract,
    active: true,
  };
export function allowed(s: Hub, c: Scope, a: Audience) {
  return (
    a.contracts.includes(c.contract) &&
    (!a.sectors.length || a.sectors.includes(actor(s, c).sector))
  );
}
function audience(a: Audience) {
  assert(
    a &&
      a.contracts.length > 0 &&
      a.contracts.every((x) => ["CLT", "Estágio", "PJ"].includes(x)) &&
      Array.isArray(a.sectors),
    "Selecione um público elegível.",
  );
}
function file(f: Attachment) {
  if (
    ["/demo/culture/together.svg", "/demo/culture/gathering.svg"].includes(
      f.url,
    ) &&
    f.type === "image/svg+xml"
  )
    return;
  assert(
    (f.url.startsWith("blob:") ||
      f.url.startsWith("/demo/culture/") ||
      f.url.startsWith("/demo/academy/")) &&
      f.size >= 0 &&
      f.size <= 25 * 1024 * 1024,
    "Use um arquivo local de até 25 MB.",
  );
  assert(
    /^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm))$/.test(f.type),
    "Use imagens PNG, JPEG, WebP, GIF ou vídeos MP4/WebM.",
  );
}
function media(v: Media) {
  assert(v.title.trim(), "Informe o título.");
  audience(v.audience);
  if (v.image) {
    file(v.image);
    assert(v.image.type.startsWith("image/"), "A capa deve ser uma imagem.");
  }
  if (v.video) {
    file(v.video);
    assert(v.video.type.startsWith("video/"), "Use um vídeo MP4/WebM.");
  }
}
export function visiblePayload(s: Hub, c: Scope, p: Submission) {
  guard(s, c);
  return p.status !== "Arquivado" &&
    p.published &&
    allowed(s, c, p.published.audience)
    ? p.published
    : undefined;
}
export function projection(s: Hub, c: Scope): Hub {
  guard(s, c);
  if (admin(c)) return s;
  const posts = s.posts.flatMap((p) => {
    if (p.author === c.user) return [p];
    const published = visiblePayload(s, c, p);
    return published
      ? [
          {
            ...p,
            status: "Aprovado e publicado" as const,
            draft: published,
            history: [],
            published,
          },
        ]
      : [];
  });
  const ids = new Set(
    posts.filter((p) => visiblePayload(s, c, p)).map((p) => p.id),
  );
  const pick = <T extends Media>(xs: T[]) =>
    xs.filter((x) => !x.archived && allowed(s, c, x.audience));
  return {
    ...s,
    legacy: undefined,
    institutionHistory: [],
    banners: pick(s.banners),
    identity: pick(s.identity),
    values: pick(s.values),
    phrases: pick(s.phrases),
    events: pick(s.events),
    milestones: pick(s.milestones),
    albums: pick(s.albums),
    posts,
    comments: s.comments
      .filter((x) => ids.has(x.target) && (!x.hidden || x.author === c.user))
      .map((x) => ({ ...x, history: x.author === c.user ? x.history : [] })),
    reactions: s.reactions
      .filter((x) => ids.has(x.target))
      .map((x) => ({
        target: x.target,
        users: x.users.includes(c.user) ? [c.user] : [],
        count: x.users.length,
      })),
    saved: s.saved.filter((x) => x.user === c.user),
  };
}
function validatePayload(s: Hub, p: Payload, kind: Submission["kind"]) {
  assert(p.title.trim() && p.body.trim(), "Preencha o título e a mensagem.");
  assert(p.category.trim(), "Selecione a categoria.");
  audience(p.audience);
  p.files.forEach(file);
  if (kind !== "Publicação")
    assert(
      s.values.some((v) => v.id === p.value && !v.archived),
      "Selecione um valor cultural disponível.",
    );
  if (kind === "Reconhecimento")
    assert(
      s.people.some((x) => x.id === p.recipient && x.active),
      "Selecione um profissional ativo da Base Central.",
    );
}
export function saveSubmission(
  s: Hub,
  c: Scope,
  input: Pick<Submission, "id" | "kind" | "draft">,
  action: "draft" | "send" | "publish",
): Hub {
  guard(s, c);
  const old = s.posts.find((x) => x.id === input.id);
  assert(
    !old || admin(c) || old.author === c.user,
    "Você pode editar somente os próprios envios.",
  );
  assert(
    !old || old.kind === input.kind,
    "O tipo do envio não pode ser alterado.",
  );
  assert(
    action !== "publish" || admin(c),
    "Publicação direta exclusiva de RH e Diretoria.",
  );
  if (action !== "draft") {
    validatePayload(s, input.draft, input.kind);
    if (input.draft.value && !admin(c))
      assert(
        s.values.some(
          (v) =>
            v.id === input.draft.value &&
            !v.archived &&
            allowed(s, c, v.audience),
        ),
        "Valor cultural indisponível para este perfil.",
      );
  } else audience(input.draft.audience);
  const status: Status =
    action === "draft"
      ? "Rascunho"
      : action === "send"
        ? "Aguardando aprovação"
        : "Aprovado e publicado";
  const a = actor(s, c);
  const row: Submission = {
    id: old?.id ?? (input.id || uid()),
    kind: input.kind,
    author: old?.author ?? c.user,
    createdAt: old?.createdAt ?? now(),
    updatedAt: now(),
    status,
    draft: structuredClone(input.draft),
    published:
      action === "publish"
        ? structuredClone(input.draft)
        : old?.status === "Arquivado"
          ? undefined
          : old?.published,
    publishedAt: action === "publish" ? now() : old?.publishedAt,
    history: [
      ...(old?.history ?? []),
      {
        id: uid(),
        at: now(),
        by: c.user,
        name: a.name,
        status,
        note:
          action === "draft"
            ? "Rascunho salvo"
            : action === "publish"
              ? "Publicação direta"
              : "Enviado para análise",
        snapshot: structuredClone(input.draft),
      },
    ],
    demo: old?.demo ?? true,
  };
  return {
    ...s,
    people: s.people.some((p) => p.user === c.user)
      ? s.people
      : [...s.people, a],
    posts: old
      ? s.posts.map((x) => (x.id === old.id ? row : x))
      : [...s.posts, row],
  };
}
export function decide(
  s: Hub,
  c: Scope,
  id: string,
  status: Status,
  note: string,
): Hub {
  guard(s, c, true);
  assert(
    [
      "Aprovado e publicado",
      "Ajustes solicitados",
      "Rejeitado",
      "Arquivado",
    ].includes(status),
    "Decisão inválida.",
  );
  const p = s.posts.find((x) => x.id === id);
  assert(p, "Envio não encontrado.");
  assert(
    status === "Arquivado" || p.status === "Aguardando aprovação",
    "Este envio já foi analisado.",
  );
  assert(
    !["Rejeitado", "Ajustes solicitados"].includes(status) || note.trim(),
    "Informe a justificativa da decisão.",
  );
  if (status === "Aprovado e publicado") validatePayload(s, p.draft, p.kind);
  return {
    ...s,
    posts: s.posts.map((x) =>
      x.id === id
        ? {
            ...x,
            status,
            updatedAt: now(),
            published:
              status === "Aprovado e publicado"
                ? structuredClone(x.draft)
                : x.published,
            publishedAt:
              status === "Aprovado e publicado" ? now() : x.publishedAt,
            history: [
              ...x.history,
              {
                id: uid(),
                at: now(),
                by: c.user,
                name: actor(s, c).name,
                status,
                note: note.trim() || status,
                snapshot: structuredClone(x.draft),
              },
            ],
          }
        : x,
    ),
  };
}
function publicTarget(s: Hub, c: Scope, id: string) {
  const p = s.posts.find((x) => x.id === id);
  assert(
    p && visiblePayload(s, c, p),
    "Publicação indisponível para este perfil.",
  );
}
export function react(s: Hub, c: Scope, id: string): Hub {
  guard(s, c);
  publicTarget(s, c, id);
  const old = s.reactions.find((x) => x.target === id) ?? {
    target: id,
    users: [],
  };
  return {
    ...s,
    reactions: [
      ...s.reactions.filter((x) => x.target !== id),
      {
        target: id,
        users: old.users.includes(c.user)
          ? old.users.filter((x) => x !== c.user)
          : [...old.users, c.user],
      },
    ],
  };
}
export function bookmark(s: Hub, c: Scope, id: string): Hub {
  guard(s, c);
  publicTarget(s, c, id);
  const old = s.saved.find((x) => x.user === c.user)?.ids ?? [];
  return {
    ...s,
    saved: [
      ...s.saved.filter((x) => x.user !== c.user),
      {
        user: c.user,
        ids: old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
      },
    ],
  };
}
export function comment(s: Hub, c: Scope, id: string, text: string): Hub {
  guard(s, c);
  publicTarget(s, c, id);
  assert(text.trim(), "Escreva seu comentário.");
  const a = actor(s, c);
  return {
    ...s,
    people: s.people.some((x) => x.user === c.user)
      ? s.people
      : [...s.people, a],
    comments: [
      ...s.comments,
      {
        id: uid(),
        target: id,
        author: c.user,
        text: text.trim(),
        at: now(),
        hidden: false,
        history: [],
      },
    ],
  };
}
export function moderate(
  s: Hub,
  c: Scope,
  id: string,
  hide: boolean,
  reason: string,
): Hub {
  guard(s, c, true);
  assert(reason.trim(), "Informe o motivo da moderação.");
  assert(
    s.comments.some((x) => x.id === id),
    "Comentário não encontrado.",
  );
  return {
    ...s,
    comments: s.comments.map((x) =>
      x.id === id
        ? {
            ...x,
            hidden: hide,
            history: [...x.history, { at: now(), by: c.user, reason }],
          }
        : x,
    ),
  };
}
export function saveInstitution(
  s: Hub,
  c: Scope,
  key: Collection,
  item: Institution,
): Hub {
  guard(s, c, true);
  media(item);
  if (key === "banners")
    assert(
      s.banners.some((x) => x.id === item.id),
      "Banner inválido.",
    );
  if (key === "values") {
    const v = item as Value;
    assert(v.symbol.trim(), "Selecione um símbolo.");
    const clean = (rows: string[]) => rows.map((x) => x.trim()).filter(Boolean);
    item = {
      ...v,
      positive: clean(v.positive),
      incompatible: clean(v.incompatible),
      examples: clean(v.examples),
    };
  }
  if (key === "events") {
    const e = item as Event;
    assert(
      validDate(e.date) &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) &&
        e.location.trim(),
      "Informe data, horário e local ou link do evento.",
    );
    if (/^https?:/i.test(e.location)) safeLink(e.location);
  }
  if (key === "milestones" || key === "albums") {
    const m = item as Milestone;
    assert(
      (/^\d{4}$/.test(m.date) && key === "milestones") || validDate(m.date),
      "Informe um ano ou uma data válida.",
    );
    m.photos.forEach(file);
    assert(
      m.photos.every((p) => p.type.startsWith("image/")),
      "Use imagens na galeria.",
    );
    if (key === "albums") {
      const a = item as Album;
      assert(
        !a.event || s.events.some((e) => e.id === a.event),
        "Selecione um evento existente.",
      );
    }
  }
  const old = (s[key] as Media[]).find((x) => x.id === item.id);
  const rows = (s[key] as Institution[]).some((x) => x.id === item.id)
    ? (s[key] as Institution[]).map((x) =>
        x.id === item.id ? structuredClone(item) : x,
      )
    : [...(s[key] as Institution[]), structuredClone(item)];
  return {
    ...s,
    [key]: rows,
    institutionHistory: [
      ...s.institutionHistory,
      { at: now(), by: c.user, collection: key, item: old ?? item },
    ],
  };
}
export function moveInstitution(
  s: Hub,
  c: Scope,
  key: Collection,
  id: string,
  delta: number,
): Hub {
  guard(s, c, true);
  const rows = [...s[key]];
  const i = rows.findIndex((x) => x.id === id),
    to = i + delta;
  assert(
    i >= 0 && to >= 0 && to < rows.length,
    "Não é possível mover nesta direção.",
  );
  [rows[i], rows[to]] = [rows[to], rows[i]];
  return { ...s, [key]: rows };
}
export function safeLink(v: string) {
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    throw new Error("Informe um link HTTPS válido.");
  }
  assert(
    u.protocol === "https:" && !u.username && !u.password,
    "Use um link HTTPS sem credenciais.",
  );
  return u.href;
}
export function blank(key: Collection): Institution {
  const base: Media = {
    id: uid(),
    title: "",
    body: "",
    audience: everyone(),
    archived: false,
    demo: true,
  };
  return key === "values"
    ? { ...base, symbol: "Heart", positive: [], incompatible: [], examples: [] }
    : key === "events"
      ? {
          ...base,
          date: new Date().toISOString().slice(0, 10),
          time: "16:00",
          location: "",
          category: "Integração",
          extra: "",
        }
      : key === "milestones"
        ? {
            ...base,
            date: String(new Date().getFullYear()),
            category: "Marco",
            photos: [],
          }
        : key === "albums"
          ? { ...base, date: new Date().toISOString().slice(0, 10), photos: [] }
          : key === "banners"
            ? { ...base, kicker: "YOUCON / CULTURA" }
            : base;
}
export function initialHub(c: Scope, legacy?: CultureState): Hub {
  const img = (id: string): Attachment => ({
    id,
    name: "Ilustração demonstrativa",
    url: `/demo/culture/${id}.svg`,
    size: 1000,
    type: "image/svg+xml",
  });
  // Built-in illustrative artwork is not accepted as a user upload; editors keep it unchanged.
  const a = everyone(),
    d = new Date(),
    date = (n: number) =>
      new Date(d.getTime() + n * 86400000).toISOString().slice(0, 10);
  const base = (id: string, title: string, body: string): Media => ({
    id,
    title,
    body,
    audience: a,
    archived: false,
    demo: true,
  });
  const s: Hub = {
    version: 2,
    org: c.org,
    people: [],
    sectors: [],
    legacy,
    banners: bannerSections.map((t, i) => ({
      ...base(
        `banner-${i}`,
        [
          "O futuro que construímos começa com quem somos.",
          "É a nossa essência que nos conecta.",
          "Cultura não é só o que dizemos. É o que fazemos.",
          "Pequenas atitudes. Grandes conexões.",
          "Cada capítulo tem um pouco de nós.",
          "Momentos que aproximam.",
        ][i],
        [
          "Pertencimento, orgulho e conexão. Uma história construída por todos nós.",
          "Nosso propósito, nossas escolhas e o jeito de construir juntos.",
          "Conheça os valores e compartilhe como eles aparecem no seu dia a dia.",
          "Reconheça quem faz a diferença com uma atitude que inspira.",
          "Memórias, encontros e conquistas que fazem parte da nossa trajetória.",
          "Encontros para compartilhar, celebrar e fortalecer nossas conexões.",
        ][i],
      ),
      kicker: t,
      image: i === 0 || i === 1 ? img("together") : undefined,
    })),
    identity: [
      base(
        "purpose",
        "Propósito",
        "Conteúdo demonstrativo. O propósito oficial será cadastrado pelo RH e pela Diretoria.",
      ),
      base(
        "mission",
        "Missão",
        "Conteúdo demonstrativo. Missão oficial aguardando cadastro.",
      ),
      base(
        "vision",
        "Visão",
        "Conteúdo demonstrativo. Visão oficial aguardando cadastro.",
      ),
      base(
        "identity",
        "Nossa identidade",
        "Somos pessoas construindo conexões. Texto ilustrativo, não representa uma declaração oficial.",
      ),
    ],
    values: [
      {
        ...base(
          "collaboration",
          "Colaboração",
          "Exemplo demonstrativo: compartilhar conhecimento e construir soluções em conjunto.",
        ),
        symbol: "Users",
        positive: [
          "Compartilhar aprendizados.",
          "Ajudar a encontrar soluções.",
        ],
        incompatible: ["Reter informações importantes para o trabalho."],
        examples: [
          "A equipe revisou uma entrega em conjunto e compartilhou as melhorias.",
        ],
      },
      {
        ...base(
          "excellence",
          "Excelência",
          "Exemplo demonstrativo: cuidar dos detalhes e aprender com cada entrega.",
        ),
        symbol: "Sparkles",
        positive: [
          "Revisar entregas antes de compartilhar.",
          "Buscar melhorias com abertura ao diálogo.",
        ],
        incompatible: ["Repetir falhas sem buscar compreender suas causas."],
        examples: ["Uma revisão coletiva trouxe mais clareza para o projeto."],
      },
      {
        ...base(
          "initiative",
          "Iniciativa",
          "Exemplo demonstrativo: propor caminhos e contribuir com responsabilidade.",
        ),
        symbol: "Compass",
        positive: ["Propor soluções com contexto."],
        incompatible: ["Ignorar um problema que afeta a entrega."],
        examples: [
          "Uma sugestão simples melhorou a organização das informações.",
        ],
      },
    ],
    phrases: [
      base(
        "phrase-1",
        "A nossa melhor construção é feita de pessoas.",
        "Frase demonstrativa",
      ),
    ],
    posts: [],
    events: [
      {
        ...base(
          "event-monthly",
          "Monthly YouCon · exemplo",
          "Um encontro fictício para compartilhar aprendizados e celebrar conquistas coletivas.",
        ),
        date: date(5),
        time: "16:00",
        location: "Espaço de convivência · demonstrativo",
        category: "Monthly",
        extra: "Agenda informativa, sem inscrição.",
        image: img("gathering"),
      },
      {
        ...base(
          "event-coffee",
          "Café com a equipe · exemplo",
          "Uma pausa para conversar e trocar experiências.",
        ),
        date: date(12),
        time: "09:00",
        location: "Escritório · demonstrativo",
        category: "Integração",
        extra: "",
      },
      {
        ...base(
          "event-past",
          "Encontro de integração · exemplo",
          "Um registro fictício de um momento da equipe.",
        ),
        date: date(-25),
        time: "15:00",
        location: "Escritório · demonstrativo",
        category: "Integração",
        extra: "",
        image: img("gathering"),
      },
    ],
    milestones: [
      {
        ...base(
          "milestone-1",
          "O começo de uma história · exemplo",
          "Marco ilustrativo. A data de fundação e a história oficial ainda devem ser cadastradas.",
        ),
        date: "2026",
        category: "História",
        photos: [],
        image: img("together"),
      },
      {
        ...base(
          "milestone-2",
          "Novas conexões · exemplo",
          "Uma memória demonstrativa para explorar os registros da jornada.",
        ),
        date: date(-25),
        category: "Equipe",
        photos: [img("gathering")],
        image: img("gathering"),
      },
    ],
    albums: [
      {
        ...base(
          "album-1",
          "Momentos de integração · exemplo",
          "Galeria ilustrativa. Substitua pelos registros institucionais autorizados.",
        ),
        date: date(-25),
        event: "event-past",
        photos: [img("gathering"), img("together")],
        image: img("gathering"),
      },
    ],
    comments: [],
    reactions: [],
    saved: [],
    institutionHistory: [],
  };
  const out = syncDirectory(s, initialRegistry(c.org));
  const [p1, p2] = out.people;
  const payload = (title: string, body: string, category: string): Payload => ({
    title,
    body,
    category,
    files: [],
    audience: everyone(),
    onWall: true,
  });
  out.posts = [
    {
      id: "culture-post-1",
      kind: "Publicação",
      author: p1.user,
      createdAt: date(-3) + "T12:00:00Z",
      updatedAt: date(-3) + "T12:00:00Z",
      status: "Aprovado e publicado",
      draft: payload(
        "Aprender juntos faz diferença",
        "Nesta experiência fictícia, a equipe compartilhou boas práticas de revisão e encontrou soluções em conjunto.",
        "Boas práticas",
      ),
      published: {
        ...payload(
          "Aprender juntos faz diferença",
          "Nesta experiência fictícia, a equipe compartilhou boas práticas de revisão e encontrou soluções em conjunto.",
          "Boas práticas",
        ),
        files: [img("gathering")],
      },
      publishedAt: date(-3) + "T12:00:00Z",
      history: [],
      demo: true,
    },
    {
      id: "culture-recognition-1",
      kind: "Reconhecimento",
      author: p1.user,
      createdAt: date(-2) + "T12:00:00Z",
      updatedAt: date(-2) + "T12:00:00Z",
      status: "Aprovado e publicado",
      draft: {
        ...payload(
          "Uma ajuda que inspirou",
          "Obrigada por compartilhar seu conhecimento e ajudar a equipe a encontrar um novo caminho. Reconhecimento fictício.",
          "Colaboração",
        ),
        recipient: p2.id,
        value: "collaboration",
      },
      published: {
        ...payload(
          "Uma ajuda que inspirou",
          "Obrigada por compartilhar seu conhecimento e ajudar a equipe a encontrar um novo caminho. Reconhecimento fictício.",
          "Colaboração",
        ),
        recipient: p2.id,
        value: "collaboration",
      },
      publishedAt: date(-2) + "T12:00:00Z",
      history: [],
      demo: true,
    },
  ];
  if (legacy) {
    const old = legacy.versions.at(-1)?.content;
    if (old) {
      if (old.hero.image || legacy.versions.length > 1)
        out.banners[0] = {
          ...out.banners[0],
          title: old.hero.title,
          body: old.hero.subtitle,
          kicker: old.hero.kicker,
          image: old.hero.image ?? out.banners[0].image,
        };
      for (const section of old.sections) {
        if (section.layout === "Valores" && legacy.versions.length > 1)
          for (const i of section.items)
            out.values.push({
              ...base(`legacy-${i.id}`, i.title, i.subtitle),
              symbol: "Heart",
              image: i.image,
              positive: [],
              incompatible: [],
              examples: [],
            });
      }
    }
  }
  return out;
}
