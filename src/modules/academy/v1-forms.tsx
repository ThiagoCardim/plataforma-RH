"use client";
import { useState } from "react";
import { Plus, Trash2, Save, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  TextField as Field,
  AreaField as Area,
  Pick,
  Check,
  Upload,
  move,
} from "./components";
import {
  Upload as EvidenceUpload,
  FileControls,
} from "../people/components/document-file-controls";
import { uid, dateNow, admin, type Scope } from "../career/model";
import { Modal, IconButton } from "./v1-ui";
import * as core from "./model";
import {
  type V1State,
  type Assignment,
  type ExternalRequest,
  type BadgeRule,
  type Points,
  mayManage,
  ownLearner,
} from "./v1-model";
const choices = (xs: readonly string[]) => xs.map((id) => ({ id, name: id }));
export function TrackForm({
  initial,
  s,
  c,
  save,
  error,
  close,
}: {
  initial: core.Track;
  s: V1State;
  c: Scope;
  save: (t: core.Track) => void;
  error: string;
  close: () => void;
}) {
  const [t, set] = useState(() => structuredClone(initial));
  const patch = (p: Partial<core.Track>) => set({ ...t, ...p });
  return (
    <Modal title="Editor de trilha" close={close} compact>
      <form
        className="space-y-4 learn-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(t);
        }}
      >
        {error && (
          <p role="alert" className="learn-error">
            {error}
          </p>
        )}
        <div className="learn-fields">
          <Field
            label="Nome da trilha"
            required
            value={t.name}
            onChange={(name) => patch({ name })}
          />
          <Pick
            label="Tipo de trilha"
            value={t.type ?? "Técnica"}
            options={choices(
              admin(c)
                ? [
                    "Institucional",
                    "Técnica",
                    "Comportamental",
                    "Liderança",
                    "Onboarding",
                  ]
                : ["Técnica"],
            )}
            onChange={(type) => patch({ type })}
          />
          <Area
            label="Descrição"
            value={t.description}
            onChange={(description) => patch({ description })}
          />
          <Area
            label="Objetivo"
            value={t.objective}
            onChange={(objective) => patch({ objective })}
          />
          <Pick
            label="Formato"
            value={t.format ?? "Sequencial"}
            options={choices(["Sequencial", "Flexível"])}
            onChange={(v) => patch({ format: v as core.Track["format"] })}
          />
          <Pick
            label="Setor"
            value={t.sector}
            options={[
              ...(admin(c) ? [{ id: "", name: "Todos os setores" }] : []),
              ...s.directory.sectors
                .filter(
                  (x) =>
                    x.active && (admin(c) || x.id === ownLearner(s, c)?.sector),
                )
                .map((x) => ({ id: x.id, name: x.name })),
            ]}
            onChange={(sector) => patch({ sector })}
          />
          <Pick
            label="Cargo"
            value={t.role}
            options={[
              { id: "", name: "Todos os cargos" },
              ...s.directory.positions
                .filter((x) => x.active)
                .map((x) => ({ id: x.name, name: x.name })),
            ]}
            onChange={(role) => patch({ role })}
          />
          <Field
            label="Competências relacionadas"
            value={t.competency}
            onChange={(competency) => patch({ competency })}
          />
          <Field
            label="Prazo (opcional)"
            type="date"
            value={t.deadline ?? ""}
            onChange={(deadline) => patch({ deadline })}
          />
          <Field
            label="XP de conclusão"
            type="number"
            min="0"
            value={t.xp ?? s.points.track}
            onChange={(v) => patch({ xp: +v })}
          />
        </div>
        <fieldset className="flex gap-5 flex-wrap">
          <legend className="text-sm font-medium mb-2">Público elegível</legend>
          {["CLT", "Estágio", "PJ"].map((v) => (
            <Check
              key={v}
              label={v}
              checked={t.contracts.includes(v as "CLT")}
              onChange={(yes) =>
                patch({
                  contracts: yes
                    ? [...t.contracts, v as "CLT"]
                    : t.contracts.filter((x) => x !== v),
                })
              }
            />
          ))}
        </fieldset>
        <Check
          label="Trilha técnica opcional autorizada para PJ"
          checked={t.serviceOptional}
          onChange={(serviceOptional) => patch({ serviceOptional })}
        />
        <div className="learn-fields">
          <Check
            label="Emitir certificado final"
            checked={!!t.certificate}
            onChange={(certificate) => patch({ certificate })}
          />
          <Pick
            label="Selo de conclusão (opcional)"
            value={t.badgeId ?? ""}
            options={[
              { id: "", name: "Sem selo específico" },
              ...s.badges
                .filter((b) => b.active)
                .map((b) => ({ id: b.id, name: b.name })),
            ]}
            onChange={(badgeId) => patch({ badgeId })}
          />
        </div>
        <Upload
          label="Capa da trilha"
          accept="image/png,image/jpeg,image/webp"
          onFile={(f) =>
            patch({
              cover: {
                theme: t.cover?.theme ?? "ink",
                icon: "compass",
                image: f.url,
              },
            })
          }
        />
        <section className="learn-panel">
          <h3>Etapas da jornada</h3>
          {t.courseIds.map((id, index) => (
            <div key={id} className="learn-form-row">
              <span className="learn-number">{index + 1}</span>
              <span className="flex-1 text-sm">
                {s.courses.find((x) => x.id === id)?.published?.title ?? id}
              </span>
              <IconButton
                label="Subir etapa"
                disabled={!index}
                click={() => patch({ courseIds: move(t.courseIds, index, -1) })}
              >
                <ChevronUp size={15} />
              </IconButton>
              <IconButton
                label="Descer etapa"
                disabled={index === t.courseIds.length - 1}
                click={() => patch({ courseIds: move(t.courseIds, index, 1) })}
              >
                <ChevronDown size={15} />
              </IconButton>
              <IconButton
                label="Remover etapa"
                click={() =>
                  patch({ courseIds: t.courseIds.filter((x) => x !== id) })
                }
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          ))}
          <Pick
            label="Adicionar curso existente"
            value=""
            options={[
              { id: "", name: "Selecione no catálogo" },
              ...s.courses
                .filter(
                  (x) =>
                    x.published &&
                    x.state !== "Arquivado" &&
                    !t.courseIds.includes(x.id),
                )
                .map((x) => ({ id: x.id, name: x.published!.title })),
            ]}
            onChange={(id) => {
              if (id) patch({ courseIds: [...t.courseIds, id] });
            }}
          />
        </section>
        <Button type="submit">
          <Save size={15} />
          Salvar rascunho
        </Button>
      </form>
    </Modal>
  );
}
export function AssignmentForm({
  s,
  c,
  save,
  error,
  close,
}: {
  s: V1State;
  c: Scope;
  save: (a: Assignment) => void;
  error: string;
  close: () => void;
}) {
  const [kind, setKind] = useState<"course" | "track">("course"),
    [target, setTarget] = useState(""),
    [due, setDue] = useState(dateNow()),
    [people, setPeople] = useState<string[]>([]),
    [sector, setSector] = useState(""),
    [role, setRole] = useState("");
  const candidates = s.people.filter(
    (p) =>
      p.active !== false &&
      p.contract !== "PJ" &&
      mayManage(s, c, p) &&
      (!sector || p.sector === sector) &&
      (!role || p.role === role),
  );
  return (
    <Modal title="Atribuir treinamento obrigatório" close={close} compact>
      <form
        className="space-y-4 learn-form"
        onSubmit={(e) => {
          e.preventDefault();
          save({
            id: uid(),
            kind,
            target,
            people,
            due,
            by: c.name,
            createdAt: new Date().toISOString(),
            active: true,
          });
        }}
      >
        {error && (
          <p role="alert" className="learn-error">
            {error}
          </p>
        )}
        <div className="learn-fields">
          <Pick
            label="Tipo"
            value={kind}
            options={[
              { id: "course", name: "Curso" },
              { id: "track", name: "Trilha" },
            ]}
            onChange={(v) => {
              setKind(v as "course");
              setTarget("");
            }}
          />
          <Pick
            label="Treinamento"
            value={target}
            onChange={setTarget}
            options={[
              { id: "", name: "Selecione" },
              ...(kind === "course"
                ? s.courses
                    .filter((x) => x.published && x.state !== "Arquivado")
                    .map((x) => ({ id: x.id, name: x.published!.title }))
                : s.tracks
                    .filter((t) => t.state === "Publicada")
                    .map((t) => ({ id: t.id, name: t.name }))),
            ]}
          />
          <Field
            label="Prazo"
            required
            type="date"
            value={due}
            onChange={setDue}
          />
          <Pick
            label="Setor"
            value={sector}
            onChange={setSector}
            options={[
              { id: "", name: "Todos do meu escopo" },
              ...s.directory.sectors
                .filter((x) => x.active)
                .map((x) => ({ id: x.id, name: x.name })),
            ]}
          />
          <Pick
            label="Cargo"
            value={role}
            onChange={setRole}
            options={[
              { id: "", name: "Todos os cargos" },
              ...s.directory.positions
                .filter((x) => x.active)
                .map((x) => ({ id: x.name, name: x.name })),
            ]}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            setPeople([...new Set([...people, ...candidates.map((p) => p.id)])])
          }
        >
          Selecionar grupo elegível
        </Button>
        <div className="learn-choice-grid">
          {candidates.map((p) => (
            <Check
              key={p.id}
              label={p.name + " · " + p.contract}
              checked={people.includes(p.id)}
              onChange={(yes) =>
                setPeople(
                  yes ? [...people, p.id] : people.filter((id) => id !== p.id),
                )
              }
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          PJ participa de forma opcional e não recebe atribuições obrigatórias.
        </p>
        <Button type="submit">
          <Plus size={15} />
          Atribuir treinamento
        </Button>
      </form>
    </Modal>
  );
}
export function ExternalForm({
  initial,
  person,
  save,
  error,
  close,
}: {
  initial?: ExternalRequest;
  person: string;
  save: (r: ExternalRequest) => void;
  error: string;
  close: () => void;
}) {
  const [r, set] = useState<ExternalRequest>(
    () =>
      initial ?? {
        id: uid(),
        person,
        title: "",
        institution: "",
        description: "",
        minutes: 60,
        date: dateNow(),
        status: "Rascunho",
        points: 0,
        history: [],
      },
  );
  const patch = (p: Partial<ExternalRequest>) => set({ ...r, ...p });
  return (
    <Modal title="Registrar treinamento externo" close={close} compact>
      <form
        className="space-y-4 learn-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(r);
        }}
      >
        {error && (
          <p role="alert" className="learn-error">
            {error}
          </p>
        )}
        <div className="learn-fields">
          <Field
            label="Nome do treinamento"
            required
            value={r.title}
            onChange={(title) => patch({ title })}
          />
          <Field
            label="Instituição responsável"
            required
            value={r.institution}
            onChange={(institution) => patch({ institution })}
          />
          <Field
            label="Carga horária (minutos)"
            type="number"
            min="1"
            value={r.minutes}
            onChange={(v) => patch({ minutes: +v })}
          />
          <Field
            label="Data de conclusão"
            type="date"
            value={r.date}
            onChange={(date) => patch({ date })}
          />
        </div>
        <Area
          label="Descrição"
          value={r.description}
          onChange={(description) => patch({ description })}
        />
        <EvidenceUpload
          label="Anexar certificado ou comprovante"
          onFile={(file) => patch({ file })}
        />
        {r.file && (
          <div className="learn-form-row">
            <span className="flex-1 text-sm">{r.file.name}</span>
            <FileControls file={r.file} />
            <IconButton
              label="Remover comprovante"
              click={() => patch({ file: undefined })}
            >
              <Trash2 size={15} />
            </IconButton>
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          Horas e XP serão contabilizados após a aprovação do RH.
        </p>
        <Button type="submit">
          <Save size={15} />
          Enviar para análise
        </Button>
      </form>
    </Modal>
  );
}
export function EventForm({
  initial,
  s,
  save,
  error,
  close,
}: {
  initial?: core.Session;
  s: V1State;
  save: (v: core.Session) => void;
  error: string;
  close: () => void;
}) {
  const [v, set] = useState<core.Session>(
    () =>
      initial ?? {
        id: uid(),
        course: "",
        version: 1,
        title: "",
        description: "",
        instructor: "",
        schedule: {
          date: dateNow(),
          time: "14:00",
          duration: 60,
          format: "Online",
          location: "",
        },
        audience: {
          contracts: ["CLT", "Estágio"],
          sectors: [],
          people: [],
          serviceRelevant: false,
        },
        participants: [],
        present: [],
        closed: false,
        materials: [],
        events: [],
        reminders: true,
      },
  );
  const patch = (p: Partial<core.Session>) => set({ ...v, ...p });
  return (
    <Modal title="Agenda de treinamento" close={close} compact>
      <form
        className="space-y-4 learn-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(v);
        }}
      >
        {error && (
          <p role="alert" className="learn-error">
            {error}
          </p>
        )}
        <div className="learn-fields">
          <Field
            label="Título"
            required
            value={v.title}
            onChange={(title) => patch({ title })}
          />
          <Field
            label="Instrutor"
            required
            value={v.instructor}
            onChange={(instructor) => patch({ instructor })}
          />
          <Field
            label="Data"
            type="date"
            value={v.schedule.date}
            onChange={(date) => patch({ schedule: { ...v.schedule, date } })}
          />
          <Field
            label="Horário de Brasília"
            type="time"
            value={v.schedule.time}
            onChange={(time) => patch({ schedule: { ...v.schedule, time } })}
          />
          <Field
            label="Duração (minutos)"
            type="number"
            min="1"
            value={v.schedule.duration}
            onChange={(n) =>
              patch({ schedule: { ...v.schedule, duration: +n } })
            }
          />
          <Pick
            label="Modalidade"
            value={v.schedule.format}
            onChange={(n) =>
              patch({ schedule: { ...v.schedule, format: n as "Online" } })
            }
            options={choices(["Online", "Presencial"])}
          />
        </div>
        <Area
          label="Descrição"
          value={v.description ?? ""}
          onChange={(description) => patch({ description })}
        />
        <Field
          label="Local ou link de acesso"
          required
          value={v.schedule.location}
          onChange={(location) =>
            patch({ schedule: { ...v.schedule, location } })
          }
        />
        <fieldset className="flex gap-4 flex-wrap">
          <legend className="text-sm mb-2">Público elegível</legend>
          {["CLT", "Estágio", "PJ"].map((a) => (
            <Check
              key={a}
              label={a}
              checked={v.audience.contracts.includes(a as "CLT")}
              onChange={(yes) =>
                patch({
                  audience: {
                    ...v.audience,
                    contracts: yes
                      ? [...v.audience.contracts, a as "CLT"]
                      : v.audience.contracts.filter((x) => x !== a),
                    serviceRelevant:
                      yes && a === "PJ" ? true : v.audience.serviceRelevant,
                  },
                })
              }
            />
          ))}
        </fieldset>
        <Pick
          label="Setor"
          value={v.audience.sectors[0] ?? ""}
          onChange={(id) =>
            patch({ audience: { ...v.audience, sectors: id ? [id] : [] } })
          }
          options={[
            { id: "", name: "Todos os setores" },
            ...s.directory.sectors
              .filter((x) => x.active)
              .map((x) => ({ id: x.id, name: x.name })),
          ]}
        />
        <Check
          label="Obrigatório para o público CLT e estágio elegível"
          checked={v.required ?? false}
          onChange={(required) => patch({ required })}
        />
        <Check
          label="Preparar lembretes internos"
          checked={v.reminders ?? true}
          onChange={(reminders) => patch({ reminders })}
        />
        <EvidenceUpload
          label="Anexar material complementar"
          onFile={(file) =>
            patch({
              materials: [
                ...v.materials,
                { id: uid(), kind: "Arquivo", text: file.name, file },
              ],
            })
          }
        />
        {v.materials.map((b, i) => (
          <div key={b.id} className="learn-form-row">
            <span className="flex-1 text-sm">{b.file?.name ?? b.text}</span>
            {b.file && <FileControls file={b.file} />}
            <IconButton
              label="Remover material"
              click={() =>
                patch({ materials: v.materials.filter((_, j) => j !== i) })
              }
            >
              <Trash2 size={14} />
            </IconButton>
          </div>
        ))}
        <Button type="submit">
          <Save size={15} />
          Salvar evento
        </Button>
      </form>
    </Modal>
  );
}
export function BadgeForm({
  initial,
  save,
  error,
  close,
}: {
  initial: BadgeRule;
  save: (b: BadgeRule) => void;
  error: string;
  close: () => void;
}) {
  const [b, set] = useState(initial);
  const patch = (p: Partial<BadgeRule>) => set({ ...b, ...p });
  return (
    <Modal title="Personalizar selo" close={close} compact>
      <form
        className="space-y-4 learn-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(b);
        }}
      >
        {error && (
          <p role="alert" className="learn-error">
            {error}
          </p>
        )}
        <div className="learn-fields">
          <Field
            label="Nome do selo"
            required
            value={b.name}
            onChange={(name) => patch({ name })}
          />
          <Pick
            label="Critério de desbloqueio"
            value={b.criterion}
            onChange={(criterion) =>
              patch({ criterion: criterion as BadgeRule["criterion"] })
            }
            options={[
              { id: "courses", name: "Cursos concluídos" },
              { id: "hours", name: "Horas de aprendizagem" },
              { id: "practical", name: "Atividades práticas validadas" },
              { id: "tracks", name: "Trilhas técnicas concluídas" },
              { id: "perfect", name: "Avaliações com 100%" },
            ]}
          />
          <Field
            label="Quantidade necessária"
            type="number"
            min="1"
            value={b.target}
            onChange={(v) => patch({ target: +v })}
          />
          <Pick
            label="Identidade visual"
            value={b.theme}
            options={choices([
              "copper",
              "orange",
              "jade",
              "ink",
              "sand",
              "gold",
            ])}
            onChange={(theme) => patch({ theme })}
          />
          <Pick
            label="Símbolo"
            value={b.symbol}
            options={choices([
              "step",
              "book",
              "tool",
              "star",
              "mountain",
              "sun",
            ])}
            onChange={(symbol) => patch({ symbol })}
          />
          <Check
            label="Selo ativo"
            checked={b.active}
            onChange={(active) => patch({ active })}
          />
        </div>
        <Area
          label="Descrição"
          value={b.description}
          onChange={(description) => patch({ description })}
        />
        <EvidenceUpload
          label="Adicionar arte personalizada"
          onFile={(image) => patch({ image })}
        />
        {b.image && (
          <div className="learn-form-row">
            <span className="flex-1 text-sm">{b.image.name}</span>
            <IconButton
              label="Remover arte"
              click={() => patch({ image: undefined })}
            >
              <Trash2 size={14} />
            </IconButton>
          </div>
        )}
        <Button type="submit">
          <Save size={15} />
          Salvar selo
        </Button>
      </form>
    </Modal>
  );
}
export function PointsForm({
  initial,
  save,
  error,
  close,
}: {
  initial: Points;
  save: (p: Points) => void;
  error: string;
  close: () => void;
}) {
  const [p, set] = useState(initial);
  const labels = {
    lesson: "Concluir aula",
    course: "Concluir curso",
    assessment: "Aprovação em avaliação",
    perfect: "Avaliação com 100%",
    practical: "Atividade prática validada",
    live: "Treinamento coletivo validado",
    track: "Concluir trilha",
    external: "Treinamento externo aprovado",
  };
  return (
    <Modal title="Pontuações da Academy" close={close} compact>
      <form
        className="space-y-4 learn-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(p);
        }}
      >
        {error && (
          <p role="alert" className="learn-error">
            {error}
          </p>
        )}
        <div className="learn-fields">
          {Object.entries(p).map(([key, value]) => (
            <Field
              key={key}
              label={labels[key as keyof Points] + " (XP)"}
              type="number"
              min="0"
              value={value}
              onChange={(v) => set({ ...p, [key]: +v })}
            />
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          As mudanças valem para novas conquistas. O histórico de XP é
          preservado.
        </p>
        <Button type="submit">
          <Save size={15} />
          Salvar pontuações
        </Button>
      </form>
    </Modal>
  );
}
