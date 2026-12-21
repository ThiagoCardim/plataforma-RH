"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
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
    setOwn(false);
    setSearch("");
    setCategory("");
    setSavedOnly(false);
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
    (p) => p.kind === "Publicação" || p.published?.onWall,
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
      (b) => b.id === `banner-${tabs.indexOf(tab)}`,
    ),
    ownRows = s.posts
      .filter((p) => p.author === c.user)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const saved = s.saved.find((x) => x.user === c.user)?.ids ?? [],
    needle = search.toLocaleLowerCase("pt-BR");
  const matched = (p: Submission) => {
    const d = p.published ?? p.draft;
    return (
      (!needle ||
        (d.title + " " + d.body).toLocaleLowerCase("pt-BR").includes(needle)) &&
      (!category || d.category === category) &&
      (!savedOnly || saved.includes(p.id))
    );
  };
  const visibleCards = (posts: Submission[]) =>
    posts
      .filter(matched)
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
        onClick={() => setEventId(e.id)}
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
  const toolbar = (recognition = false) => (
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
            label="Categoria"
            value={category}
            onChange={setCategory}
            options={[
              { id: "", name: "Todas as categorias" },
              ...[
                ...new Set(
                  (recognition ? recognitions : wall).map(
                    (p) => p.published!.category,
                  ),
                ),
              ].map((id) => ({ id, name: id })),
            ]}
          />
          <Button
            variant="ghost"
            onClick={() => {
              setCategory("");
              setSearch("");
              setSavedOnly(false);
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
    <div className="culture-hub">
      <header className="culture-page-header">
        <div>
          <h1 className="page-title">Cultura YouCon</h1>
          <p>Quem somos. O que vivemos. O que construímos juntos.</p>
        </div>
        {tab !== "Gestão de Cultura" && (
          <Button
            onClick={() => {
              local.clear();
              setCompose({
                kind:
                  tab === "Atitudes que Inspiram"
                    ? "Reconhecimento"
                    : "Publicação",
              });
            }}
          >
            <Plus size={17} />
            {tab === "Atitudes que Inspiram"
              ? "Reconhecer uma atitude"
              : "Compartilhar história"}
          </Button>
        )}
      </header>
      <nav className="culture-tabs" aria-label="Navegação da Cultura">
        {tabs
          .filter((t) => t !== "Gestão de Cultura" || admin(c))
          .map((t) => (
            <button
              key={t}
              onClick={() => switchTab(t)}
              aria-current={tab === t ? "page" : undefined}
            >
              {t === "Gestão de Cultura" && <Settings size={14} />} {t}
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
      {tab === "#SomosYouCon" && (
        <>
          <Intro
            banner={currentBanner}
            people={s.people.filter((p) => p.active)}
          />
          <div className="culture-editorial-nav">
            {(
              ["Nossa Essência", "Cultura na Prática", "Nossa Jornada"] as Tab[]
            ).map((t, i) => (
              <button key={t} onClick={() => switchTab(t)}>
                <span>0{i + 1}</span>
                <strong>{t}</strong>
                <ArrowUpRight size={19} />
              </button>
            ))}
          </div>
          {toolbar()}
          {own ? (
            requests()
          ) : (
            <div className="culture-home-layout">
              <section>
                <div className="culture-section-head">
                  <div>
                    <span className="culture-kicker">CULTURA QUE SE VIVE</span>
                    <h2>Acontece na YouCon</h2>
                  </div>
                  <span>{wall.filter(matched).length} histórias</span>
                </div>
                <div className="culture-wall">{visibleCards(wall)}</div>
                {!wall.filter(matched).length && (
                  <Empty>Nenhuma história publicada para esta consulta.</Empty>
                )}
              </section>
              <aside className="culture-home-aside">
                <section className="culture-aside-recognition">
                  <Heart size={26} />
                  <span className="culture-kicker">ATITUDES QUE INSPIRAM</span>
                  <h3>Reconhecer também é conectar.</h3>
                  {recognitions.slice(0, 2).map((p) => (
                    <button key={p.id} onClick={() => setDetail(p.id)}>
                      <Photo
                        p={s.people.find(
                          (x) => x.id === p.published?.recipient,
                        )}
                      />
                      <div>
                        <strong>
                          {
                            s.people.find(
                              (x) => x.id === p.published?.recipient,
                            )?.name
                          }
                        </strong>
                        <span>{p.published?.category}</span>
                      </div>
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                  <Button
                    variant="outline"
                    onClick={() => switchTab("Atitudes que Inspiram")}
                  >
                    Conhecer atitudes <ArrowRight size={16} />
                  </Button>
                </section>
                <section className="culture-aside-agenda">
                  <div className="culture-section-head">
                    <h3>Vem por aí</h3>
                    <CalendarDays size={19} />
                  </div>
                  {upcoming.slice(0, 2).map((e) => (
                    <button key={e.id} onClick={() => setEventId(e.id)}>
                      <b>{new Date(e.date + "T12:00:00Z").getDate()}</b>
                      <div>
                        <strong>{e.title}</strong>
                        <span>
                          {dateLabel(e.date)} · {e.time}
                        </span>
                      </div>
                    </button>
                  ))}
                  {!upcoming.length && <p>Nenhum evento próximo publicado.</p>}
                  <button
                    className="culture-text-action"
                    onClick={() => switchTab("Rituais e Eventos")}
                  >
                    Explorar agenda <ArrowRight size={16} />
                  </button>
                </section>
                {active(s.phrases)
                  .slice(0, 1)
                  .map((p) => (
                    <blockquote className="culture-quote" key={p.id}>
                      <Quote size={25} />
                      <p>{p.title}</p>
                      <cite>{p.body}</cite>
                    </blockquote>
                  ))}
                <section className="culture-memory-peek">
                  <MediaView file={active(s.albums)[0]?.image} />
                  <button onClick={() => switchTab("Nossa Jornada")}>
                    Memórias que ficam <ArrowUpRight size={18} />
                  </button>
                </section>
              </aside>
            </div>
          )}
        </>
      )}
      {tab === "Nossa Essência" && (
        <>
          <Intro banner={currentBanner} small />
          <div className="culture-essence-grid">
            {active(s.identity).map((m, i) => (
              <Editorial key={m.id} m={m} index={i} />
            ))}
          </div>
          <section>
            <div className="culture-section-head">
              <div>
                <span className="culture-kicker">NOSSO JEITO DE CONSTRUIR</span>
                <h2>Valores que nos conectam</h2>
              </div>
            </div>
            <div className="culture-values-grid">
              {values.map((v, i) => (
                <button
                  className="culture-value-tile"
                  key={v.id}
                  onClick={() => {
                    switchTab("Cultura na Prática");
                    setCategory(v.id);
                  }}
                >
                  <span className="culture-value-no">0{i + 1}</span>
                  <Symbol name={v.symbol} size={36} />
                  <h3>{v.title}</h3>
                  <p>{v.body}</p>
                  <span>
                    Conhecer na prática <ArrowUpRight size={16} />
                  </span>
                  {v.demo && <small>Valor demonstrativo</small>}
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      {tab === "Cultura na Prática" && (
        <>
          <Intro banner={currentBanner} small />
          <div
            className="culture-value-tabs"
            aria-label="Selecionar valor cultural"
          >
            {values.map((v) => (
              <button
                aria-pressed={(category || values[0]?.id) === v.id}
                key={v.id}
                onClick={() => setCategory(v.id)}
              >
                <Symbol name={v.symbol} size={18} />
                {v.title}
              </button>
            ))}
          </div>
          {values
            .filter((v) => v.id === (category || values[0]?.id))
            .map((v) => (
              <section key={v.id} className="culture-practice">
                <header>
                  <span className="culture-value-emblem">
                    <Symbol name={v.symbol} size={45} />
                  </span>
                  <div>
                    <span className="culture-kicker">
                      DO PROPÓSITO À PRÁTICA
                    </span>
                    <h2>{v.title}</h2>
                    <p>{v.body}</p>
                    {v.demo && (
                      <small>
                        Conteúdo demonstrativo · valor oficial pendente de
                        cadastro
                      </small>
                    )}
                  </div>
                </header>
                {v.image && <MediaView file={v.image} />}
                <div className="culture-behaviors">
                  <article>
                    <Check size={22} />
                    <h3>Vivemos esse valor quando…</h3>
                    <ul>
                      {v.positive.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </article>
                  <article>
                    <CompassIcon />
                    <h3>O que precisamos transformar</h3>
                    <ul>
                      {v.incompatible.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </article>
                </div>
                <section className="culture-real-examples">
                  <span className="culture-kicker">
                    GANHA VIDA NO DIA A DIA
                  </span>
                  <h3>Exemplos que aproximam</h3>
                  {v.examples.map((text, i) => (
                    <p key={i}>{text}</p>
                  ))}
                  {v.video && <MediaView file={v.video} />}
                  <Button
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
                        p.kind === "Experiência" && p.published?.value === v.id,
                    ),
                  )}
                </div>
              </section>
            ))}
          {!values.length && (
            <Empty>
              Os valores culturais serão disponibilizados após o cadastro
              institucional.
            </Empty>
          )}
        </>
      )}
      {tab === "Atitudes que Inspiram" && (
        <>
          <Intro banner={currentBanner} small />
          {toolbar(true)}
          {own ? (
            requests()
          ) : (
            <>
              <div className="culture-section-head">
                <h2>O reconhecimento começa com um olhar.</h2>
                <Button
                  variant="outline"
                  onClick={() => {
                    local.clear();
                    setCompose({ kind: "Reconhecimento" });
                  }}
                >
                  <Plus size={16} />
                  Reconhecer
                </Button>
              </div>
              <div className="culture-recognition-grid">
                {visibleCards(recognitions)}
              </div>
              {!recognitions.filter(matched).length && (
                <Empty>
                  A próxima atitude que inspira pode ser reconhecida por você.
                </Empty>
              )}
            </>
          )}
        </>
      )}
      {tab === "Nossa Jornada" && (
        <>
          <Intro banner={currentBanner} small />
          <div className="culture-journey-layout">
            <section className="culture-timeline">
              <div className="culture-section-head">
                <div>
                  <span className="culture-kicker">
                    NOSSA HISTÓRIA, NOSSAS PESSOAS
                  </span>
                  <h2>Cada capítulo importa.</h2>
                </div>
              </div>
              {active(s.milestones).map((m, i) => (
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
                    {m.video && <MediaView file={m.video} />}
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
              {!active(s.milestones).length && (
                <Empty>
                  Nossa história está pronta para receber novos registros.
                </Empty>
              )}
            </section>
            <section className="culture-albums">
              <div className="culture-section-head">
                <div>
                  <span className="culture-kicker">
                    MEMÓRIAS COMPARTILHADAS
                  </span>
                  <h2>Momentos que ficam</h2>
                </div>
                <ImageIcon size={24} />
              </div>
              <div>
                {active(s.albums).map((a) => (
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
              {!active(s.albums).length && (
                <Empty>As memórias publicadas aparecerão aqui.</Empty>
              )}
            </section>
          </div>
        </>
      )}
      {tab === "Rituais e Eventos" && (
        <>
          <Intro banner={currentBanner} small />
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
                  value={search}
                  onChange={setSearch}
                />
                <Pick
                  label="Categoria do evento"
                  value={category}
                  onChange={setCategory}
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
                    setSearch("");
                    setCategory("");
                  }}
                >
                  Limpar filtros
                </Button>
              </div>
            </details>
          </div>
          <div className="culture-event-list">
            {events
              .filter(
                (e) =>
                  (eventView === "Próximos"
                    ? e.date >= today
                    : e.date < today) &&
                  (!category || e.category === category) &&
                  (!needle ||
                    (e.title + " " + e.body)
                      .toLocaleLowerCase("pt-BR")
                      .includes(needle)),
              )
              .map(eventCard)}
          </div>
          {!events.some(
            (e) =>
              (eventView === "Próximos" ? e.date >= today : e.date < today) &&
              (!category || e.category === category) &&
              (!needle ||
                (e.title + " " + e.body)
                  .toLocaleLowerCase("pt-BR")
                  .includes(needle)),
          ) && <Empty>Nenhum evento publicado nesta consulta.</Empty>}
        </>
      )}
      {tab === "Gestão de Cultura" && admin(c) && (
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
