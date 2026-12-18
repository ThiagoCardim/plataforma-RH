"use client";
import { useState, type ReactNode } from "react";
import {
  Plus,
  Search,
  BookOpen,
  Clock,
  GraduationCap,
  Layers,
  Medal,
  Trophy,
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Lock,
  ChevronDown,
  Pencil,
  Copy,
  Send,
  Archive,
  Settings,
  Trash2,
  Eye,
  Link2,
  Target,
  Star,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PeriodSelect, periodLabel } from "@/components/ui/period-select";
import { admin, uid, dateNow, assert, type Scope } from "../career/model";
import type { DocumentsContext } from "../people/document-scope";
import { useLocalDemo } from "../local-demo/use-local-demo";
import { Portrait } from "../performance/ceremony";
import { FileControls } from "../people/components/document-file-controls";
import * as core from "./model";
import * as domain from "./v1-model";
import { useAcademyV1 } from "./v1-store";
import { CourseEditor, newCourse } from "./editor";
import { LearningPlayer } from "./player";
import { Certificate } from "./certificate";
import {
  Cover,
  BlockView,
  hours,
  TextField as Field,
  AreaField as Area,
  Pick,
  Check,
} from "./components";
import {
  AcademyLinkEditor,
  useAcademyLinks,
  type AcademyDestination,
} from "./links";
import {
  Hero,
  Stat,
  Meter,
  State,
  Empty,
  IconButton,
  Menu,
  CourseTile,
  Rail,
  BadgeArt,
  Modal,
} from "./v1-ui";
import {
  TrackForm,
  AssignmentForm,
  ExternalForm,
  EventForm,
  BadgeForm,
  PointsForm,
} from "./v1-forms";
import "./academy.css";
const tabs = [
  "Início",
  "Catálogo",
  "Trilhas de Aprendizagem",
  "Agenda de Treinamentos",
  "Meu Aprendizado",
  "Minhas Conquistas",
  "Ranking de Aprendizagem",
  "Gestão Academy",
];
type Act = (
  fn: (s: domain.V1State) => domain.V1State,
  text?: string,
) => Promise<boolean>;
function Study({
  e,
  s,
  c,
  act,
  storageKey,
  error,
}: {
  e: core.Enrollment;
  s: domain.V1State;
  c: Scope;
  act: Act;
  storageKey: string;
  error: string;
}) {
  const blank = {
    org: c.org,
    user: c.user,
    notes: {} as Record<string, string>,
    last: {} as Record<string, string>,
  };
  const own = useLocalDemo(
    `${storageKey}:private-learning:${c.user}`,
    blank,
    (v) => (v.org === c.org && v.user === c.user ? v : blank),
  );
  if (!own.ready) return <p role="status">Abrindo seu curso…</p>;
  return (
    <>
      {error && (
        <p role="alert" className="learn-error">
          {error}
        </p>
      )}
      <LearningPlayer
        key={e.id + String(own.ready)}
        enrollment={e}
        state={s}
        scope={c}
        complete={(lesson) =>
          void act(
            (v) => domain.complete(v, c, e.id, lesson),
            "Progresso atualizado.",
          )
        }
        quiz={(lesson, answers) =>
          void act(
            (v) => domain.quiz(v, c, e.id, lesson, answers),
            "Avaliação registrada.",
          )
        }
        proof={(text, file) =>
          void act(
            (v) => core.submitProof(v, c, e.id, text, file) as domain.V1State,
            "Atividade encaminhada ao RH.",
          )
        }
        notes={own.value.notes[e.course] ?? ""}
        onNotes={(text) =>
          own.setValue((v) => ({
            ...v,
            notes: { ...v.notes, [e.course]: text.slice(0, 15000) },
          }))
        }
        lastLesson={own.value.last[e.id]}
        navigate={(id) =>
          own.setValue((v) => ({ ...v, last: { ...v.last, [e.id]: id } }))
        }
      />
      {own.error && <p className="learn-error">{own.error}</p>}
    </>
  );
}
export function AcademyWorkspace({
  initial,
  scope: c,
  targets = [],
  initialContent,
  sharedKey,
  peopleContext,
}: {
  initial: core.AcademyState;
  scope: Scope;
  targets?: AcademyDestination[];
  initialContent?: string;
  sharedKey?: string;
  peopleContext?: DocumentsContext;
}) {
  const store = useAcademyV1(initial, c, sharedKey, peopleContext),
    s = store.state,
    act = store.act,
    me = domain.ownLearner(s, c),
    manager = admin(c),
    creator = manager || c.leader,
    links = useAcademyLinks(c);
  const [tab, setTab] = useState("Início"),
    [search, setSearch] = useState(""),
    [filters, setFilters] = useState(false),
    [category, setCategory] = useState(""),
    [kind, setKind] = useState(""),
    [person, setPerson] = useState(""),
    [sector, setSector] = useState(""),
    [contract, setContract] = useState(""),
    [courseFilter, setCourseFilter] = useState(""),
    [competence, setCompetence] = useState(dateNow().slice(0, 7)),
    [detail, setDetail] = useState(initialContent),
    [editor, setEditor] = useState<{ id: string; data: core.CourseData }>(),
    [preview, setPreview] = useState<core.CourseData>(),
    [study, setStudy] = useState<{ course?: string; enrollment?: string }>(),
    [trackEdit, setTrackEdit] = useState<core.Track>(),
    [trackDetail, setTrackDetail] = useState<string>(),
    [eventEdit, setEventEdit] = useState<core.Session | null>(),
    [eventDetail, setEventDetail] = useState<string>(),
    [agendaMode, setAgendaMode] = useState("Calendário"),
    [agendaMonth, setAgendaMonth] = useState(dateNow().slice(0, 7)),
    [external, setExternal] = useState<{ initial?: domain.ExternalRequest }>(),
    [artifact, setArtifact] = useState<core.LearningArtifact>(),
    [assign, setAssign] = useState(false),
    [management, setManagement] = useState("Indicadores"),
    [review, setReview] = useState<{
      id: string;
      kind: "course" | "track" | "proof" | "external";
    }>(),
    [decision, setDecision] = useState<
      "Aprovado" | "Ajustes solicitados" | "Rejeitado"
    >("Aprovado"),
    [comment, setComment] = useState(""),
    [reviewXP, setReviewXP] = useState(50),
    [categoryEdit, setCategoryEdit] =
      useState<core.AcademyState["categories"][number]>(),
    [badge, setBadge] = useState<domain.BadgeRule>(),
    [points, setPoints] = useState(false),
    [certificateConfig, setCertificateConfig] =
      useState<core.CertificateTemplate>(),
    [historyPerson, setHistoryPerson] = useState<string>(),
    [manual, setManual] = useState(false),
    [manualPerson, setManualPerson] = useState(""),
    [manualCourse, setManualCourse] = useState(""),
    [manualDate, setManualDate] = useState(dateNow()),
    [rankingMode, setRankingMode] = useState("Mensal"),
    [rankYear, setRankYear] = useState(dateNow().slice(0, 4)),
    [link, setLink] = useState<string>(),
    [badgeDetail, setBadgeDetail] = useState<domain.BadgeRule>(),
    [confirmation, setConfirmation] = useState<{
      title: string;
      description: string;
      run: () => Promise<boolean>;
    }>();
  const openReview = (value: NonNullable<typeof review>) => {
    setComment("");
    setDecision("Aprovado");
    setReviewXP(s.points.external);
    store.clear();
    setReview(value);
  };
  const eligible = s.courses.filter((x) => domain.courseAllowed(s, c, x)),
    my = s.enrollments.filter((e) => e.person === me?.id),
    ongoing = my.filter(
      (e) =>
        !["Concluído", "Não participou"].includes(e.state) &&
        s.courses.some(
          (x) => x.id === e.course && domain.courseAllowed(s, c, x),
        ),
    ),
    history = me ? domain.learningHistory(s, me.id) : [],
    ownAwards = s.artifacts.filter((a) => a.person === me?.id),
    myTracks = s.trackJoins.filter((j) => j.person === me?.id),
    myAssignments = s.assignments.filter(
      (a) => a.active && a.people.includes(me?.id ?? ""),
    ),
    myXP = s.ledger
      .filter((x) => x.person === me?.id)
      .reduce((n, x) => n + x.points, 0),
    rank = store.rank(rankingMode === "Anual" ? rankYear : competence),
    myPosition = store
      .rank(dateNow().slice(0, 7))
      .find((p) => p.id === me?.id)?.position;
  const years = [
    ...new Set([
      dateNow().slice(0, 4),
      ...store.periods.map((x) => x.slice(0, 4)),
    ]),
  ]
    .sort()
    .reverse();
  const names = (id: string) =>
    s.directory.sectors.find((x) => x.id === id)?.name ?? id;
  const author = (x: core.Course) =>
    manager || (c.leader && x.author === c.user);
  const reset = () => {
    setSearch("");
    setCategory("");
    setKind("");
    setSector("");
    setPerson("");
    setContract("");
    setCourseFilter("");
    setFilters(false);
  };
  const navigate = (name: string) => {
    setTab(name);
    reset();
    store.clear();
  };
  const openEditor = (x?: core.Course) => {
    store.clear();
    const data = structuredClone(x?.draft ?? x?.published ?? newCourse());
    data.completion ??= {
      allLessons: true,
      assessment: false,
      practical: false,
      manual: false,
      minScore: 70,
      attempts: 3,
    };
    if (!x)
      data.certificate = structuredClone(
        s.certificateTemplate ?? core.defaultCertificate,
      );
    if (!manager) {
      data.category =
        s.categories.find((x) => x.active && x.kind === "Técnica")?.id ??
        data.category;
      data.audience.sectors = [me?.sector ?? ""];
    }
    setEditor({ id: x?.id ?? uid(), data });
  };
  const newTrack = () => {
    store.clear();
    setTrackEdit({
      id: uid(),
      author: c.user,
      name: "",
      description: "",
      sector: manager ? "" : (me?.sector ?? ""),
      role: "",
      contracts: ["CLT", "Estágio"],
      competency: "",
      objective: "",
      serviceOptional: true,
      courseIds: [],
      state: "Rascunho",
      format: "Sequencial",
      cover: { theme: "ink", icon: "compass" },
      certificate: true,
      xp: undefined,
      type: "Técnica",
    });
  };
  const ask = (
    title: string,
    description: string,
    run: () => Promise<boolean>,
  ) => setConfirmation({ title, description, run });
  async function learn(id: string, track?: string) {
    store.clear();
    if (
      await act(
        (v) => domain.startCourse(v, c, id, track),
        "Curso disponível para continuar.",
      )
    ) {
      setDetail(undefined);
      setTrackDetail(undefined);
      setStudy({ course: id });
    }
  }
  function editMenu(x: core.Course) {
    return (
      <Menu label={`Ações de ${domain.courseData(x).title}`}>
        <button onClick={() => openEditor(x)}>
          <Pencil size={14} />
          Editar conteúdo
        </button>
        <button onClick={() => setPreview(domain.courseData(x))}>
          <Eye size={14} />
          Pré-visualizar
        </button>
        <button
          onClick={() =>
            void act(
              (v) => core.duplicateCourse(v, c, x.id) as domain.V1State,
              "Cópia independente criada em rascunho.",
            )
          }
        >
          <Copy size={14} />
          Duplicar
        </button>
        {x.draft &&
          ["Rascunho", "Ajustes solicitados", "Rejeitado"].includes(
            x.state,
          ) && (
            <button
              onClick={() =>
                void act(
                  (v) => core.submitCourse(v, c, x.id) as domain.V1State,
                  "Conteúdo enviado para aprovação.",
                )
              }
            >
              <Send size={14} />
              Enviar para aprovação
            </button>
          )}
        {manager && x.draft && x.state !== "Aprovado" && (
          <button
            onClick={() => {
              openReview({ kind: "course", id: x.id });
            }}
          >
            <FileCheck size={14} />
            Analisar conteúdo
          </button>
        )}
        {manager && x.state === "Aprovado" && (
          <button
            onClick={() =>
              ask(
                "Publicar curso",
                "Disponibilizar esta versão para o público elegível? As inscrições anteriores manterão sua versão.",
                () =>
                  act(
                    (v) => domain.publish(v, c, x.id, "course"),
                    "Curso publicado.",
                  ),
              )
            }
          >
            <Send size={14} />
            Publicar
          </button>
        )}
        {manager && x.published && (
          <button onClick={() => setLink(x.id)}>
            <Link2 size={14} />
            Vincular recurso
          </button>
        )}
        {x.state !== "Arquivado" && (
          <button
            onClick={() =>
              ask(
                "Arquivar conteúdo",
                "Preservar o histórico e retirar o conteúdo do catálogo?",
                () =>
                  act(
                    (v) => core.archiveCourse(v, c, x.id) as domain.V1State,
                    "Conteúdo arquivado.",
                  ),
              )
            }
          >
            <Archive size={14} />
            Arquivar
          </button>
        )}
      </Menu>
    );
  }
  function tile(x: core.Course) {
    const e = me ? domain.enrollmentFor(s, me.id, x.id) : undefined;
    return (
      <CourseTile
        key={x.id}
        course={x}
        percent={e ? core.progress(e) : undefined}
        click={() => setDetail(x.id)}
      />
    );
  }
  function toolbar(extra?: ReactNode) {
    return (
      <>
        <div className="learn-toolbar">
          <label className="learn-search">
            <Search size={16} />
            <Input
              aria-label="Buscar na Academy"
              placeholder="O que você quer aprender?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {extra}
          <Button
            variant="outline"
            aria-expanded={filters}
            onClick={() => setFilters(!filters)}
          >
            <Settings size={15} />
            Filtros
          </Button>
          {creator && tab === "Catálogo" && (
            <Button onClick={() => openEditor()}>
              <Plus size={15} />
              Novo curso
            </Button>
          )}
        </div>
        {filters && (
          <div className="learn-filter-fields">
            <Pick
              label="Categoria"
              value={category}
              onChange={setCategory}
              options={[
                { id: "", name: "Todas" },
                ...s.categories
                  .filter((x) => x.active)
                  .map((x) => ({ id: x.id, name: x.name })),
              ]}
            />
            <Pick
              label="Modalidade"
              value={kind}
              onChange={setKind}
              options={[
                { id: "", name: "Todas" },
                ...core.kinds.map((id) => ({ id, name: id })),
              ]}
            />
            <Button variant="ghost" onClick={reset}>
              Limpar filtros
            </Button>
          </div>
        )}
      </>
    );
  }
  const matched = eligible.filter((x) => {
    const d = x.published!;
    return (
      (!search ||
        (d.title + " " + d.description + " " + d.tags.join(" "))
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (!category || d.category === category) &&
      (!kind || d.kind === kind)
    );
  });
  const studying = study
    ? study.enrollment
      ? my.find((e) => e.id === study.enrollment)
      : me
        ? domain.enrollmentFor(s, me.id, study.course ?? "")
        : undefined
    : undefined;
  const header = (
    <header className="learn-page-header">
      <div>
        <h1>
          YouCon <span>Academy</span>
        </h1>
        <p>Aprender. Evoluir. Conquistar.</p>
      </div>
      <div className="learn-person-chip">
        <GraduationCap size={18} />
        <strong>{myXP} XP</strong>
        <span>{me?.name ?? c.name}</span>
      </div>
    </header>
  );
  if (editor)
    return (
      <div className="academy-shell learn-workspace">
        <div className="learn-toolbar">
          <Button variant="ghost" onClick={() => setEditor(undefined)}>
            <ArrowLeft size={16} />
            Voltar
          </Button>
          <h1 className="text-xl font-semibold flex-1">Editor de curso</h1>
        </div>
        {store.error && (
          <p role="alert" className="learn-error">
            {store.error}
          </p>
        )}
        <CourseEditor
          preview={setPreview}
          badgeOptions={s.badges
            .filter((b) => b.active)
            .map((b) => ({ id: b.id, name: b.name }))}
          key={editor.id}
          state={
            manager
              ? s
              : {
                  ...s,
                  categories: s.categories.filter(
                    (cat) => cat.kind === "Técnica",
                  ),
                }
          }
          v1
          sectorOptions={s.directory.sectors.filter(
            (x) => x.active && (manager || x.id === me?.sector),
          )}
          initial={editor.data}
          save={async (d) => {
            if (
              await act(
                (v) => domain.saveCourse(v, c, editor.id, d),
                "Rascunho salvo. A publicação exige aprovação.",
              )
            ) {
              setEditor(undefined);
              setTab("Gestão Academy");
              setManagement("Conteúdos");
            }
          }}
        />
        {preview && (
          <Modal
            title="Pré-visualização do curso"
            close={() => setPreview(undefined)}
            wide
            compact
          >
            <Cover cover={preview.cover} title={preview.title} />
            {preview.modules.map((m) => (
              <section key={m.id} className="space-y-4">
                <h3 className="font-semibold">{m.name}</h3>
                {m.lessons.map((l) => (
                  <div key={l.id}>
                    <h4 className="mb-3 font-medium">{l.name}</h4>
                    {l.blocks.map((b) => (
                      <BlockView key={b.id} block={b} />
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </Modal>
        )}
      </div>
    );
  if (study && studying)
    return (
      <div className="academy-shell learn-workspace">
        <Button
          className="justify-self-start"
          variant="ghost"
          onClick={() => setStudy(undefined)}
        >
          <ArrowLeft size={16} />
          Voltar à Academy
        </Button>
        <Study
          e={studying}
          s={s}
          c={c}
          act={act}
          storageKey={store.key}
          error={store.error}
        />
        {store.notice && (
          <div className="learn-toast" role="status">
            {store.notice}
          </div>
        )}
      </div>
    );
  return (
    <div className="academy-shell learn-workspace">
      {header}
      <nav aria-label="Navegação da Academy" className="learn-nav">
        {tabs
          .filter((t) => t !== "Gestão Academy" || creator)
          .map((t) => (
            <button
              key={t}
              onClick={() => navigate(t)}
              aria-pressed={t === tab}
            >
              {t}
            </button>
          ))}
      </nav>
      <div className="learn-demo">
        <GraduationCap size={14} />
        Demonstração · dados e materiais fictícios salvos neste navegador.
        Certificados sem validade oficial.
      </div>
      {store.error && (
        <p role="alert" className="learn-error">
          {store.error}
        </p>
      )}
      {!store.ready && (
        <p role="status">Carregando sua experiência de aprendizagem…</p>
      )}
      {tab === "Início" && (
        <>
          <Hero
            title={`Olá, ${(me?.name ?? c.name).split(" ")[0]}. Conhecimento que transforma.`}
            description="Conhecimento que transforma as suas possibilidades."
          >
            <Button onClick={() => navigate("Catálogo")}>
              Explorar o catálogo
              <ArrowRight size={16} />
            </Button>
            <span className="learn-hero-xp">
              {myXP} XP ·{" "}
              {myPosition
                ? `${myPosition}º no ranking do mês`
                : "Seu conhecimento ganha espaço"}
            </span>
          </Hero>
          <div className="learn-stats">
            <Stat
              label="Horas de aprendizagem"
              value={hours(history.reduce((n, e) => n + e.minutes, 0))}
              icon={<Clock />}
            />
            <Stat
              label="Cursos concluídos"
              value={my.filter((e) => e.state === "Concluído").length}
              icon={<BookOpen />}
            />
            <Stat
              label="Certificados"
              value={
                ownAwards.filter((a) => a.mode === "Certificado de conclusão")
                  .length
              }
              icon={<GraduationCap />}
            />
            <Stat
              label="Trilhas em andamento"
              value={
                myTracks.filter(
                  (j) =>
                    !s.trackAwards.some(
                      (a) => a.person === me?.id && a.track === j.track,
                    ),
                ).length
              }
              icon={<Layers />}
            />
          </div>
          {myAssignments.some(
            (a) => domain.assignmentStatus(s, a, me!.id) !== "Concluído",
          ) && (
            <section className="learn-priority">
              <h2>
                <Target size={17} />
                Seus próximos compromissos
              </h2>
              {myAssignments
                .filter(
                  (a) => domain.assignmentStatus(s, a, me!.id) !== "Concluído",
                )
                .map((a) => (
                  <button
                    key={a.id}
                    onClick={() =>
                      a.kind === "course"
                        ? setDetail(a.target)
                        : setTrackDetail(a.target)
                    }
                  >
                    <div>
                      <strong>
                        {a.kind === "course"
                          ? s.courses.find((x) => x.id === a.target)?.published
                              ?.title
                          : s.tracks.find((t) => t.id === a.target)?.name}
                      </strong>
                      <span>Até {domain.when(a.due)}</span>
                    </div>
                    <State value={domain.assignmentStatus(s, a, me!.id)} />
                    <ArrowRight size={16} />
                  </button>
                ))}
            </section>
          )}
          <Rail title="Continue aprendendo">
            {ongoing.length
              ? ongoing.map((e) => (
                  <CourseTile
                    key={e.id}
                    data={e.snapshot}
                    percent={core.progress(e)}
                    click={() => setStudy({ enrollment: e.id })}
                  />
                ))
              : eligible.slice(0, 3).map(tile)}
          </Rail>
          <Rail title="Recomendados para você">
            {eligible
              .filter(
                (x) =>
                  x.published?.featured ||
                  s.recommendations.some(
                    (r) => r.course === x.id && r.person === me?.id,
                  ),
              )
              .slice(0, 6)
              .map(tile)}
          </Rail>
          <Rail title="Novidades do catálogo">
            {eligible.slice(-6).map(tile)}
          </Rail>
          <div className="learn-home-bottom">
            <section className="learn-panel">
              <h2>Próximos treinamentos</h2>
              {s.sessions
                .filter(
                  (x) =>
                    x.schedule.date >= dateNow() &&
                    me &&
                    core.audienceAllows(x.audience, me),
                )
                .sort((a, b) => a.schedule.date.localeCompare(b.schedule.date))
                .slice(0, 3)
                .map((e) => (
                  <button
                    className="learn-event-mini"
                    key={e.id}
                    onClick={() => setEventDetail(e.id)}
                  >
                    <span className="learn-date-chip">
                      {new Date(e.schedule.date + "T12:00:00Z").getDate()}
                      <small>
                        {new Date(
                          e.schedule.date + "T12:00:00Z",
                        ).toLocaleDateString("pt-BR", { month: "short" })}
                      </small>
                    </span>
                    <span>
                      <strong>{e.title}</strong>
                      <small>
                        {e.schedule.time} · {e.schedule.format}
                      </small>
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ))}
            </section>
            <section className="learn-panel">
              <h2>Últimas conquistas</h2>
              <div className="learn-mini-medals">
                {s.unlocks
                  .filter((u) => u.person === me?.id)
                  .slice(-3)
                  .map((u) => (
                    <button key={u.id} onClick={() => setBadgeDetail(u.badge)}>
                      <BadgeArt badge={u.badge} unlocked />
                      <span>{u.badge.name}</span>
                    </button>
                  ))}
              </div>
              {!s.unlocks.some((u) => u.person === me?.id) && (
                <Empty>
                  Seu primeiro aprendizado pode abrir uma nova conquista.
                </Empty>
              )}
            </section>
          </div>
        </>
      )}
      {tab === "Catálogo" && (
        <>
          {toolbar()}
          <div className="learn-course-grid">{matched.map(tile)}</div>
          {!matched.length && (
            <Empty>Nenhum conteúdo para este filtro e perfil.</Empty>
          )}
        </>
      )}
      {tab === "Trilhas de Aprendizagem" && (
        <>
          <div className="learn-toolbar">
            <h2 className="flex-1 text-xl font-semibold">
              Jornadas para ampliar seu repertório
            </h2>
            {creator && (
              <Button onClick={newTrack}>
                <Plus size={15} />
                Nova trilha
              </Button>
            )}
          </div>
          <div className="learn-track-grid">
            {s.tracks
              .filter((t) => core.trackAllows(s, c, t))
              .map((t) => {
                const p = domain.trackProgress(s, t, me?.id ?? "");
                return (
                  <button
                    key={t.id}
                    className="learn-track-card"
                    onClick={() => setTrackDetail(t.id)}
                  >
                    <Cover
                      cover={t.cover ?? { theme: "ink", icon: "compass" }}
                      title={t.name}
                    />
                    <div>
                      <span className="learn-kicker">
                        {t.format ?? "Flexível"} ·{" "}
                        {t.type ??
                          (t.serviceOptional ? "Técnica" : "Institucional")}
                      </span>
                      <h3>{t.name}</h3>
                      <p>{t.objective}</p>
                      <div className="learn-connected-dots">
                        {t.courseIds.map((id, index) => (
                          <span
                            key={id}
                            className={
                              s.enrollments.some(
                                (e) =>
                                  e.person === me?.id &&
                                  e.course === id &&
                                  e.state === "Concluído",
                              )
                                ? "done"
                                : ""
                            }
                          >
                            {index + 1}
                          </span>
                        ))}
                      </div>
                      <Meter value={p.percent} />
                      <small>
                        {p.done} de {p.total} etapas · {p.percent}%
                      </small>
                    </div>
                  </button>
                );
              })}
          </div>
        </>
      )}
      {tab === "Agenda de Treinamentos" && (
        <>
          <div className="learn-toolbar">
            <PeriodSelect
              value={agendaMonth}
              onChange={setAgendaMonth}
              label="Mês da agenda"
            />
            <Button
              variant={agendaMode === "Calendário" ? "secondary" : "ghost"}
              onClick={() => setAgendaMode("Calendário")}
            >
              Calendário
            </Button>
            <Button
              variant={agendaMode === "Lista" ? "secondary" : "ghost"}
              onClick={() => setAgendaMode("Lista")}
            >
              Próximos eventos
            </Button>
            {manager && (
              <Button onClick={() => setEventEdit(null)}>
                <Plus size={15} />
                Novo evento
              </Button>
            )}
          </div>
          <div className="learn-agenda-layout">
            {agendaMode === "Calendário" && (
              <section className="learn-calendar">
                <div className="learn-weekdays">
                  {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
                    (x) => (
                      <span key={x}>{x}</span>
                    ),
                  )}
                </div>
                <div className="learn-days">
                  {Array.from(
                    {
                      length: new Date(
                        +agendaMonth.slice(0, 4),
                        +agendaMonth.slice(5, 7) - 1,
                        1,
                      ).getDay(),
                    },
                    (_, i) => (
                      <div className="blank" key={"b" + i} />
                    ),
                  )}
                  {Array.from(
                    {
                      length: new Date(
                        +agendaMonth.slice(0, 4),
                        +agendaMonth.slice(5, 7),
                        0,
                      ).getDate(),
                    },
                    (_, i) => {
                      const date =
                          agendaMonth + "-" + String(i + 1).padStart(2, "0"),
                        events = s.sessions.filter(
                          (e) =>
                            e.schedule.date === date &&
                            (manager ||
                              (me && core.audienceAllows(e.audience, me))),
                        );
                      return (
                        <div
                          key={date}
                          className={date === dateNow() ? "today" : ""}
                        >
                          <strong>{i + 1}</strong>
                          {events.slice(0, 2).map((e) => (
                            <button
                              key={e.id}
                              onClick={() => setEventDetail(e.id)}
                            >
                              {e.schedule.time} · {e.title}
                            </button>
                          ))}
                          {events.length > 2 && (
                            <button
                              onClick={() => {
                                setAgendaMode("Lista");
                              }}
                            >
                              + {events.length - 2} eventos
                            </button>
                          )}
                        </div>
                      );
                    },
                  )}
                </div>
              </section>
            )}
            <section className="learn-agenda-list">
              {s.sessions
                .filter(
                  (e) =>
                    (manager || (me && core.audienceAllows(e.audience, me))) &&
                    (agendaMode === "Calendário"
                      ? e.schedule.date.startsWith(agendaMonth)
                      : e.schedule.date >= dateNow()),
                )
                .sort(
                  (a, b) =>
                    a.schedule.date.localeCompare(b.schedule.date) ||
                    a.schedule.time.localeCompare(b.schedule.time),
                )
                .map((e) => (
                  <article key={e.id}>
                    <button
                      className="learn-event-mini"
                      onClick={() => setEventDetail(e.id)}
                    >
                      <span className="learn-date-chip">
                        {new Date(e.schedule.date + "T12:00:00Z").getDate()}
                        <small>
                          {new Date(
                            e.schedule.date + "T12:00:00Z",
                          ).toLocaleDateString("pt-BR", { month: "short" })}
                        </small>
                      </span>
                      <span>
                        <strong>{e.title}</strong>
                        <small>
                          {e.schedule.time} · {e.schedule.format}
                        </small>
                      </span>
                      <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
            </section>
          </div>
        </>
      )}
      {tab === "Meu Aprendizado" && (
        <>
          <Hero
            title="Sua jornada de conhecimento."
            description={`${history.length} conclusões registradas · ${hours(history.reduce((n, x) => n + x.minutes, 0))} de aprendizagem.`}
          />
          <div className="learn-toolbar">
            <PeriodSelect
              value={competence}
              onChange={setCompetence}
              label="Período"
            />
            <Button className="ml-auto" onClick={() => setExternal({})}>
              <Plus size={15} />
              Registrar treinamento externo
            </Button>
          </div>
          <div className="learn-stats">
            <Stat
              label="Horas no mês"
              value={hours(
                history
                  .filter((e) => e.date.startsWith(competence))
                  .reduce((n, e) => n + e.minutes, 0),
              )}
            />
            <Stat
              label="Horas no ano"
              value={hours(
                history
                  .filter((e) => e.date.startsWith(competence.slice(0, 4)))
                  .reduce((n, e) => n + e.minutes, 0),
              )}
            />
            <Stat label="Em andamento" value={ongoing.length} />
            <Stat
              label="Obrigações atrasadas"
              value={
                myAssignments.filter(
                  (a) => domain.assignmentStatus(s, a, me!.id) === "Atrasado",
                ).length
              }
            />
          </div>
          {myAssignments.length > 0 && (
            <section className="learn-panel">
              <h2>Treinamentos obrigatórios</h2>
              {myAssignments.map((a) => (
                <button
                  className="learn-learning-row"
                  key={a.id}
                  onClick={() =>
                    a.kind === "course"
                      ? setDetail(a.target)
                      : setTrackDetail(a.target)
                  }
                >
                  <span>
                    {a.kind === "course"
                      ? s.courses.find((x) => x.id === a.target)?.published
                          ?.title
                      : s.tracks.find((t) => t.id === a.target)?.name}
                    <small>Prazo: {domain.when(a.due)}</small>
                  </span>
                  <State value={domain.assignmentStatus(s, a, me!.id)} />
                  <ArrowRight size={16} />
                </button>
              ))}
            </section>
          )}
          <Rail title="Cursos em andamento">
            {ongoing.map((e) => (
              <CourseTile
                key={e.id}
                data={e.snapshot}
                percent={core.progress(e)}
                click={() => setStudy({ enrollment: e.id })}
              />
            ))}
          </Rail>
          <section className="learn-panel">
            <h2>Minhas trilhas</h2>
            {myTracks.map((j) => {
              const t = s.tracks.find((t) => t.id === j.track);
              if (!t) return null;
              const p = domain.trackProgress(s, t, me!.id);
              return (
                <button
                  className="learn-learning-row"
                  key={j.id}
                  onClick={() => setTrackDetail(j.track)}
                >
                  <span>
                    {j.title ?? t.name}
                    <Meter value={p.percent} />
                  </span>
                  <strong>{p.percent}%</strong>
                  <ArrowRight size={15} />
                </button>
              );
            })}
          </section>
          <details className="learn-detail">
            <summary>
              Histórico de aprendizagem
              <ChevronDown size={16} />
            </summary>
            <div>
              {history.map((h) => (
                <div className="learn-learning-row" key={h.id}>
                  <span>
                    <strong>{h.title}</strong>
                    <small>
                      {domain.when(h.date)} · {hours(h.minutes)} · {h.source}
                    </small>
                  </span>
                  {h.certificate && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setArtifact(h.certificate)}
                    >
                      Certificado
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </details>
          <details className="learn-detail">
            <summary>
              Resultados das avaliações
              <ChevronDown size={16} />
            </summary>
            <div>
              {my.flatMap((e) =>
                e.attempts.map((a) => (
                  <div className="learn-learning-row" key={a.id}>
                    <span>
                      {e.snapshot.title}
                      <small>
                        {domain.when(a.at)} · {a.correct}/{a.total} questões
                      </small>
                    </span>
                    <strong>{Math.round((a.correct / a.total) * 100)}%</strong>
                    <State value={a.passed ? "Aprovado" : "Não aprovado"} />
                  </div>
                )),
              )}
            </div>
          </details>
          {s.externalRequests.filter((r) => r.person === me?.id).length > 0 && (
            <section className="learn-panel">
              <h2>Solicitações de treinamentos externos</h2>
              {s.externalRequests
                .filter((r) => r.person === me?.id)
                .map((r) => (
                  <div key={r.id} className="learn-learning-row">
                    <span>
                      <strong>{r.title}</strong>
                      <small>{r.history.at(-1)?.text}</small>
                    </span>
                    <State value={r.status} />
                    {["Ajustes solicitados", "Rejeitado"].includes(
                      r.status,
                    ) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setExternal({ initial: r })}
                      >
                        Complementar
                      </Button>
                    )}
                  </div>
                ))}
            </section>
          )}
        </>
      )}
      {tab === "Minhas Conquistas" && (
        <>
          <Hero
            title="Conhecimento que vira conquista."
            description="Cada passo amplia o que você pode construir."
          />
          <div className="learn-stats">
            <Stat label="XP acumulado" value={myXP} icon={<Star />} />
            <Stat
              label="Selos conquistados"
              value={s.unlocks.filter((u) => u.person === me?.id).length}
              icon={<Medal />}
            />
            <Stat
              label="Certificados e registros"
              value={ownAwards.length}
              icon={<GraduationCap />}
            />
          </div>
          <section className="learn-section">
            <h2>Sua coleção</h2>
            <div className="learn-badge-grid">
              {s.badges
                .filter(
                  (b) =>
                    b.active ||
                    s.unlocks.some(
                      (u) => u.person === me?.id && u.badge.id === b.id,
                    ),
                )
                .map((b) => {
                  const unlocked = s.unlocks.find(
                      (u) => u.person === me?.id && u.badge.id === b.id,
                    ),
                    progress = domain.badgeProgress(s, me?.id ?? "", b);
                  return (
                    <button
                      key={b.id}
                      className="learn-badge-card"
                      onClick={() => setBadgeDetail(unlocked?.badge ?? b)}
                    >
                      <BadgeArt
                        badge={unlocked?.badge ?? b}
                        unlocked={!!unlocked}
                      />
                      <h3>{unlocked?.badge.name ?? b.name}</h3>
                      <p>
                        {unlocked
                          ? "Conquistado em " + domain.when(unlocked.at)
                          : `${Math.min(progress, b.target).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} / ${b.target}`}
                      </p>
                      {!unlocked && (
                        <Meter value={(progress / b.target) * 100} />
                      )}
                    </button>
                  );
                })}
            </div>
          </section>
          <section className="learn-panel">
            <h2>Certificados e comprovantes</h2>
            {ownAwards.map((a) => (
              <button
                key={a.id}
                className="learn-learning-row"
                onClick={() => setArtifact(a)}
              >
                <GraduationCap size={22} />
                <span>
                  <strong>{a.title}</strong>
                  <small>
                    {hours(a.minutes)} · {domain.when(a.issuedAt)}
                  </small>
                </span>
                <Eye size={17} />
              </button>
            ))}
            {!ownAwards.length && (
              <Empty>
                Os certificados aparecerão após as conclusões elegíveis.
              </Empty>
            )}
          </section>
        </>
      )}
      {tab === "Ranking de Aprendizagem" && (
        <>
          <Hero
            title="Hall do conhecimento."
            description="Aprender nos leva mais longe. Cada conquista conta."
          />
          <div className="learn-toolbar">
            {["Mensal", "Anual", "Histórico"].map((x) => (
              <Button
                key={x}
                variant={rankingMode === x ? "secondary" : "ghost"}
                onClick={() => setRankingMode(x)}
              >
                {x}
              </Button>
            ))}
            {rankingMode === "Anual" ? (
              <Pick
                label="Ano"
                value={rankYear}
                onChange={setRankYear}
                options={years.map((id) => ({ id, name: id }))}
              />
            ) : (
              <PeriodSelect
                value={competence}
                onChange={setCompetence}
                label="Competência"
              />
            )}
          </div>
          {rankingMode === "Histórico" ? (
            <div className="space-y-3">
              {store.periods
                .sort()
                .reverse()
                .map((month) => (
                  <details className="learn-detail" key={month}>
                    <summary>
                      {periodLabel(month)}
                      <ChevronDown size={16} />
                    </summary>
                    <div>
                      {store.rank(month).map((p) => (
                        <div className="learn-ranking-row" key={p.id}>
                          <strong>{p.position}º</strong>
                          <Portrait
                            photo={p.photo ?? ""}
                            name={p.name}
                            className="size-10 rounded-full aspect-square"
                          />
                          <span>{p.name}</span>
                          <strong>{p.xp} XP</strong>
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
            </div>
          ) : (
            <>
              <div className="learn-podium">
                {[1, 0, 2].map((index, i) => {
                  const p = rank[index];
                  return p ? (
                    <div
                      key={p.id}
                      className={`learn-podium-person spot-${index + 1}`}
                      aria-label={`${p.position}º lugar, ${p.name}, ${p.xp} XP`}
                    >
                      <Portrait
                        photo={p.photo ?? ""}
                        name={p.name}
                        className="size-16 rounded-full aspect-square"
                      />
                      <div>
                        <Trophy size={index === 0 ? 27 : 20} />
                        <span>{p.position}º</span>
                        <h3>{p.name}</h3>
                        <strong>{p.xp} XP</strong>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`learn-podium-person spot-${index + 1}`}
                      key={i}
                    >
                      <div>
                        <span>Novas conquistas</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              {rank.find((p) => p.id === me?.id) && (
                <div className="learn-rank-position">
                  Sua posição:{" "}
                  <strong>
                    {rank.find((p) => p.id === me?.id)!.position}º
                  </strong>{" "}
                  · {rank.find((p) => p.id === me?.id)!.xp} XP
                </div>
              )}
              <section className="learn-panel">
                {rank.map((p) => (
                  <div
                    className={`learn-ranking-row ${p.id === me?.id ? "mine" : ""}`}
                    key={p.id}
                  >
                    <strong>{p.position}º</strong>
                    <Portrait
                      photo={p.photo ?? ""}
                      name={p.name}
                      className="size-10 rounded-full aspect-square"
                    />
                    <span>
                      {p.name}
                      <small>{names(p.sector)}</small>
                    </span>
                    <strong>{p.xp} XP</strong>
                  </div>
                ))}
                {!rank.length && (
                  <Empty>Ainda não há XP registrado neste período.</Empty>
                )}
              </section>
            </>
          )}
        </>
      )}
      {tab === "Gestão Academy" && creator && (
        <>
          <div className="learn-management-nav">
            {[
              "Indicadores",
              "Conteúdos",
              "Trilhas",
              "Atribuições",
              ...(manager ? ["Aprovações"] : []),
              "Histórico",
              ...(c.rh
                ? ["Categorias", "Certificados", "Selos", "Pontuações"]
                : []),
            ].map((t) => (
              <button
                key={t}
                onClick={() => {
                  setManagement(t);
                  store.clear();
                }}
                aria-pressed={management === t}
              >
                {t}
              </button>
            ))}
          </div>
          {management === "Indicadores" && (
            <>
              <div className="learn-toolbar">
                <PeriodSelect
                  value={competence}
                  onChange={setCompetence}
                  label="Período de análise"
                />
                <Button
                  variant="outline"
                  aria-expanded={filters}
                  onClick={() => setFilters(!filters)}
                >
                  <Settings size={15} />
                  Filtros
                </Button>
                {creator && (
                  <Button onClick={() => setAssign(true)}>
                    <Plus size={15} />
                    Atribuir treinamento
                  </Button>
                )}
              </div>
              {filters && (
                <div className="learn-filter-fields">
                  <Pick
                    label="Setor"
                    value={sector}
                    onChange={setSector}
                    options={[
                      { id: "", name: "Todos do meu escopo" },
                      ...s.directory.sectors
                        .filter(
                          (x) => x.active && (manager || x.id === me?.sector),
                        )
                        .map((x) => ({ id: x.id, name: x.name })),
                    ]}
                  />
                  <Pick
                    label="Profissional"
                    value={person}
                    onChange={setPerson}
                    options={[
                      { id: "", name: "Todos" },
                      ...s.people
                        .filter((p) => domain.mayManage(s, c, p))
                        .map((p) => ({ id: p.id, name: p.name })),
                    ]}
                  />
                  <Pick
                    label="Vínculo"
                    value={contract}
                    onChange={setContract}
                    options={[
                      { id: "", name: "Todos" },
                      ...["CLT", "Estágio", "PJ"].map((id) => ({
                        id,
                        name: id,
                      })),
                    ]}
                  />
                  <Pick
                    label="Treinamento"
                    value={courseFilter}
                    onChange={setCourseFilter}
                    options={[
                      { id: "", name: "Todos" },
                      ...s.courses.map((x) => ({
                        id: x.id,
                        name: domain.courseData(x).title,
                      })),
                    ]}
                  />
                </div>
              )}
              <ManagementDashboard
                s={s}
                c={c}
                period={competence}
                sector={sector}
                person={person}
                contract={contract}
                course={courseFilter}
              />
            </>
          )}
          {management === "Conteúdos" && (
            <>
              <div className="learn-toolbar">
                <label className="learn-search">
                  <Search size={16} />
                  <Input
                    aria-label="Buscar conteúdos de gestão"
                    placeholder="Buscar conteúdos"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <Button onClick={() => openEditor()}>
                  <Plus size={15} />
                  Novo curso
                </Button>
              </div>
              <div className="learn-course-grid">
                {s.courses
                  .filter(
                    (x) =>
                      author(x) &&
                      domain
                        .courseData(x)
                        .title.toLowerCase()
                        .includes(search.toLowerCase()),
                  )
                  .map((x) => (
                    <CourseTile
                      key={x.id}
                      data={domain.courseData(x)}
                      click={() => setPreview(domain.courseData(x))}
                      action={
                        <>
                          <State value={domain.courseStatus(x.state)} />
                          {editMenu(x)}
                        </>
                      }
                    />
                  ))}
              </div>
            </>
          )}
          {management === "Trilhas" && (
            <>
              <div className="learn-toolbar">
                <h2 className="text-lg font-semibold flex-1">
                  Gestão das jornadas
                </h2>
                <Button onClick={newTrack}>
                  <Plus size={15} />
                  Nova trilha
                </Button>
              </div>
              <section className="learn-panel">
                {s.tracks
                  .filter((t) => manager || t.author === c.user)
                  .map((t) => (
                    <div className="learn-learning-row" key={t.id}>
                      <span>
                        <strong>{t.name}</strong>
                        <small>
                          {t.courseIds.length} cursos · {t.format ?? "Flexível"}
                        </small>
                      </span>
                      <State value={domain.courseStatus(t.state)} />
                      <Menu label={`Ações da trilha ${t.name}`}>
                        <button
                          onClick={() => setTrackEdit(structuredClone(t))}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          onClick={() => {
                            const copy = {
                              ...structuredClone(t),
                              id: uid(),
                              author: c.user,
                              name: t.name + " · cópia",
                              published: undefined,
                              state: "Rascunho" as const,
                            };
                            void act(
                              (v) => domain.saveTrack(v, c, copy),
                              "Trilha duplicada.",
                            );
                          }}
                        >
                          <Copy size={14} />
                          Duplicar
                        </button>
                        {[
                          "Rascunho",
                          "Ajustes solicitados",
                          "Rejeitado",
                        ].includes(t.state) && (
                          <button
                            onClick={() =>
                              void act(
                                (v) =>
                                  core.submitTrack(
                                    v,
                                    c,
                                    t.id,
                                  ) as domain.V1State,
                                "Trilha encaminhada para aprovação.",
                              )
                            }
                          >
                            <Send size={14} />
                            Enviar para aprovação
                          </button>
                        )}
                        {manager &&
                          t.state !== "Publicada" &&
                          t.state !== "Aprovado" &&
                          t.state !== "Arquivada" && (
                            <button
                              onClick={() =>
                                openReview({ kind: "track", id: t.id })
                              }
                            >
                              <FileCheck size={14} />
                              Analisar
                            </button>
                          )}
                        {manager && t.state === "Aprovado" && (
                          <button
                            onClick={() =>
                              ask(
                                "Publicar trilha",
                                "Liberar esta jornada para o público elegível?",
                                () =>
                                  act(
                                    (v) => domain.publish(v, c, t.id, "track"),
                                    "Trilha publicada.",
                                  ),
                              )
                            }
                          >
                            <Send size={14} />
                            Publicar
                          </button>
                        )}
                        {manager && t.state !== "Arquivada" && (
                          <button
                            onClick={() =>
                              ask(
                                "Arquivar trilha",
                                "As jornadas já iniciadas e suas conquistas serão preservadas.",
                                () =>
                                  act(
                                    (v) =>
                                      core.archiveTrack(
                                        v,
                                        c,
                                        t.id,
                                      ) as domain.V1State,
                                    "Trilha arquivada.",
                                  ),
                              )
                            }
                          >
                            <Archive size={14} />
                            Arquivar
                          </button>
                        )}
                      </Menu>
                    </div>
                  ))}
              </section>
            </>
          )}
          {management === "Atribuições" && (
            <>
              <Button
                className="justify-self-start"
                onClick={() => setAssign(true)}
              >
                <Plus size={15} />
                Atribuir treinamento
              </Button>
              <section className="learn-panel">
                {s.assignments
                  .filter((a) => a.active)
                  .flatMap((a) =>
                    a.people.map((id) => {
                      const p = s.people.find((p) => p.id === id);
                      if (!p || !domain.mayManage(s, c, p)) return null;
                      return (
                        <div className="learn-learning-row" key={a.id + id}>
                          <span>
                            <strong>{p.name}</strong>
                            <small>
                              {a.kind === "course"
                                ? s.courses.find((x) => x.id === a.target)
                                    ?.published?.title
                                : s.tracks.find((t) => t.id === a.target)
                                    ?.name}{" "}
                              · até {domain.when(a.due)}
                            </small>
                          </span>
                          <State value={domain.assignmentStatus(s, a, id)} />
                        </div>
                      );
                    }),
                  )}
                {!s.assignments.length && (
                  <Empty>
                    Crie uma atribuição para acompanhar prazos e progresso.
                  </Empty>
                )}
              </section>
            </>
          )}
          {management === "Aprovações" && manager && (
            <section className="learn-panel">
              <h2>Central de aprovações</h2>
              {s.courses
                .filter((x) => x.draft && x.state === "Em aprovação")
                .map((x) => (
                  <button
                    className="learn-learning-row"
                    key={x.id}
                    onClick={() => openReview({ kind: "course", id: x.id })}
                  >
                    <BookOpen size={20} />
                    <span>
                      <strong>{x.draft!.title}</strong>
                      <small>Conteúdo aguardando revisão</small>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                ))}
              {s.tracks
                .filter((t) => t.state === "Em aprovação")
                .map((t) => (
                  <button
                    className="learn-learning-row"
                    key={t.id}
                    onClick={() => openReview({ kind: "track", id: t.id })}
                  >
                    <Layers size={20} />
                    <span>
                      {t.name}
                      <small>Trilha aguardando revisão</small>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                ))}
              {s.enrollments
                .filter((e) => e.state === "Aguardando RH")
                .map((e) => (
                  <div className="learn-learning-row" key={e.id}>
                    <FileCheck size={20} />
                    <span>
                      <strong>{e.snapshot.title}</strong>
                      <small>
                        {s.people.find((p) => p.id === e.person)?.name} ·
                        atividade ou comprovante
                      </small>
                    </span>
                    {c.rh && e.person !== me?.id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openReview({ kind: "proof", id: e.id })}
                      >
                        Analisar
                      </Button>
                    )}
                  </div>
                ))}
              {s.externalRequests
                .filter((r) => r.status === "Aguardando RH")
                .map((r) => (
                  <div className="learn-learning-row" key={r.id}>
                    <GraduationCap size={20} />
                    <span>
                      <strong>{r.title}</strong>
                      <small>
                        {s.people.find((p) => p.id === r.person)?.name} ·{" "}
                        {r.institution}
                      </small>
                    </span>
                    {c.rh && r.person !== me?.id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          openReview({ kind: "external", id: r.id })
                        }
                      >
                        Analisar
                      </Button>
                    )}
                  </div>
                ))}
            </section>
          )}
          {management === "Histórico" && (
            <>
              <div className="learn-toolbar">
                <h2 className="text-lg font-semibold flex-1">
                  Histórico individual de aprendizagem
                </h2>
                {c.rh && (
                  <Button onClick={() => setManual(true)}>
                    <Plus size={15} />
                    Registrar conclusão manual
                  </Button>
                )}
              </div>
              <div className="learn-people-grid">
                {s.people
                  .filter((p) => domain.mayManage(s, c, p))
                  .map((p) => (
                    <button
                      className="learn-person-card"
                      key={p.id}
                      onClick={() => setHistoryPerson(p.id)}
                    >
                      <Portrait
                        photo={p.photo ?? ""}
                        name={p.name}
                        className="size-12 rounded-full aspect-square"
                      />
                      <span>
                        <strong>{p.name}</strong>
                        <small>
                          {names(p.sector)} · {p.contract}
                        </small>
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  ))}
              </div>
            </>
          )}
          {management === "Categorias" && c.rh && (
            <>
              <Button
                className="justify-self-start"
                onClick={() =>
                  setCategoryEdit({
                    id: uid(),
                    name: "",
                    active: true,
                    kind: "Técnica",
                  })
                }
              >
                <Plus size={15} />
                Nova categoria
              </Button>
              <section className="learn-panel">
                {s.categories.map((cat) => (
                  <div className="learn-learning-row" key={cat.id}>
                    <span>
                      <strong>{cat.name}</strong>
                      <small>
                        {cat.kind ?? "Técnica"} ·{" "}
                        {cat.active ? "Ativa" : "Inativa"}
                      </small>
                    </span>
                    <IconButton
                      label={`Editar categoria ${cat.name}`}
                      click={() => setCategoryEdit(cat)}
                    >
                      <Pencil size={15} />
                    </IconButton>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void act((v) => {
                          domain.rhOnly(v, c);
                          return core.saveCategory(v, c, {
                            ...cat,
                            active: !cat.active,
                          }) as domain.V1State;
                        })
                      }
                    >
                      {cat.active ? "Desativar" : "Reativar"}
                    </Button>
                    <IconButton
                      label={`Excluir categoria ${cat.name}`}
                      click={() =>
                        ask(
                          "Excluir categoria",
                          "Categorias utilizadas só podem ser desativadas.",
                          () =>
                            act((v) => {
                              domain.rhOnly(v, c);
                              assert(
                                !v.courses.some(
                                  (x) =>
                                    domain.courseData(x).category === cat.id,
                                ),
                                "Categoria em uso. Desative para preservar os conteúdos.",
                              );
                              return {
                                ...v,
                                categories: v.categories.filter(
                                  (x) => x.id !== cat.id,
                                ),
                              };
                            }),
                        )
                      }
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                ))}
              </section>
            </>
          )}
          {management === "Selos" && c.rh && (
            <>
              <Button
                className="justify-self-start"
                onClick={() =>
                  setBadge({
                    id: uid(),
                    name: "",
                    description: "",
                    criterion: "courses",
                    target: 1,
                    theme: "copper",
                    symbol: "star",
                    active: true,
                  })
                }
              >
                <Plus size={15} />
                Novo selo
              </Button>
              <div className="learn-badge-grid">
                {s.badges.map((b) => (
                  <article key={b.id} className="learn-badge-card">
                    <BadgeArt badge={b} unlocked />
                    <h3>{b.name}</h3>
                    <p>{b.description}</p>
                    <div className="flex justify-center gap-1">
                      <IconButton
                        label={`Editar selo ${b.name}`}
                        click={() => setBadge(b)}
                      >
                        <Pencil size={15} />
                      </IconButton>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void act((v) => {
                            domain.rhOnly(v, c);
                            return {
                              ...v,
                              badges: v.badges.map((x) =>
                                x.id === b.id ? { ...x, active: !x.active } : x,
                              ),
                            };
                          })
                        }
                      >
                        {b.active ? "Desativar" : "Reativar"}
                      </Button>
                      <IconButton
                        label={`Excluir selo ${b.name}`}
                        click={() =>
                          ask(
                            "Excluir selo",
                            "Selos já conquistados devem ser desativados para preservar a coleção.",
                            () =>
                              act((v) => {
                                domain.rhOnly(v, c);
                                assert(
                                  !v.unlocks.some((u) => u.badge.id === b.id),
                                  "Este selo já foi conquistado. Desative para preservar o histórico.",
                                );
                                return {
                                  ...v,
                                  badges: v.badges.filter((x) => x.id !== b.id),
                                };
                              }),
                          )
                        }
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
          {management === "Certificados" && c.rh && (
            <section className="learn-panel">
              <div className="learn-toolbar">
                <h2 className="flex-1">Certificados emitidos</h2>
                <Button
                  variant="outline"
                  onClick={() =>
                    setCertificateConfig(
                      structuredClone(
                        s.certificateTemplate ?? core.defaultCertificate,
                      ),
                    )
                  }
                >
                  <Settings size={15} />
                  Modelo institucional
                </Button>
              </div>
              {s.artifacts.map((a) => (
                <button
                  key={a.id}
                  className="learn-learning-row"
                  onClick={() => setArtifact(a)}
                >
                  <GraduationCap size={19} />
                  <span>
                    <strong>{a.title}</strong>
                    <small>
                      {a.student} · {domain.when(a.issuedAt)}
                    </small>
                  </span>
                  <Eye size={16} />
                </button>
              ))}
            </section>
          )}
          {management === "Pontuações" && c.rh && (
            <section className="learn-panel">
              <h2>Experiência que fica registrada</h2>
              <p className="text-sm mt-2">
                XP por atividade, com histórico preservado e sem duplicidade.
              </p>
              <div className="learn-point-grid">
                {Object.entries(s.points).map(([name, value]) => (
                  <div key={name}>
                    <strong>{value} XP</strong>
                    <span>
                      {
                        {
                          lesson: "Aula",
                          course: "Curso",
                          assessment: "Avaliação",
                          perfect: "Nota máxima",
                          practical: "Atividade prática",
                          live: "Treinamento coletivo",
                          track: "Trilha",
                          external: "Treinamento externo",
                        }[name]
                      }
                    </span>
                  </div>
                ))}
              </div>
              <Button onClick={() => setPoints(true)}>
                <Settings size={15} />
                Configurar pontuações
              </Button>
            </section>
          )}
        </>
      )}
      {detail &&
        (() => {
          const x = s.courses.find((x) => x.id === detail),
            d = x?.published;
          if (!x || !d) return null;
          const e = me ? domain.enrollmentFor(s, me.id, x.id) : undefined;
          return (
            <Modal
              title="Conhecer curso"
              close={() => setDetail(undefined)}
              compact
              wide
            >
              {store.error && (
                <p className="learn-error" role="alert">
                  {store.error}
                </p>
              )}
              <div className="learn-course-detail">
                <Cover cover={d.cover} title={d.title} large />
                <div>
                  <span className="learn-kicker">
                    {s.categories.find((cat) => cat.id === d.category)?.name} ·{" "}
                    {d.difficulty}
                  </span>
                  <h2>{d.title}</h2>
                  <p>{d.description}</p>
                  <div className="learn-detail-meta">
                    <span>
                      <Clock size={16} />
                      {hours(d.minutes)}
                    </span>
                    <span>
                      <BookOpen size={16} />
                      {core.allLessons(d).length} aulas
                    </span>
                    <span>
                      <Star size={16} />
                      {d.xp ?? s.points.course} XP pela conclusão
                    </span>
                  </div>
                  <p className="text-sm">{d.instructor}</p>
                  <div className="flex gap-2 flex-wrap mt-5">
                    <Button
                      disabled={!store.ready}
                      onClick={() => void learn(x.id)}
                    >
                      {e ? "Continuar curso" : "Começar a aprender"}
                      <ArrowRight size={15} />
                    </Button>
                    {author(x) && editMenu(x)}
                  </div>
                </div>
              </div>
              <section className="learn-panel">
                <h3>O que você vai aprender</h3>
                {d.modules.map((m) => (
                  <details className="learn-detail mt-3" key={m.id}>
                    <summary>
                      {m.name}
                      <span>{m.lessons.length} aulas</span>
                      <ChevronDown size={16} />
                    </summary>
                    <div>
                      {m.lessons.map((l) => (
                        <p className="learn-learning-row" key={l.id}>
                          {l.name}
                        </p>
                      ))}
                    </div>
                  </details>
                ))}
                <p className="text-sm mt-4">
                  {d.awardMode === "Nenhum documento"
                    ? "Este curso não emite certificado."
                    : d.awardMode + " após atender aos critérios."}
                </p>
              </section>
            </Modal>
          );
        })()}
      {preview && (
        <Modal
          title="Pré-visualização do conteúdo"
          close={() => setPreview(undefined)}
          compact
          wide
        >
          <Cover cover={preview.cover} title={preview.title} />
          <p>{preview.description}</p>
          {preview.modules.map((m) => (
            <section key={m.id} className="space-y-3">
              <h3 className="font-semibold">{m.name}</h3>
              {m.lessons.map((l) => (
                <details className="learn-detail" key={l.id}>
                  <summary>
                    {l.name}
                    <ChevronDown size={15} />
                  </summary>
                  <div>
                    {l.blocks.map((b) => (
                      <div className="mb-4" key={b.id}>
                        {b.kind === "Questionário" ? (
                          <div>
                            <p>{b.text}</p>
                            <ul className="mt-3 space-y-2">
                              {b.question?.options.map((o, i) => (
                                <li
                                  key={i}
                                  className="rounded-lg border p-2 text-sm"
                                >
                                  {o}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : (
                          <BlockView block={b} />
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              ))}
            </section>
          ))}
        </Modal>
      )}
      {trackEdit && (
        <TrackForm
          initial={trackEdit}
          s={s}
          c={c}
          error={store.error}
          close={() => setTrackEdit(undefined)}
          save={async (t) => {
            if (
              await act(
                (v) => domain.saveTrack(v, c, t),
                "Trilha salva como rascunho.",
              )
            ) {
              setTrackEdit(undefined);
              setTab("Gestão Academy");
              setManagement("Trilhas");
            }
          }}
        />
      )}
      {trackDetail &&
        (() => {
          const t = s.tracks.find((t) => t.id === trackDetail);
          if (!t || !me) return null;
          const progress = domain.trackProgress(s, t, me.id),
            joined = s.trackJoins.some(
              (j) => j.track === t.id && j.person === me.id,
            );
          return (
            <Modal
              title="Sua jornada de aprendizagem"
              close={() => setTrackDetail(undefined)}
              compact
            >
              <Hero title={t.name} description={t.objective} />
              <div className="flex items-center gap-3">
                <Meter value={progress.percent} />
                <strong className="shrink-0 text-sm">
                  {progress.done} / {progress.total} etapas
                </strong>
              </div>
              {!joined && (
                <Button
                  onClick={() =>
                    void act(
                      (v) =>
                        domain.settle(
                          core.joinTrack(v, c, t.id) as domain.V1State,
                        ),
                      "Você iniciou esta jornada.",
                    )
                  }
                >
                  <Plus size={15} />
                  Iniciar trilha
                </Button>
              )}
              <div className="learn-journey">
                {progress.ids.map((id, i) => {
                  const x = s.courses.find((x) => x.id === id),
                    e = domain.enrollmentFor(s, me.id, id),
                    open = domain.stageAvailable(s, t, me.id, id);
                  return (
                    <article
                      key={id}
                      className={`${e?.state === "Concluído" ? "done" : open ? "available" : "locked"}`}
                    >
                      <span className="learn-number">
                        {e?.state === "Concluído" ? (
                          <CheckCircle2 size={18} />
                        ) : !open ? (
                          <Lock size={16} />
                        ) : (
                          i + 1
                        )}
                      </span>
                      <div>
                        <h3>
                          {x?.published?.title ??
                            "Conteúdo arquivado · histórico preservado"}
                        </h3>
                        <p>
                          {e?.state === "Concluído"
                            ? "Concluído"
                            : !open
                              ? "Conclua a etapa anterior"
                              : e
                                ? "Em andamento"
                                : "Disponível"}{" "}
                          · {x?.published ? hours(x.published.minutes) : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!open || !x || !joined}
                        onClick={() => void learn(id, t.id)}
                      >
                        Acessar
                      </Button>
                    </article>
                  );
                })}
              </div>
              {t.deadline && (
                <p className="text-sm">Prazo: {domain.when(t.deadline)}</p>
              )}
            </Modal>
          );
        })()}
      {assign && (
        <AssignmentForm
          s={s}
          c={c}
          error={store.error}
          close={() => setAssign(false)}
          save={async (a) => {
            if (
              await act((v) => domain.assign(v, c, a), "Atribuição registrada.")
            )
              setAssign(false);
          }}
        />
      )}
      {external && me && (
        <ExternalForm
          initial={external.initial}
          person={me.id}
          error={store.error}
          close={() => setExternal(undefined)}
          save={async (r) => {
            if (
              await act(
                (v) => domain.saveExternal(v, c, r),
                "Treinamento enviado ao RH.",
              )
            )
              setExternal(undefined);
          }}
        />
      )}
      {eventEdit !== undefined && manager && (
        <EventForm
          initial={eventEdit ?? undefined}
          s={s}
          error={store.error}
          close={() => setEventEdit(undefined)}
          save={async (e) => {
            if (
              await act(
                (v) => domain.saveEvent(v, c, e),
                "Evento salvo na agenda.",
              )
            )
              setEventEdit(undefined);
          }}
        />
      )}
      {eventDetail &&
        (() => {
          const event = s.sessions.find((x) => x.id === eventDetail);
          if (!event) return null;
          return (
            <Modal
              title="Detalhes do treinamento"
              close={() => setEventDetail(undefined)}
              compact
            >
              <Hero
                title={event.title}
                description={
                  event.description ??
                  "Um encontro para compartilhar conhecimento."
                }
              />
              <div className="learn-detail-meta">
                <span>
                  <CalendarDays size={16} />
                  {domain.when(event.schedule.date)} · {event.schedule.time}
                </span>
                <span>
                  <Clock size={16} />
                  {hours(event.schedule.duration)}
                </span>
                <State value={event.schedule.format} />
              </div>
              <p>Instrutor: {event.instructor}</p>
              <p>
                {event.required && me?.contract !== "PJ"
                  ? "Treinamento obrigatório para o público elegível."
                  : "Participação opcional."}
              </p>
              {event.schedule.format === "Online" &&
              core.safeUrl(event.schedule.location) ? (
                <Button asChild>
                  <a
                    href={event.schedule.location}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir link do encontro
                    <Link2 size={15} />
                  </a>
                </Button>
              ) : (
                <p>Local: {event.schedule.location}</p>
              )}
              {event.materials.map((b) => (
                <BlockView key={b.id} block={b} />
              ))}
              {manager && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEventDetail(undefined);
                      setEventEdit(event);
                    }}
                  >
                    <Pencil size={15} />
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      ask(
                        "Remover evento da agenda",
                        "O histórico de conclusões do treinamento será preservado.",
                        async () => {
                          const ok = await act((v) => {
                            domain.management(v, c);
                            return {
                              ...v,
                              sessions: v.sessions.filter(
                                (x) => x.id !== event.id,
                              ),
                            };
                          });
                          if (ok) setEventDetail(undefined);
                          return ok;
                        },
                      )
                    }
                  >
                    <Trash2 size={15} />
                    Remover da agenda
                  </Button>
                </div>
              )}
            </Modal>
          );
        })()}
      {artifact && (
        <Modal
          title="Certificado demonstrativo"
          close={() => setArtifact(undefined)}
          compact
          wide
        >
          <Certificate artifact={artifact} />
        </Modal>
      )}
      {badgeDetail && (
        <Modal
          title={badgeDetail.name}
          close={() => setBadgeDetail(undefined)}
          compact
        >
          <div className="text-center">
            <BadgeArt
              badge={badgeDetail}
              unlocked={s.unlocks.some(
                (u) => u.person === me?.id && u.badge.id === badgeDetail.id,
              )}
            />
            <h3 className="text-2xl font-semibold mt-4">{badgeDetail.name}</h3>
            <p className="mt-3">{badgeDetail.description}</p>
            <State
              value={
                s.unlocks.some(
                  (u) => u.person === me?.id && u.badge.id === badgeDetail.id,
                )
                  ? "Conquistado"
                  : "Bloqueado"
              }
            />
          </div>
        </Modal>
      )}
      {review && manager && (
        <Modal
          title="Central de aprovação"
          close={() => setReview(undefined)}
          compact
        >
          <div className="space-y-4 learn-form">
            {store.error && (
              <p role="alert" className="learn-error">
                {store.error}
              </p>
            )}
            {review.kind === "course" &&
              (() => {
                const x = s.courses.find((x) => x.id === review.id);
                return x?.draft ? (
                  <>
                    <h3 className="font-semibold text-lg">{x.draft.title}</h3>
                    <p>{x.draft.description}</p>
                    <Button
                      variant="outline"
                      onClick={() => setPreview(x.draft)}
                    >
                      <Eye size={15} />
                      Revisar aulas e avaliações
                    </Button>
                    <details className="learn-detail">
                      <summary>
                        Histórico das decisões
                        <ChevronDown size={15} />
                      </summary>
                      <div>
                        {x.events.map((e) => (
                          <p key={e.id} className="text-sm py-2">
                            {domain.when(e.at)} · {e.text}
                          </p>
                        ))}
                      </div>
                    </details>
                  </>
                ) : null;
              })()}
            {review.kind === "track" && (
              <>
                <h3 className="font-semibold">
                  {s.tracks.find((t) => t.id === review.id)?.name}
                </h3>
                <p>{s.tracks.find((t) => t.id === review.id)?.objective}</p>
              </>
            )}
            {review.kind === "proof" &&
              (() => {
                const e = s.enrollments.find((e) => e.id === review.id);
                return e ? (
                  <>
                    <h3 className="font-semibold">{e.snapshot.title}</h3>
                    <p>{s.people.find((p) => p.id === e.person)?.name}</p>
                    <p className="whitespace-pre-wrap text-sm">
                      {e.proof?.text}
                    </p>
                    {e.proof?.file && (
                      <div className="learn-form-row">
                        <span>{e.proof.file.name}</span>
                        <FileControls file={e.proof.file} />
                      </div>
                    )}
                    <details className="learn-detail">
                      <summary>
                        Envios anteriores
                        <ChevronDown size={15} />
                      </summary>
                      <div>
                        {e.proofHistory?.map((p, i) => (
                          <div className="mb-3 text-sm" key={i}>
                            <p>{p.text}</p>
                            {p.file && <FileControls file={p.file} />}
                          </div>
                        ))}
                      </div>
                    </details>
                  </>
                ) : null;
              })()}
            {review.kind === "external" &&
              (() => {
                const r = s.externalRequests.find((r) => r.id === review.id);
                return r ? (
                  <>
                    <h3 className="font-semibold text-lg">{r.title}</h3>
                    <p>
                      {r.institution} · {hours(r.minutes)} ·{" "}
                      {domain.when(r.date)}
                    </p>
                    <p>{r.description}</p>
                    {r.file && (
                      <div className="learn-form-row">
                        <span>{r.file.name}</span>
                        <FileControls file={r.file} />
                      </div>
                    )}
                    <Field
                      label="XP após aprovação"
                      type="number"
                      min="0"
                      value={reviewXP}
                      onChange={(v) => setReviewXP(+v)}
                    />
                    <details className="learn-detail">
                      <summary>
                        Histórico da solicitação
                        <ChevronDown size={15} />
                      </summary>
                      <div>
                        {r.history.map((h, i) => (
                          <div key={i} className="text-sm py-2">
                            <strong>{h.status}</strong>
                            <p>{h.text}</p>
                            {h.file && <FileControls file={h.file} />}
                          </div>
                        ))}
                      </div>
                    </details>
                  </>
                ) : null;
              })()}
            <Pick
              label="Decisão"
              value={decision}
              onChange={(v) => setDecision(v as typeof decision)}
              options={["Aprovado", "Ajustes solicitados", "Rejeitado"].map(
                (id) => ({ id, name: id }),
              )}
            />
            <Area
              label="Parecer e orientações"
              value={comment}
              onChange={setComment}
            />
            <Button
              onClick={async () => {
                const ok = await act(
                  (v) =>
                    review.kind === "external"
                      ? domain.reviewExternal(
                          v,
                          c,
                          review.id,
                          decision,
                          comment,
                          reviewXP,
                        )
                      : review.kind === "proof"
                        ? domain.reviewPractical(
                            v,
                            c,
                            review.id,
                            decision,
                            comment,
                          )
                        : domain.decideContent(
                            v,
                            c,
                            review.id,
                            review.kind,
                            decision,
                            comment,
                          ),
                  "Decisão registrada.",
                );
                if (ok) setReview(undefined);
              }}
            >
              <FileCheck size={15} />
              Registrar decisão
            </Button>
          </div>
        </Modal>
      )}
      {categoryEdit && c.rh && (
        <Modal
          title="Categoria de aprendizagem"
          close={() => setCategoryEdit(undefined)}
          compact
        >
          <form
            className="space-y-4 learn-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await act((v) => {
                  domain.rhOnly(v, c);
                  return core.saveCategory(
                    v,
                    c,
                    categoryEdit,
                  ) as domain.V1State;
                })
              )
                setCategoryEdit(undefined);
            }}
          >
            {store.error && (
              <p className="learn-error" role="alert">
                {store.error}
              </p>
            )}
            <Field
              label="Nome da categoria"
              required
              value={categoryEdit.name}
              onChange={(name) => setCategoryEdit({ ...categoryEdit, name })}
            />
            <Pick
              label="Tipo de conteúdo"
              value={categoryEdit.kind ?? "Técnica"}
              options={[
                "Técnica",
                "Institucional",
                "Comportamental",
                "Liderança",
              ].map((id) => ({ id, name: id }))}
              onChange={(kind) => setCategoryEdit({ ...categoryEdit, kind })}
            />
            <Check
              label="Categoria ativa"
              checked={categoryEdit.active}
              onChange={(active) =>
                setCategoryEdit({ ...categoryEdit, active })
              }
            />
            <Button type="submit">Salvar categoria</Button>
          </form>
        </Modal>
      )}
      {badge && c.rh && (
        <BadgeForm
          initial={badge}
          error={store.error}
          close={() => setBadge(undefined)}
          save={async (b) => {
            if (
              await act((v) => {
                domain.rhOnly(v, c);
                assert(
                  b.name.trim() &&
                    b.description.trim() &&
                    Number.isFinite(b.target) &&
                    b.target > 0,
                  "Preencha nome, descrição e meta positiva.",
                );
                assert(
                  !b.image || b.image.type.startsWith("image/"),
                  "Selecione uma imagem.",
                );
                return domain.settle({
                  ...v,
                  badges: [...v.badges.filter((x) => x.id !== b.id), b],
                });
              }, "Selo personalizado. Conquistas anteriores preservadas.")
            )
              setBadge(undefined);
          }}
        />
      )}
      {points && c.rh && (
        <PointsForm
          initial={s.points}
          error={store.error}
          close={() => setPoints(false)}
          save={async (p) => {
            if (
              await act((v) => {
                domain.rhOnly(v, c);
                assert(
                  Object.values(p).every(
                    (x) => Number.isInteger(x) && x >= 0 && x <= 100000,
                  ),
                  "Use valores inteiros de 0 a 100.000 XP.",
                );
                return { ...domain.settle(v), points: p };
              }, "Configuração atualizada para novas atividades.")
            )
              setPoints(false);
          }}
        />
      )}
      {historyPerson &&
        (() => {
          const p = s.people.find((p) => p.id === historyPerson);
          if (!p || !domain.mayManage(s, c, p)) return null;
          return (
            <Modal
              title="Histórico de aprendizagem"
              close={() => setHistoryPerson(undefined)}
              compact
              wide
            >
              <div className="learn-history-person">
                <Portrait
                  photo={p.photo ?? ""}
                  name={p.name}
                  className="size-16 rounded-full aspect-square"
                />
                <div>
                  <h3>{p.name}</h3>
                  <p>
                    {names(p.sector)} · {p.role}
                  </p>
                </div>
              </div>
              <div className="learn-stats">
                <Stat
                  label="Horas registradas"
                  value={hours(
                    domain
                      .learningHistory(s, p.id)
                      .reduce((n, x) => n + x.minutes, 0),
                  )}
                />
                <Stat
                  label="Conclusões"
                  value={domain.learningHistory(s, p.id).length}
                />
              </div>
              {domain.learningHistory(s, p.id).map((h) => (
                <div className="learn-learning-row" key={h.id}>
                  <span>
                    <strong>{h.title}</strong>
                    <small>
                      {domain.when(h.date)} · {hours(h.minutes)} · {h.source}
                    </small>
                  </span>
                  {h.certificate && manager && (
                    <Button
                      variant="outline"
                      onClick={() => setArtifact(h.certificate)}
                    >
                      Certificado
                    </Button>
                  )}
                </div>
              ))}
              <details className="learn-detail">
                <summary>
                  Resultados de aprendizagem
                  <ChevronDown size={16} />
                </summary>
                <div>
                  {s.enrollments
                    .filter((e) => e.person === p.id)
                    .flatMap((e) =>
                      e.attempts.map((a) => (
                        <div className="learn-learning-row" key={a.id}>
                          <span>
                            {e.snapshot.title}
                            <small>{domain.when(a.at)}</small>
                          </span>
                          <strong>
                            {Math.round((a.correct / a.total) * 100)}%
                          </strong>
                        </div>
                      )),
                    )}
                </div>
              </details>
            </Modal>
          );
        })()}
      {manual && c.rh && (
        <Modal
          title="Registrar conclusão de treinamento coletivo"
          close={() => setManual(false)}
          compact
        >
          <div className="space-y-4 learn-form">
            {store.error && (
              <p className="learn-error" role="alert">
                {store.error}
              </p>
            )}
            <Pick
              label="Profissional"
              value={manualPerson}
              onChange={setManualPerson}
              options={[
                { id: "", name: "Selecione na Base Central" },
                ...s.people
                  .filter((p) => p.active !== false)
                  .map((p) => ({ id: p.id, name: p.name })),
              ]}
            />
            <Pick
              label="Treinamento realizado"
              value={manualCourse}
              onChange={setManualCourse}
              options={[
                { id: "", name: "Selecione um treinamento coletivo" },
                ...s.courses
                  .filter((x) => x.published?.kind === "Treinamento ao vivo")
                  .map((x) => ({ id: x.id, name: x.published!.title })),
              ]}
            />
            <Field
              label="Data de conclusão"
              type="date"
              value={manualDate}
              onChange={setManualDate}
            />
            <Area
              label="Justificativa do registro validado"
              value={comment}
              onChange={setComment}
            />
            <Button
              onClick={async () => {
                if (
                  await act(
                    (v) =>
                      domain.manualConclusion(
                        v,
                        c,
                        manualPerson,
                        manualCourse,
                        manualDate,
                        comment,
                      ),
                    "Conclusão e XP registrados uma única vez.",
                  )
                )
                  setManual(false);
              }}
            >
              Registrar conclusão
            </Button>
          </div>
        </Modal>
      )}
      {link && (
        <Modal
          title="Reutilizar recurso de aprendizagem"
          close={() => setLink(undefined)}
          compact
        >
          <AcademyLinkEditor
            scope={c}
            state={s}
            course={link}
            initial={targets}
            add={(r) => {
              links.setValue((v) => [...v, r]);
              setLink(undefined);
            }}
          />
        </Modal>
      )}
      {certificateConfig && c.rh && (
        <Modal
          title="Modelo institucional do certificado"
          close={() => setCertificateConfig(undefined)}
          compact
        >
          <form
            className="space-y-4 learn-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await act((v) => {
                  domain.rhOnly(v, c);
                  assert(
                    certificateConfig.title.trim() &&
                      certificateConfig.signature.trim() &&
                      /^#[0-9a-fA-F]{6}$/.test(certificateConfig.color),
                    "Preencha título, responsável e cor válida.",
                  );
                  return { ...v, certificateTemplate: certificateConfig };
                }, "Modelo atualizado para novos cursos e trilhas.")
              )
                setCertificateConfig(undefined);
            }}
          >
            <Field
              label="Título institucional"
              required
              value={certificateConfig.title}
              onChange={(title) =>
                setCertificateConfig({ ...certificateConfig, title })
              }
            />
            <Field
              label="Subtítulo"
              value={certificateConfig.subtitle}
              onChange={(subtitle) =>
                setCertificateConfig({ ...certificateConfig, subtitle })
              }
            />
            <Field
              label="Responsável"
              required
              value={certificateConfig.signature}
              onChange={(signature) =>
                setCertificateConfig({ ...certificateConfig, signature })
              }
            />
            <Field
              label="Cor de destaque"
              type="color"
              value={certificateConfig.color}
              onChange={(color) =>
                setCertificateConfig({ ...certificateConfig, color })
              }
            />
            <Area
              label="Rodapé"
              value={certificateConfig.footer}
              onChange={(footer) =>
                setCertificateConfig({ ...certificateConfig, footer })
              }
            />
            <p className="text-sm">
              Certificados anteriores e as configurações próprias dos cursos são
              preservados.
            </p>
            <Button type="submit">Salvar modelo</Button>
          </form>
        </Modal>
      )}
      {confirmation && (
        <Modal
          title={confirmation.title}
          close={() => setConfirmation(undefined)}
          compact
        >
          <p>{confirmation.description}</p>
          {store.error && (
            <p className="learn-error" role="alert">
              {store.error}
            </p>
          )}
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => setConfirmation(undefined)}
            >
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                if (await confirmation.run()) setConfirmation(undefined);
              }}
            >
              Confirmar
            </Button>
          </div>
        </Modal>
      )}
      {store.notice && (
        <div className="learn-toast" role="status">
          {store.notice}
        </div>
      )}
    </div>
  );
}
function ManagementDashboard({
  s,
  c,
  period,
  sector,
  person,
  contract,
  course,
}: {
  s: domain.V1State;
  c: Scope;
  period: string;
  sector: string;
  person: string;
  contract: string;
  course: string;
}) {
  const people = s.people.filter(
      (p) =>
        domain.mayManage(s, c, p) &&
        (!sector || p.sector === sector) &&
        (!person || p.id === person) &&
        (!contract || p.contract === contract),
    ),
    ids = new Set(people.map((p) => p.id)),
    enroll = s.enrollments.filter(
      (e) =>
        ids.has(e.person) &&
        (!course || e.course === course) &&
        e.state !== "Não participou",
    ),
    rows = enroll.filter(
      (e) => e.joinedAt.startsWith(period) || e.completedAt?.startsWith(period),
    ),
    completed = rows.filter((e) => e.state === "Concluído"),
    hoursCount = people
      .flatMap((p) => domain.learningHistory(s, p.id))
      .filter(
        (h) =>
          h.date.startsWith(period) &&
          (!course ||
            s.enrollments.some((e) => e.id === h.id && e.course === course)),
      )
      .reduce((n, h) => n + h.minutes, 0),
    late = s.assignments
      .filter((a) => a.active)
      .flatMap((a) =>
        a.people.filter(
          (id) =>
            ids.has(id) && domain.assignmentStatus(s, a, id) === "Atrasado",
        ),
      ),
    series = Array.from({ length: 6 }, (_, i) => {
      const date = new Date(
          +period.slice(0, 4),
          +period.slice(5, 7) - 6 + i,
          1,
        ),
        month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
        minutes = people
          .flatMap((p) => domain.learningHistory(s, p.id))
          .filter(
            (h) =>
              h.date.startsWith(month) &&
              (!course ||
                s.enrollments.some(
                  (e) => e.id === h.id && e.course === course,
                )),
          )
          .reduce((n, h) => n + h.minutes, 0);
      return { month, minutes };
    }),
    max = Math.max(60, ...series.map((x) => x.minutes));
  return (
    <>
      <div className="learn-stats">
        <Stat
          label="Horas de capacitação"
          value={hours(hoursCount)}
          icon={<Clock />}
        />
        <Stat
          label="Taxa de conclusão"
          value={
            rows.length
              ? Math.round((completed.length / rows.length) * 100) + "%"
              : "—"
          }
          detail={`${completed.length} de ${rows.length} inscrições no período`}
          icon={<CheckCircle2 />}
        />
        <Stat
          label="Cursos publicados"
          value={
            s.courses.filter(
              (x) =>
                x.published &&
                x.state !== "Arquivado" &&
                (!course || x.id === course),
            ).length
          }
          icon={<BookOpen />}
        />
        <Stat
          label="Certificados emitidos"
          value={
            s.artifacts.filter(
              (a) =>
                ids.has(a.person) &&
                a.issuedAt.startsWith(period) &&
                a.mode === "Certificado de conclusão" &&
                (!course || a.course === course),
            ).length
          }
          icon={<GraduationCap />}
        />
        <Stat
          label="Profissionais em treinamento"
          value={
            new Set(
              rows.filter((e) => e.state !== "Concluído").map((e) => e.person),
            ).size
          }
          icon={<Target />}
        />
        <Stat
          label="Aprovações pendentes"
          value={
            s.courses.filter((x) => x.state === "Em aprovação").length +
            s.tracks.filter((t) => t.state === "Em aprovação").length +
            s.enrollments.filter(
              (e) => ids.has(e.person) && e.state === "Aguardando RH",
            ).length +
            s.externalRequests.filter(
              (r) => ids.has(r.person) && r.status === "Aguardando RH",
            ).length
          }
          icon={<FileCheck />}
        />
        <Stat
          label="Atribuições atrasadas"
          value={late.length}
          icon={<Clock />}
        />
      </div>
      <div className="learn-dashboard-pair">
        <section className="learn-panel">
          <h2>Evolução das horas de aprendizagem</h2>
          <div className="learn-hours-chart">
            {series.map((x) => (
              <div key={x.month}>
                <strong>{hours(x.minutes)}</strong>
                <div>
                  <span
                    style={{
                      height: Math.max(0, (x.minutes / max) * 100) + "%",
                    }}
                  />
                </div>
                <small>
                  {new Date(x.month + "-01T12:00:00Z").toLocaleDateString(
                    "pt-BR",
                    { month: "short" },
                  )}
                </small>
              </div>
            ))}
          </div>
          <p className="learn-caption">
            Horas de conclusões validadas · {period.slice(0, 4)}
          </p>
        </section>
        <section className="learn-panel">
          <h2>Conclusão por setor</h2>
          <div className="space-y-4 mt-4">
            {s.directory.sectors
              .filter((sec) => people.some((p) => p.sector === sec.id))
              .map((sec) => {
                const group = rows.filter(
                    (e) =>
                      people.find((p) => p.id === e.person)?.sector === sec.id,
                  ),
                  done = group.filter((e) => e.state === "Concluído").length;
                return (
                  <div key={sec.id}>
                    <div className="flex justify-between gap-2 text-sm">
                      <span>{sec.name}</span>
                      <strong>
                        {group.length
                          ? Math.round((done / group.length) * 100) + "%"
                          : "—"}
                      </strong>
                    </div>
                    <Meter
                      value={group.length ? (done / group.length) * 100 : 0}
                    />
                    <small className="text-xs text-muted-foreground">
                      {done} / {group.length} inscrições
                    </small>
                  </div>
                );
              })}
          </div>
        </section>
      </div>
      <div className="learn-dashboard-pair">
        <section className="learn-panel">
          <h2>Cursos com maior adesão</h2>
          {s.courses
            .map((x) => ({
              course: x,
              total: new Set(
                enroll.filter((e) => e.course === x.id).map((e) => e.person),
              ).size,
            }))
            .filter((x) => x.total)
            .sort((a, b) => b.total - a.total)
            .slice(0, 5)
            .map((x) => (
              <div className="learn-learning-row" key={x.course.id}>
                <span>{domain.courseData(x.course).title}</span>
                <strong>{x.total}</strong>
              </div>
            ))}
        </section>
        <section className="learn-panel">
          <h2>Participação nas trilhas</h2>
          {s.tracks
            .map((t) => ({
              track: t,
              count: s.trackJoins.filter(
                (j) => j.track === t.id && ids.has(j.person),
              ).length,
            }))
            .filter((x) => x.count)
            .map((x) => (
              <div className="learn-learning-row" key={x.track.id}>
                <span>{x.track.name}</span>
                <strong>{x.count}</strong>
              </div>
            ))}
        </section>
      </div>
      <details className="learn-detail">
        <summary>
          Como os indicadores são calculados
          <ChevronDown size={16} />
        </summary>
        <div className="text-sm space-y-2">
          <p>
            A conclusão considera as inscrições iniciadas ou concluídas no mês
            selecionado. O numerador inclui somente inscrições concluídas desse
            grupo.
          </p>
          <p>
            Horas e certificados usam a data da conclusão válida. Treinamentos
            externos entram nas horas após a aprovação do RH.
          </p>
          <p>
            Adesão conta profissionais únicos por curso. Atrasos consideram
            apenas atribuições com prazo vencido e ainda não concluídas.
          </p>
          <p>
            Os indicadores são demonstrativos e usam somente registros locais
            fictícios.
          </p>
        </div>
      </details>
    </>
  );
}
