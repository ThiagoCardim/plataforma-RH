"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  Plus,
  Heart,
  Sparkles,
  CalendarDays,
  ChevronDown,
  Bookmark,
  ImageIcon,
  Clock,
  MapPin,
  Settings,
  Search,
  Filter,
  FileText,
  Pencil,
  Archive,
  ArrowUp,
  ArrowDown,
  Check,
  Shield,
  History,
  Quote,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  TextField as Field,
  AreaField as Area,
  Pick,
} from "../academy/components";
import { Modal } from "../onboarding/components";
import { admin, type Scope } from "../career/model";
import type { DocumentsContext } from "../people/document-scope";
import type { Attachment } from "../documents/model";
import {
  type Media,
  type Tab,
  type Collection,
  type Institution,
  type Submission,
  type Event,
  tabs,
  allowed,
  visiblePayload,
  dateLabel,
  decide,
  moderate,
  saveInstitution,
  moveInstitution,
} from "./hub-model";
import { useCultureHub } from "./hub-store";
import {
  Intro,
  Photo,
  MediaView,
  Symbol,
  Status,
  Empty,
  IconAction,
  Menu,
  PostCard,
  PostDetail,
  Lightbox,
  Editorial,
} from "./hub-components";
import { InstitutionForm, SubmissionForm, DecisionForm } from "./hub-forms";
import "./hub.css";
import "./simplified.css";
const collections: Record<Collection, string> = {
  banners: "Banners",
  identity: "Essência",
  values: "Valores e comportamentos",
  phrases: "Frases institucionais",
  events: "Eventos",
  milestones: "Linha do tempo",
  albums: "Álbuns",
};
export function CultureWorkspace({
  scope: c,
  context,
  sharedKey,
}: {
  scope: Scope;
  context: DocumentsContext;
  sharedKey?: string;
}) {
  const local = useCultureHub(c, context, sharedKey),
    s = local.state;
  const [tab, setTab] = useState<Tab>("#SomosYouCon"),
    [managementOpen, setManagementOpen] = useState(false),
    [manage, setManage] = useState("Conteúdos"),
    [collection, setCollection] = useState<Collection>("banners"),
    [institution, setInstitution] = useState<{
      key: Collection;
      item?: Institution;
    } | null>(null),
    [compose, setCompose] = useState<{
      post?: Submission;
      kind?: Submission["kind"];
      value?: string;
    } | null>(null),
    [review, setReview] = useState<string | null>(null),
    [detail, setDetail] = useState<string | null>(null),
    [eventId, setEventId] = useState<string | null>(null),
    [lightbox, setLightbox] = useState<{
      files: Attachment[];
      index: number;
    } | null>(null),
    [own, setOwn] = useState(false),
    [savedOnly, setSavedOnly] = useState(false),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [eventView, setEventView] = useState("Próximos"),
    [agendaOpen, setAgendaOpen] = useState(false),
    [eventSearch, setEventSearch] = useState(""),
    [eventCategory, setEventCategory] = useState(""),
    [feedKind, setFeedKind] = useState("Todos"),
    [historyId, setHistoryId] = useState<string | null>(null),
    [confirm, setConfirm] = useState<{
      title: string;
      text: string;
      apply: () => Promise<boolean>;
    } | null>(null),
    [mod, setMod] = useState<{ id: string; hidden: boolean } | null>(null),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false);
  const switchTab = (v: Tab) => {
    setTab(v);
    setManagementOpen(false);
    setOwn(false);
    setSearch("");
    setCategory("");
    setSavedOnly(false);
    setFeedKind("Todos");
  };
  const openInstitution = (key: Collection, item?: Institution) => {
    local.clear();
    setInstitution({ key, item });
  };
  const publicRows = s.posts
    .filter((p) => !!visiblePayload(s, c, p))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const recognitions = publicRows.filter((p) => p.kind === "Reconhecimento");
  const wall = publicRows.filter(
    (p) =>
      p.kind === "Publicação" ||
      p.kind === "Reconhecimento" ||
      p.published?.onWall,
  );
  const active = <
    T extends { archived: boolean; audience: Parameters<typeof allowed>[2] },
  >(
    rows: T[],
  ) => rows.filter((x) => !x.archived && allowed(s, c, x.audience));
  const events = active(s.events).sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const upcoming = events.filter((e) => e.date >= today),
    values = active(s.values),
    currentBanner = active(s.banners).find(
      (b) =>
        b.id ===
        {
          "#SomosYouCon": "banner-0",
          "Nossa Essência": "banner-1",
          "Nossa Jornada": "banner-4",
        }[tab],
    ),
    ownRows = s.posts
      .filter((p) => p.author === c.user)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const practiceBanner = active(s.banners).find((b) => b.id === "banner-2"),
    recognitionBanner = active(s.banners).find((b) => b.id === "banner-3"),
    agendaBanner = active(s.banners).find((b) => b.id === "banner-5");
  const eventNeedle = eventSearch.toLocaleLowerCase("pt-BR");
  const filteredEvents = events.filter(
    (e) =>
      (eventView === "Próximos" ? e.date >= today : e.date < today) &&
      (!eventCategory || e.category === eventCategory) &&
      (!eventNeedle ||
        (e.title + " " + e.body)
          .toLocaleLowerCase("pt-BR")
          .includes(eventNeedle)),
  );
  const albums = active(s.albums),
    milestones = active(s.milestones);
  const memoriesVideo = [
    ...milestones,
    ...events.filter((e) => e.date < today),
  ].filter((x) => x.video);
  const saved = s.saved.find((x) => x.user === c.user)?.ids ?? [],
    needle = search.toLocaleLowerCase("pt-BR");
  const matched = (p: Submission) => {
    const d = p.published ?? p.draft;
    return (
      (feedKind === "Todos" ||
        (feedKind === "Reconhecimentos"
          ? p.kind === "Reconhecimento"
          : p.kind !== "Reconhecimento")) &&
      (!needle ||
        (d.title + " " + d.body).toLocaleLowerCase("pt-BR").includes(needle)) &&
      (!category || d.category === category) &&
      (!savedOnly || saved.includes(p.id))
    );
  };
  const visibleCards = (posts: Submission[], filter = true) =>
    posts
      .filter((p) => !filter || matched(p))
      .map((p) => (
        <PostCard
          key={p.id}
          post={p}
          payload={p.published!}
          s={s}
          c={c}
          open={() => setDetail(p.id)}
          act={local.act}
        />
      ));
  const eventCard = (e: Event) => {
    const date = new Date(e.date + "T12:00:00Z");
    return (
      <button
        className="culture-event"
        key={e.id}
        onClick={() => {
          setAgendaOpen(false);
          setEventId(e.id);
        }}
      >
        <div className="culture-calendar-date">
          <span>
            {date
              .toLocaleDateString("pt-BR", { month: "short" })
              .replace(".", "")}
          </span>
          <strong>{date.getDate()}</strong>
        </div>
        <div>
          <span className="culture-kicker">{e.category}</span>
          <h3>{e.title}</h3>
          <p>
            <Clock size={14} />
            {e.time}
            <MapPin size={14} />
            {e.location.startsWith("https:") ? "Encontro online" : e.location}
          </p>
          {e.demo && <small>Evento demonstrativo</small>}
        </div>
        <MediaView file={e.image} />
        <ArrowUpRight size={20} />
      </button>
    );
  };
  const toolbar = () => (
    <div className="culture-toolbar">
      <div className="culture-search">
        <Search size={16} />
        <Input
          aria-label="Buscar conteúdos"
          placeholder="Buscar histórias e conexões…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <details className="culture-filter">
        <summary>
          <Filter size={15} />
          Filtros
        </summary>
        <div>
          <Pick
            label="Conteúdo do mural"
            value={feedKind}
            onChange={setFeedKind}
            options={[
              { id: "Todos", name: "Histórias e atitudes" },
              { id: "Publicações", name: "Publicações e experiências" },
              { id: "Reconhecimentos", name: "Atitudes que Inspiram" },
            ]}
          />
          <Pick
            label="Categoria"
            value={category}
            onChange={setCategory}
            options={[
              { id: "", name: "Todas as categorias" },
              ...[...new Set(wall.map((p) => p.published!.category))].map(
                (id) => ({ id, name: id }),
              ),
            ]}
          />
          <Button
            variant="ghost"
            onClick={() => {
              setCategory("");
              setSearch("");
              setSavedOnly(false);
              setFeedKind("Todos");
            }}
          >
            Limpar filtros
          </Button>
        </div>
      </details>
      <Button
        variant={savedOnly ? "secondary" : "ghost"}
        onClick={() => setSavedOnly(!savedOnly)}
      >
        <Bookmark size={16} />
        Salvos
      </Button>
      <Button variant="outline" onClick={() => setOwn(!own)}>
        <FileText size={16} />
        {own ? "Voltar ao mural" : "Meus envios"}{" "}
        {ownRows.length > 0 && (
          <span className="culture-count">{ownRows.length}</span>
        )}
      </Button>
    </div>
  );
  function requests() {
    return (
      <section className="culture-requests">
        <div className="culture-section-head">
          <div>
            <span className="culture-kicker">SUA PARTICIPAÇÃO</span>
            <h2>Meus envios</h2>
          </div>
        </div>
        {!ownRows.length ? (
          <Empty>
            Você ainda não enviou conteúdos. Compartilhe uma experiência ou
            reconheça uma atitude.
          </Empty>
        ) : (
          ownRows.map((p) => (
            <article key={p.id}>
              <div>
                <span className="culture-kicker">{p.kind}</span>
                <h3>{p.draft.title || "Rascunho sem título"}</h3>
                <p>{p.history.at(-1)?.note}</p>
                <small>{dateLabel(p.updatedAt)}</small>
              </div>
              <Status value={p.status} />
              <div>
                <Button
                  variant="outline"
                  onClick={() => {
                    local.clear();
                    setCompose({ post: p });
                  }}
                >
                  <Pencil size={15} />
                  Editar
                </Button>
                <IconAction
                  label={`Consultar decisões de ${p.draft.title}`}
                  click={() => setHistoryId(p.id)}
                >
                  <History size={17} />
                </IconAction>
              </div>
            </article>
          ))
        )}
      </section>
    );
  }
  if (!local.ready)
    return (
      <p role="status">
        Preparando nossas histórias…
        {local.error && <span role="alert">{local.error}</span>}
      </p>
    );
  return (
    <div className="culture-hub culture-simplified">
      <header className="culture-page-header">
        <div>
          <h1 className="page-title">Cultura YouCon</h1>
          <p>Quem somos. O que vivemos. O que construímos juntos.</p>
        </div>
        {admin(c) && (
          <Button
            variant="outline"
            aria-pressed={managementOpen}
            onClick={() => {
              setManagementOpen(!managementOpen);
              local.clear();
            }}
          >
            <Settings size={16} />
            {managementOpen ? "Voltar à Cultura" : "Gerenciar Cultura"}
          </Button>
        )}
      </header>
      <nav className="culture-tabs" aria-label="Navegação da Cultura">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => switchTab(t)}
            aria-current={!managementOpen && tab === t ? "page" : undefined}
          >
            {t}
          </button>
        ))}
      </nav>
      <p className="culture-demo">
        <span />
        Demonstração local · textos, pessoas e imagens ilustrativos.{" "}
        {c.contract === "PJ" && "Participação voluntária."}
      </p>
      {local.notice && (
        <div className="culture-toast" role="status">
          <Check size={17} />
          {local.notice}
        </div>
      )}
      {local.error && !institution && !compose && !review && !mod && (
        <div role="alert" className="culture-error">
          {local.error}
        </div>
      )}
      {!managementOpen && tab === "#SomosYouCon" && (
        <>
          {!own && (
            <>
              <Intro
                banner={currentBanner}
                people={s.people.filter((p) => p.active)}
              />
              {active(s.phrases)
                .slice(0, 1)
                .map((p) => (
                  <blockquote className="culture-inspiration" key={p.id}>
                    <Quote size={18} />
                    <p>{p.title}</p>
                    <cite>{p.body}</cite>
                  </blockquote>
                ))}
            </>
          )}
          <div className="culture-home-layout culture-social-layout">
            <section className="culture-main-feed" aria-label="Mural cultural">
              <div className="culture-feed-heading">
                <div>
                  <span className="culture-kicker">CULTURA QUE SE VIVE</span>
                  <h2>
                    {feedKind === "Reconhecimentos"
                      ? (recognitionBanner?.title ?? "Atitudes que Inspiram")
                      : "Acontece na YouCon"}
                  </h2>
                </div>
                <div className="culture-feed-actions">
                  <Button
                    onClick={() => {
                      local.clear();
                      setCompose({ kind: "Publicação" });
                    }}
                  >
                    <Plus size={16} />
                    Compartilhar história
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      local.clear();
                      setCompose({ kind: "Reconhecimento" });
                    }}
                  >
                    <Heart size={16} />
                    Reconhecer profissional
                  </Button>
                </div>
              </div>
              {toolbar()}
              {own ? (
                requests()
              ) : (
                <>
                  <div className="culture-feed-count">
                    <span>
                      {wall.filter(matched).length} histórias e atitudes ·{" "}
                      {recognitions.length} reconhecimentos
                    </span>
                    {feedKind === "Reconhecimentos" &&
                      recognitionBanner?.body && (
                        <p>{recognitionBanner.body}</p>
                      )}
                  </div>
                  <div className="culture-wall">{visibleCards(wall)}</div>
                  {!wall.filter(matched).length && (
                    <Empty>
                      Nenhuma publicação nesta consulta. Compartilhe uma
                      história ou reconheça uma atitude.
                    </Empty>
                  )}
                </>
              )}
            </section>
            {!own && (
              <aside className="culture-home-aside culture-social-aside">
                <section className="culture-upcoming">
                  <header>
                    <CalendarDays size={22} />
                    <span className="culture-kicker">
                      ENCONTROS QUE CONECTAM
                    </span>
                    <h3>Vem por aí</h3>
                  </header>
                  {upcoming.slice(0, 3).map((e) => (
                    <button key={e.id} onClick={() => setEventId(e.id)}>
                      <span className="culture-upcoming-date">
                        <b>{new Date(e.date + "T12:00:00Z").getDate()}</b>
                        <small>
                          {new Date(e.date + "T12:00:00Z")
                            .toLocaleDateString("pt-BR", { month: "short" })
                            .replace(".", "")}
                        </small>
                      </span>
                      <span>
                        <strong>{e.title}</strong>
                        <small>
                          {e.time} ·{" "}
                          {e.location.startsWith("https:")
                            ? "Online"
                            : e.location}
                        </small>
                      </span>
                      <ChevronDown size={15} />
                    </button>
                  ))}
                  {!upcoming.length && <p>Nenhum próximo evento publicado.</p>}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEventView("Próximos");
                      setAgendaOpen(true);
                    }}
                  >
                    Ver agenda cultural <ArrowUpRight size={15} />
                  </Button>
                </section>
              </aside>
            )}
          </div>
        </>
      )}
      {!managementOpen && tab === "Nossa Essência" && (
        <>
          <header className="culture-page-intro">
            <span className="culture-kicker">
              {currentBanner?.kicker ?? "NOSSA ESSÊNCIA"}
            </span>
            <h2>{currentBanner?.title ?? "O que nos conecta"}</h2>
            <p>{currentBanner?.body}</p>
          </header>
          <div className="culture-essence-grid culture-essence-editorial">
            {active(s.identity).map((m, i) => (
              <Editorial
                key={m.id}
                m={
                  i === 0 ? { ...m, image: m.image ?? currentBanner?.image } : m
                }
                index={i}
              />
            ))}
          </div>
          <section className="culture-values-stories">
            <header className="culture-section-head">
              <div>
                <span className="culture-kicker">VALORES QUE GANHAM VIDA</span>
                <h2>{practiceBanner?.title ?? "Nosso jeito de construir"}</h2>
                <p>{practiceBanner?.body}</p>
              </div>
            </header>
            {values.map((v, i) => (
              <details key={v.id} className="culture-value-story">
                <summary>
                  <span className="culture-value-emblem">
                    <Symbol name={v.symbol} size={26} />
                  </span>
                  <div>
                    <span className="culture-kicker">
                      {String(i + 1).padStart(2, "0")} /{" "}
                      {v.demo ? "VALOR DEMONSTRATIVO" : "NOSSO VALOR"}
                    </span>
                    <h3>{v.title}</h3>
                    <p>{v.body}</p>
                  </div>
                  <ChevronDown size={21} />
                </summary>
                <div className="culture-value-content">
                  {v.image && <MediaView file={v.image} />}
                  <div className="culture-behaviors">
                    <article>
                      <Check size={20} />
                      <h3>Comportamentos esperados</h3>
                      <ul>
                        {v.positive.map((t, n) => (
                          <li key={n}>{t}</li>
                        ))}
                      </ul>
                    </article>
                    <article>
                      <CompassIcon />
                      <h3>Comportamentos incompatíveis</h3>
                      <ul>
                        {v.incompatible.map((t, n) => (
                          <li key={n}>{t}</li>
                        ))}
                      </ul>
                    </article>
                  </div>
                  <section className="culture-value-examples">
                    <span className="culture-kicker">NO DIA A DIA</span>
                    <h3>Exemplos que aproximam</h3>
                    {v.examples.map((t, n) => (
                      <p key={n}>{t}</p>
                    ))}
                    {v.video && <MediaView file={v.video} />}
                    <Button
                      variant="outline"
                      onClick={() => {
                        local.clear();
                        setCompose({ kind: "Experiência", value: v.id });
                      }}
                    >
                      <Plus size={16} />
                      Compartilhar minha experiência
                    </Button>
                  </section>
                  <div className="culture-wall">
                    {visibleCards(
                      publicRows.filter(
                        (p) =>
                          p.kind === "Experiência" &&
                          p.published?.value === v.id,
                      ),
                      false,
                    )}
                  </div>
                </div>
              </details>
            ))}
            {!values.length && (
              <Empty>
                Os valores culturais serão disponibilizados após o cadastro
                institucional.
              </Empty>
            )}
          </section>
        </>
      )}
      {!managementOpen && tab === "Nossa Jornada" && (
        <>
          <section className="culture-journey-cover">
            <MediaView
              file={
                currentBanner?.image ?? albums[0]?.image ?? milestones[0]?.image
              }
            />
            <div>
              <span className="culture-kicker">
                {currentBanner?.kicker ?? "NOSSA JORNADA"}
              </span>
              <h2>
                {currentBanner?.title ?? "Uma história feita de pessoas."}
              </h2>
              <p>{currentBanner?.body}</p>
            </div>
          </section>
          <div className="culture-journey-layout culture-memories-layout">
            <section className="culture-timeline">
              <div className="culture-section-head">
                <div>
                  <span className="culture-kicker">HISTÓRIA EM MOVIMENTO</span>
                  <h2>Cada capítulo importa.</h2>
                </div>
              </div>
              {milestones.map((m, i) => (
                <article key={m.id}>
                  <span className="culture-timeline-dot" />
                  <span className="culture-kicker">
                    {m.date.length === 4 ? m.date : dateLabel(m.date)} ·{" "}
                    {m.category}
                  </span>
                  <details>
                    <summary>
                      <h3>{m.title}</h3>
                      <ChevronDown size={18} />
                    </summary>
                    <p>{m.body}</p>
                    {m.image && <MediaView file={m.image} />}{" "}
                    {m.video && (
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setLightbox({ files: [m.video!], index: 0 })
                        }
                      >
                        <Play size={16} />
                        Assistir registro
                      </Button>
                    )}
                    <div className="culture-timeline-photos">
                      {m.photos.map((f, n) => (
                        <button
                          key={f.id}
                          onClick={() =>
                            setLightbox({ files: m.photos, index: n })
                          }
                          aria-label={`Ampliar fotografia ${n + 1} de ${m.title}`}
                        >
                          <MediaView file={f} />
                        </button>
                      ))}
                    </div>
                    {m.demo && (
                      <small>
                        Marco ilustrativo · não representa a história oficial
                      </small>
                    )}
                  </details>
                  <span className="culture-timeline-index">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </article>
              ))}
              {!milestones.length && (
                <Empty>
                  Nossa história está pronta para receber novos registros.
                </Empty>
              )}
            </section>
            <section className="culture-albums">
              <div className="culture-section-head">
                <div>
                  <span className="culture-kicker">FOTOGRAFIAS E MEMÓRIAS</span>
                  <h2>Momentos que ficam</h2>
                </div>
                <ImageIcon size={23} />
              </div>
              <div className="culture-album-grid">
                {albums.map((a) => (
                  <button
                    className="culture-album"
                    key={a.id}
                    onClick={() => {
                      if (a.photos.length)
                        setLightbox({ files: a.photos, index: 0 });
                    }}
                    disabled={!a.photos.length}
                  >
                    <MediaView file={a.image ?? a.photos[0]} />
                    <div>
                      <span>
                        {dateLabel(a.date)} · {a.photos.length} imagens
                      </span>
                      <h3>{a.title}</h3>
                      <p>{a.body}</p>
                      {a.event && (
                        <small>
                          {events.find((e) => e.id === a.event)?.title ??
                            "Evento relacionado"}
                        </small>
                      )}
                      <ArrowUpRight size={21} />
                    </div>
                  </button>
                ))}
              </div>
              {!albums.length && (
                <Empty>As memórias publicadas aparecerão aqui.</Empty>
              )}
              {!!memoriesVideo.length && (
                <section className="culture-video-memories">
                  <h3>Nossa história em vídeo</h3>
                  <div>
                    {memoriesVideo.map((m) => (
                      <button
                        key={m.id}
                        onClick={() =>
                          setLightbox({ files: [m.video!], index: 0 })
                        }
                      >
                        <span>
                          <Play size={22} />
                        </span>
                        <strong>{m.title}</strong>
                        <small>{dateLabel(m.date)}</small>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </section>
          </div>
          {!!events.filter((e) => e.date < today).length && (
            <section className="culture-event-memories">
              <div className="culture-section-head">
                <div>
                  <span className="culture-kicker">
                    ENCONTROS DA NOSSA HISTÓRIA
                  </span>
                  <h2>Eventos e confraternizações</h2>
                </div>
              </div>
              <div>
                {[...events]
                  .reverse()
                  .filter((e) => e.date < today)
                  .map(eventCard)}
              </div>
            </section>
          )}
        </>
      )}
      {managementOpen && admin(c) && (
        <section className="culture-management">
          <header className="culture-management-header">
            <div>
              <Shield size={24} />
              <div>
                <h2>Uma cultura viva, cuidada por você.</h2>
                <p>Conteúdos, participações e memórias em um só lugar.</p>
              </div>
            </div>
            <span>
              {
                s.posts.filter((p) => p.status === "Aguardando aprovação")
                  .length
              }{" "}
              envios aguardando análise
            </span>
          </header>
          <nav
            className="culture-management-nav"
            aria-label="Gestão de Cultura"
          >
            {["Conteúdos", "Publicações", "Aprovações", "Moderação"].map(
              (t) => (
                <button
                  aria-current={manage === t ? "page" : undefined}
                  key={t}
                  onClick={() => {
                    setManage(t);
                    setSearch("");
                  }}
                >
                  {t}
                  {t === "Aprovações" && (
                    <b>
                      {
                        s.posts.filter(
                          (p) => p.status === "Aguardando aprovação",
                        ).length
                      }
                    </b>
                  )}
                </button>
              ),
            )}
          </nav>
          {manage === "Conteúdos" && (
            <>
              <div className="culture-toolbar">
                <Pick
                  label="Gerenciar"
                  value={collection}
                  onChange={(x) => setCollection(x as Collection)}
                  options={Object.entries(collections).map(([id, name]) => ({
                    id,
                    name,
                  }))}
                />
                {collection !== "banners" && (
                  <Button onClick={() => openInstitution(collection)}>
                    <Plus size={16} />
                    Adicionar{" "}
                    {collection === "values"
                      ? "valor"
                      : collection === "events"
                        ? "evento"
                        : collection === "albums"
                          ? "álbum"
                          : "conteúdo"}
                  </Button>
                )}
              </div>
              <div className="culture-management-list">
                {s[collection].map((x, i) => (
                  <article key={x.id}>
                    <span className="culture-item-no">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3>{x.title}</h3>
                      <p>
                        {x.archived
                          ? "Arquivado"
                          : x.demo
                            ? "Conteúdo demonstrativo"
                            : "Conteúdo institucional"}{" "}
                        · {x.audience.contracts.join(", ")}
                        {x.audience.sectors.length
                          ? ` · ${x.audience.sectors.join(", ")}`
                          : ""}
                      </p>
                    </div>
                    <div className="culture-row-actions">
                      <IconAction
                        label={`Editar ${x.title}`}
                        click={() => openInstitution(collection, x)}
                      >
                        <Pencil size={16} />
                      </IconAction>
                      {collection !== "banners" && (
                        <>
                          <IconAction
                            disabled={!i}
                            label={`Mover ${x.title} para cima`}
                            click={() =>
                              void local.act((v) =>
                                moveInstitution(v, c, collection, x.id, -1),
                              )
                            }
                          >
                            <ArrowUp size={15} />
                          </IconAction>
                          <IconAction
                            disabled={i === s[collection].length - 1}
                            label={`Mover ${x.title} para baixo`}
                            click={() =>
                              void local.act((v) =>
                                moveInstitution(v, c, collection, x.id, 1),
                              )
                            }
                          >
                            <ArrowDown size={15} />
                          </IconAction>
                          <IconAction
                            label={`${x.archived ? "Restaurar" : "Arquivar"} ${x.title}`}
                            click={() =>
                              setConfirm({
                                title: x.archived
                                  ? "Restaurar conteúdo"
                                  : "Arquivar conteúdo",
                                text: `${x.title}. ${x.archived ? "O conteúdo voltará a ser exibido ao público elegível." : "O conteúdo ficará oculto, preservando seus registros."}`,
                                apply: () =>
                                  local.act((v) =>
                                    saveInstitution(v, c, collection, {
                                      ...x,
                                      archived: !x.archived,
                                    }),
                                  ),
                              })
                            }
                          >
                            <Archive size={16} />
                          </IconAction>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              {!s[collection].length && (
                <Empty>Nenhum conteúdo cadastrado nesta seção.</Empty>
              )}
              <details className="culture-records">
                <summary>
                  <History size={16} />
                  Versões e registros anteriores <ChevronDown size={16} />
                </summary>
                <p>
                  {s.institutionHistory.length} alterações institucionais
                  preservadas.
                </p>
                {[...s.institutionHistory]
                  .reverse()
                  .slice(0, 30)
                  .map((h, i) => (
                    <details key={i}>
                      <summary>
                        {dateLabel(h.at)} ·{" "}
                        {collections[h.collection as Collection] ??
                          h.collection}
                      </summary>
                      <div className="culture-history-snapshot">
                        <h4>{(h.item as Media).title}</h4>
                        <p>{(h.item as Media).body}</p>
                        <p>
                          Público:{" "}
                          {(h.item as Media).audience?.contracts.join(", ")}
                        </p>
                        {(h.item as Media).image && (
                          <MediaView file={(h.item as Media).image} />
                        )}
                      </div>
                    </details>
                  ))}
                {s.legacy?.versions.map((v) => (
                  <details key={v.id}>
                    <summary>
                      Conteúdo anterior · versão {v.number} · {dateLabel(v.at)}
                    </summary>
                    <p>{v.note}</p>
                    <h4>{v.content.hero.title}</h4>
                    {v.content.sections.map((se) => (
                      <div key={se.id}>
                        <strong>{se.title}</strong>
                        <p>{se.summary}</p>
                        {se.items.map((i) => (
                          <p key={i.id}>
                            {i.title} · {i.subtitle}
                          </p>
                        ))}
                      </div>
                    ))}
                    {v.content.manual.pdf && (
                      <a
                        href={v.content.manual.pdf.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Consultar manual anterior
                      </a>
                    )}
                  </details>
                ))}
              </details>
            </>
          )}
          {(manage === "Publicações" || manage === "Aprovações") && (
            <>
              <div className="culture-toolbar">
                <div className="culture-search">
                  <Search size={16} />
                  <Input
                    aria-label="Buscar envios"
                    value={search}
                    placeholder="Buscar título ou profissional…"
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Button
                  onClick={() => {
                    local.clear();
                    setCompose({ kind: "Publicação" });
                  }}
                >
                  <Plus size={16} />
                  Nova publicação
                </Button>
              </div>
              <div className="culture-management-list">
                {s.posts
                  .filter(
                    (p) =>
                      (manage !== "Aprovações" ||
                        p.status === "Aguardando aprovação") &&
                      (!needle ||
                        (
                          p.draft.title +
                          " " +
                          s.people.find((x) => x.user === p.author)?.name
                        )
                          .toLocaleLowerCase("pt-BR")
                          .includes(needle)),
                  )
                  .map((p) => (
                    <article key={p.id}>
                      <Photo p={s.people.find((x) => x.user === p.author)} />
                      <div>
                        <span className="culture-kicker">{p.kind}</span>
                        <h3>{p.draft.title || "Rascunho"}</h3>
                        <p>
                          {s.people.find((x) => x.user === p.author)?.name ??
                            "Profissional"}
                        </p>
                      </div>
                      <Status value={p.status} />
                      <div className="culture-row-actions">
                        {p.status === "Aguardando aprovação" && (
                          <Button
                            variant="outline"
                            onClick={() => {
                              local.clear();
                              setReview(p.id);
                            }}
                          >
                            Analisar
                          </Button>
                        )}
                        <Menu label={`Ações de ${p.draft.title}`}>
                          <button
                            onClick={() => {
                              local.clear();
                              setCompose({ post: p });
                            }}
                          >
                            <Pencil size={15} />
                            Editar
                          </button>
                          <button onClick={() => setHistoryId(p.id)}>
                            <History size={15} />
                            Decisões
                          </button>
                          {p.status !== "Arquivado" && (
                            <button
                              onClick={() =>
                                setConfirm({
                                  title: "Arquivar envio",
                                  text: `${p.draft.title}. O conteúdo ficará oculto e seu histórico será preservado.`,
                                  apply: () =>
                                    local.act((v) =>
                                      decide(
                                        v,
                                        c,
                                        p.id,
                                        "Arquivado",
                                        "Arquivado pela gestão",
                                      ),
                                    ),
                                })
                              }
                            >
                              <Archive size={15} />
                              Arquivar
                            </button>
                          )}
                        </Menu>
                      </div>
                    </article>
                  ))}
              </div>
              {manage === "Aprovações" &&
                !s.posts.some((p) => p.status === "Aguardando aprovação") && (
                  <Empty>
                    Os envios estão em dia. Nenhuma análise pendente.
                  </Empty>
                )}
            </>
          )}
          {manage === "Moderação" && (
            <div className="culture-management-list">
              {s.comments.map((x) => (
                <article key={x.id}>
                  <Photo p={s.people.find((p) => p.user === x.author)} />
                  <div>
                    <h3>
                      {s.people.find((p) => p.user === x.author)?.name ??
                        "Profissional"}
                    </h3>
                    <p>{x.text}</p>
                    <small>
                      {s.posts.find((p) => p.id === x.target)?.published
                        ?.title ?? "Publicação"}{" "}
                      · {x.hidden ? "Oculto" : "Visível"}
                    </small>
                    {x.history.length > 0 && (
                      <details>
                        <summary>Histórico de moderação</summary>
                        {x.history.map((h, i) => (
                          <p key={i}>
                            {dateLabel(h.at)} · {h.reason}
                          </p>
                        ))}
                      </details>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      local.clear();
                      setReason("");
                      setMod({ id: x.id, hidden: !x.hidden });
                    }}
                  >
                    {x.hidden ? "Restaurar" : "Ocultar"}
                  </Button>
                </article>
              ))}
              {!s.comments.length && (
                <Empty>Ainda não há comentários para moderar.</Empty>
              )}
            </div>
          )}
        </section>
      )}
      {institution && (
        <InstitutionForm
          collection={institution.key}
          initial={institution.item}
          s={s}
          c={c}
          act={local.act}
          error={local.error}
          close={() => setInstitution(null)}
        />
      )}
      {compose && (
        <SubmissionForm
          initial={compose.post}
          kind={compose.kind}
          valueId={compose.value}
          s={s}
          c={c}
          act={local.act}
          error={local.error}
          close={() => setCompose(null)}
        />
      )}
      {review && s.posts.find((p) => p.id === review) && (
        <DecisionForm
          p={s.posts.find((p) => p.id === review)!}
          c={c}
          act={local.act}
          error={local.error}
          close={() => setReview(null)}
        />
      )}
      {detail && (
        <PostDetail
          id={detail}
          s={s}
          c={c}
          act={local.act}
          error={local.error}
          close={() => setDetail(null)}
        />
      )}
      {agendaOpen && (
        <Modal
          title="Agenda cultural"
          close={() => setAgendaOpen(false)}
          compact
        >
          <div className="culture-agenda-panel">
            <header>
              <h3>{agendaBanner?.title ?? "Momentos que aproximam"}</h3>
              <p>{agendaBanner?.body}</p>
            </header>
            <div className="culture-toolbar">
              <div className="culture-segment">
                {["Próximos", "Anteriores"].map((t) => (
                  <button
                    key={t}
                    aria-pressed={eventView === t}
                    onClick={() => setEventView(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <details className="culture-filter">
                <summary>
                  <Filter size={15} />
                  Filtros
                </summary>
                <div>
                  <Field
                    label="Buscar evento"
                    value={eventSearch}
                    onChange={setEventSearch}
                  />
                  <Pick
                    label="Categoria do evento"
                    value={eventCategory}
                    onChange={setEventCategory}
                    options={[
                      { id: "", name: "Todas as categorias" },
                      ...[...new Set(events.map((e) => e.category))].map(
                        (id) => ({ id, name: id }),
                      ),
                    ]}
                  />
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEventSearch("");
                      setEventCategory("");
                    }}
                  >
                    Limpar filtros
                  </Button>
                </div>
              </details>
            </div>
            <div className="culture-event-list">
              {filteredEvents.map(eventCard)}
            </div>
            {!filteredEvents.length && (
              <Empty>Nenhum evento publicado nesta consulta.</Empty>
            )}
          </div>
        </Modal>
      )}
      {eventId &&
        (() => {
          const e = events.find((e) => e.id === eventId);
          return e ? (
            <Modal title={e.title} close={() => setEventId(null)} compact>
              <div className="culture-detail">
                {e.image && <MediaView file={e.image} />}
                <span className="culture-kicker">{e.category}</span>
                <h3>
                  {dateLabel(e.date)} · {e.time}
                </h3>
                <p>{e.body}</p>
                {e.location.startsWith("https://") ? (
                  <a
                    className="culture-text-action"
                    href={e.location}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Acessar local do encontro <ArrowUpRight size={16} />
                  </a>
                ) : (
                  <p>
                    <MapPin size={16} />
                    {e.location}
                  </p>
                )}
                {e.extra && <p>{e.extra}</p>}
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEventId(null);
                    setAgendaOpen(true);
                  }}
                >
                  <CalendarDays size={16} />
                  Ver agenda cultural
                </Button>
                {e.video && <MediaView file={e.video} />}{" "}
                {active(s.albums)
                  .filter((a) => a.event === e.id && a.photos.length)
                  .map((a) => (
                    <Button
                      key={a.id}
                      variant="outline"
                      onClick={() => {
                        setEventId(null);
                        setLightbox({ files: a.photos, index: 0 });
                      }}
                    >
                      <ImageIcon size={16} />
                      Ver álbum: {a.title}
                    </Button>
                  ))}
              </div>
            </Modal>
          ) : null;
        })()}
      {lightbox && (
        <Lightbox
          files={lightbox.files}
          index={lightbox.index}
          setIndex={(index) => setLightbox({ ...lightbox, index })}
          close={() => setLightbox(null)}
        />
      )}
      {historyId &&
        (() => {
          const p = s.posts.find((x) => x.id === historyId);
          return p ? (
            <Modal
              title="Histórico do envio"
              close={() => setHistoryId(null)}
              compact
            >
              <div className="culture-decision-history">
                <h3>{p.draft.title}</h3>
                <Status value={p.status} />
                {[...p.history].reverse().map((h) => (
                  <details key={h.id}>
                    <summary>
                      <Status value={h.status} />
                      <span>
                        {dateLabel(h.at)} · {h.name}
                      </span>
                      <ChevronDown size={16} />
                    </summary>
                    <p>{h.note}</p>
                    <h4>{h.snapshot.title}</h4>
                    <p>{h.snapshot.body}</p>
                    {h.snapshot.files.map((f) => (
                      <MediaView key={f.id} file={f} />
                    ))}
                  </details>
                ))}
              </div>
            </Modal>
          ) : null;
        })()}
      {confirm && (
        <Modal title={confirm.title} close={() => setConfirm(null)} compact>
          <p className="culture-prose">{confirm.text}</p>
          <div className="culture-dialog-actions">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirm(null)}
            >
              Cancelar
            </Button>
            <Button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (await confirm.apply()) setConfirm(null);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Confirmar
            </Button>
          </div>
        </Modal>
      )}
      {mod && (
        <Modal
          title={mod.hidden ? "Ocultar comentário" : "Restaurar comentário"}
          close={() => setMod(null)}
          compact
        >
          <form
            className="culture-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await local.act(
                  (v) => moderate(v, c, mod.id, mod.hidden, reason),
                  "Moderação registrada.",
                )
              )
                setMod(null);
            }}
          >
            <Area
              label="Motivo da moderação"
              value={reason}
              onChange={setReason}
            />
            {local.error && (
              <p className="culture-error" role="alert">
                {local.error}
              </p>
            )}
            <Button type="submit">Confirmar moderação</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
function CompassIcon() {
  return <Sparkles size={22} />;
}
