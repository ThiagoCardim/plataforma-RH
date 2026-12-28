"use client";
import { useState } from "react";
import { Trash2, ArrowUp, Send, Save, Eye, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "../onboarding/components";
import {
  TextField as Field,
  AreaField as Area,
  Pick,
  Check as Checkbox,
  Upload,
} from "../academy/components";
import type { Attachment } from "../documents/model";
import { uid, admin, type Scope, type Contract } from "../career/model";
import {
  type Hub,
  type Audience,
  type Institution,
  type Collection,
  type Value,
  type Event,
  type Milestone,
  type Album,
  type Submission,
  type Payload,
  type Status,
  blank,
  everyone,
  saveInstitution,
  saveSubmission,
  decide,
} from "./hub-model";
import {
  type Act,
  MediaView,
  IconAction,
  symbols,
  Status as State,
} from "./hub-components";
export function AudienceField({
  value,
  change,
  s,
}: {
  value: Audience;
  change: (a: Audience) => void;
  s: Hub;
}) {
  return (
    <fieldset className="culture-audience">
      <legend>Público elegível</legend>
      <div>
        {(["CLT", "Estágio", "PJ"] as Contract[]).map((t) => (
          <Checkbox
            key={t}
            label={t === "PJ" ? "PJ · participação voluntária" : t}
            checked={value.contracts.includes(t)}
            onChange={(v) =>
              change({
                ...value,
                contracts: v
                  ? [...value.contracts, t]
                  : value.contracts.filter((x) => x !== t),
              })
            }
          />
        ))}
      </div>
      <details>
        <summary>
          Restringir por setor{" "}
          {value.sectors.length ? `(${value.sectors.length})` : ""}
        </summary>
        <div>
          {[...new Set([...s.sectors, ...value.sectors])].map((t) => (
            <Checkbox
              key={t}
              label={t}
              checked={value.sectors.includes(t)}
              onChange={(v) =>
                change({
                  ...value,
                  sectors: v
                    ? [...value.sectors, t]
                    : value.sectors.filter((x) => x !== t),
                })
              }
            />
          ))}
        </div>
      </details>
    </fieldset>
  );
}
export function MediaField({
  label,
  value,
  change,
  video = false,
}: {
  label: string;
  value?: Attachment;
  change: (v?: Attachment) => void;
  video?: boolean;
}) {
  return (
    <div className="culture-media-field">
      <Upload
        label={label}
        accept={
          video
            ? "video/mp4,video/webm"
            : "image/png,image/jpeg,image/webp,image/gif"
        }
        limit={25}
        onFile={change}
      />
      {value && (
        <div>
          <span>{value.name}</span>
          <IconAction
            label={`Remover ${label.toLowerCase()}`}
            click={() => change(undefined)}
          >
            <Trash2 size={15} />
          </IconAction>
        </div>
      )}
    </div>
  );
}
function Files({
  files,
  change,
}: {
  files: Attachment[];
  change: (f: Attachment[]) => void;
}) {
  return (
    <div className="culture-files">
      <Upload
        label="Adicionar imagem ou vídeo"
        accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
        limit={25}
        onFile={(f) => change([...files, f])}
      />
      {files.map((f, i) => (
        <div key={f.id}>
          <span>{f.name}</span>
          <IconAction
            label={`Mover ${f.name} para cima`}
            disabled={!i}
            click={() => {
              const v = [...files];
              [v[i - 1], v[i]] = [v[i], v[i - 1]];
              change(v);
            }}
          >
            <ArrowUp size={15} />
          </IconAction>
          <IconAction
            label={`Remover ${f.name}`}
            click={() => change(files.filter((x) => x.id !== f.id))}
          >
            <Trash2 size={15} />
          </IconAction>
        </div>
      ))}
    </div>
  );
}
const list = (s: string) => s.split("\n");
export function InstitutionForm({
  collection,
  initial,
  s,
  c,
  act,
  error,
  close,
}: {
  collection: Collection;
  initial?: Institution;
  s: Hub;
  c: Scope;
  act: Act;
  error: string;
  close: () => void;
}) {
  const [value, set] = useState<Institution>(() =>
      structuredClone(initial ?? blank(collection)),
    ),
    [busy, setBusy] = useState(false);
  const patch = (p: Partial<Institution>) => set({ ...value, ...p });
  const v = value as Value,
    e = value as Event,
    m = value as Milestone,
    a = value as Album;
  return (
    <Modal
      title={`${initial ? "Editar" : "Cadastrar"} ${{ banners: "banner", identity: "conteúdo institucional", values: "valor cultural", phrases: "frase institucional", events: "evento", milestones: "acontecimento", albums: "álbum" }[collection]}`}
      close={close}
      compact
    >
      <form
        className="culture-form"
        onSubmit={async (ev) => {
          ev.preventDefault();
          setBusy(true);
          try {
            if (await act((x) => saveInstitution(x, c, collection, value)))
              close();
          } finally {
            setBusy(false);
          }
        }}
      >
        {error && (
          <p className="culture-error" role="alert">
            {error}
          </p>
        )}
        <Field
          label={collection === "phrases" ? "Frase" : "Título"}
          value={value.title}
          required
          onChange={(title) => patch({ title })}
        />
        {collection === "banners" && (
          <Field
            label="Chamada do banner"
            value={(value as { kicker: string }).kicker}
            required
            onChange={(kicker) => patch({ kicker })}
          />
        )}
        <Area
          label={collection === "phrases" ? "Contexto ou autoria" : "Descrição"}
          value={value.body}
          onChange={(body) => patch({ body })}
        />
        {collection !== "phrases" && (
          <div className="culture-form-grid">
            <MediaField
              label="Imagem de capa"
              value={value.image}
              change={(image) => patch({ image })}
            />
            {!["phrases", "banners", "albums"].includes(collection) && (
              <MediaField
                label="Vídeo complementar"
                value={value.video}
                video
                change={(video) => patch({ video })}
              />
            )}
          </div>
        )}
        {collection === "values" && (
          <>
            <Pick
              label="Símbolo do valor"
              value={v.symbol}
              onChange={(symbol) => patch({ symbol })}
              options={Object.keys(symbols).map((id, i) => ({
                id,
                name: [
                  "Conexão",
                  "Colaboração",
                  "Excelência",
                  "Direção",
                  "Iniciativa",
                  "Cuidado",
                  "Inspiração",
                ][i],
              }))}
            />
            <div className="culture-form-grid">
              <Area
                label="Comportamentos esperados · um por linha"
                value={v.positive.join("\n")}
                onChange={(t) => patch({ positive: list(t) })}
              />
              <Area
                label="Comportamentos incompatíveis · um por linha"
                value={v.incompatible.join("\n")}
                onChange={(t) => patch({ incompatible: list(t) })}
              />
            </div>
            <Area
              label="Exemplos reais · um por linha"
              value={v.examples.join("\n")}
              onChange={(t) => patch({ examples: list(t) })}
            />
          </>
        )}
        {(collection === "events" ||
          collection === "milestones" ||
          collection === "albums") && (
          <div className="culture-form-grid">
            <Field
              label={collection === "milestones" ? "Data ou ano" : "Data"}
              type={collection === "milestones" ? "text" : "date"}
              required
              value={(value as Event | Milestone | Album).date}
              onChange={(date) => patch({ date })}
            />
            {collection === "events" ? (
              <Field
                label="Horário"
                type="time"
                value={e.time}
                required
                onChange={(time) => patch({ time })}
              />
            ) : collection === "milestones" ? (
              <Field
                label="Categoria do acontecimento"
                value={m.category}
                onChange={(category) => patch({ category })}
              />
            ) : (
              <Pick
                label="Evento relacionado"
                value={a.event ?? ""}
                onChange={(event) => patch({ event: event || undefined })}
                options={[
                  { id: "", name: "Sem evento relacionado" },
                  ...s.events.map((x) => ({ id: x.id, name: x.title })),
                ]}
              />
            )}
          </div>
        )}
        {collection === "events" && (
          <>
            <div className="culture-form-grid">
              <Field
                label="Local ou link HTTPS"
                required
                value={e.location}
                onChange={(location) => patch({ location })}
              />
              <Field
                label="Categoria do evento"
                value={e.category}
                onChange={(category) => patch({ category })}
              />
            </div>
            <Area
              label="Informações complementares"
              value={e.extra}
              onChange={(extra) => patch({ extra })}
            />
          </>
        )}
        {(collection === "milestones" || collection === "albums") && (
          <div>
            <Upload
              label="Adicionar fotografia à galeria"
              accept="image/png,image/jpeg,image/webp,image/gif"
              limit={25}
              onFile={(f) => patch({ photos: [...(m.photos ?? []), f] })}
            />
            <div className="culture-photo-editor">
              {m.photos.map((f, i) => (
                <div key={f.id}>
                  <MediaView file={f} />
                  <IconAction
                    label={`Mover fotografia ${i + 1} para cima`}
                    disabled={!i}
                    click={() => {
                      const photos = [...m.photos];
                      [photos[i - 1], photos[i]] = [photos[i], photos[i - 1]];
                      patch({ photos });
                    }}
                  >
                    <ArrowUp size={15} />
                  </IconAction>
                  <IconAction
                    label={`Remover fotografia ${i + 1}`}
                    click={() =>
                      patch({ photos: m.photos.filter((x) => x.id !== f.id) })
                    }
                  >
                    <Trash2 size={15} />
                  </IconAction>
                </div>
              ))}
            </div>
          </div>
        )}
        <AudienceField
          value={value.audience}
          change={(audience) => patch({ audience })}
          s={s}
        />
        <Checkbox
          label="Identificar como conteúdo demonstrativo"
          checked={value.demo}
          onChange={(demo) => patch({ demo })}
        />
        <footer>
          <Button variant="outline" type="button" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" disabled={busy}>
            <Save size={16} />
            {busy ? "Salvando…" : "Salvar conteúdo"}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
export function SubmissionForm({
  initial,
  kind = "Publicação",
  valueId,
  s,
  c,
  act,
  error,
  close,
}: {
  initial?: Submission;
  kind?: Submission["kind"];
  valueId?: string;
  s: Hub;
  c: Scope;
  act: Act;
  error: string;
  close: () => void;
}) {
  const [id] = useState(() => initial?.id ?? uid()),
    [p, set] = useState<Payload>(() =>
      structuredClone(
        initial?.draft ?? {
          title: "",
          body: "",
          category:
            kind === "Reconhecimento"
              ? "Reconhecimento"
              : "Experiências profissionais",
          value: valueId,
          files: [],
          audience: everyone(),
          onWall: true,
        },
      ),
    ),
    [preview, setPreview] = useState(false),
    [busy, setBusy] = useState(false);
  const patch = (part: Partial<Payload>) => set({ ...p, ...part });
  const k = initial?.kind ?? kind;
  async function save(action: "draft" | "send" | "publish") {
    setBusy(true);
    try {
      if (
        await act(
          (x) => saveSubmission(x, c, { id, kind: k, draft: p }, action),
          action === "draft"
            ? "Rascunho salvo."
            : action === "publish"
              ? "Conteúdo publicado."
              : "Enviado para aprovação.",
        )
      )
        close();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={
        initial
          ? "Editar meu envio"
          : k === "Reconhecimento"
            ? "Reconhecer uma atitude"
            : k === "Experiência"
              ? "Compartilhar uma experiência"
              : "Nova publicação cultural"
      }
      close={close}
      compact
    >
      <form
        className="culture-form"
        onSubmit={(e) => {
          e.preventDefault();
          void save(admin(c) ? "publish" : "send");
        }}
      >
        {error && (
          <p role="alert" className="culture-error">
            {error}
          </p>
        )}
        {k === "Reconhecimento" && (
          <Pick
            label="Profissional reconhecido"
            value={p.recipient ?? ""}
            onChange={(recipient) => patch({ recipient })}
            options={[
              { id: "", name: "Selecionar profissional da Base Central" },
              ...s.people
                .filter((x) => x.active)
                .map((x) => ({ id: x.id, name: `${x.name} · ${x.sector}` })),
            ]}
          />
        )}
        {k !== "Publicação" ? (
          <Pick
            label="Valor cultural relacionado"
            value={p.value ?? ""}
            onChange={(value) =>
              patch({
                value,
                category:
                  s.values.find((x) => x.id === value)?.title ??
                  "Reconhecimento",
              })
            }
            options={[
              { id: "", name: "Selecionar valor cultural" },
              ...s.values
                .filter((x) => !x.archived)
                .map((x) => ({ id: x.id, name: x.title })),
            ]}
          />
        ) : (
          <Pick
            label="Categoria"
            value={p.category}
            onChange={(category) => patch({ category })}
            options={[
              "Experiências profissionais",
              "Boas práticas",
              "Conquistas coletivas",
              "Momentos da equipe",
              "Registros fotográficos",
              "Ações culturais",
              "Conteúdos institucionais",
            ].map((id) => ({ id, name: id }))}
          />
        )}
        <Field
          label="Título"
          value={p.title}
          required
          onChange={(title) => patch({ title })}
        />
        <Area
          label={
            k === "Reconhecimento"
              ? "Atitude que motivou o reconhecimento"
              : "Mensagem"
          }
          value={p.body}
          onChange={(body) => patch({ body })}
        />
        <Files files={p.files} change={(files) => patch({ files })} />
        {admin(c) && (
          <AudienceField
            value={p.audience}
            change={(audience) => patch({ audience })}
            s={s}
          />
        )}
        {k === "Experiência" && (
          <Checkbox
            label="Exibir também no mural cultural após aprovação"
            checked={p.onWall}
            onChange={(onWall) => patch({ onWall })}
          />
        )}
        <button
          type="button"
          className="culture-text-action"
          onClick={() => setPreview(!preview)}
        >
          <Eye size={16} />
          {preview ? "Fechar prévia" : "Pré-visualizar"}
        </button>
        {preview && (
          <section className="culture-preview">
            <span>{p.category}</span>
            <h3>{p.title || "Título da publicação"}</h3>
            <p>{p.body || "Sua mensagem aparecerá aqui."}</p>
            {p.files.map((f) => (
              <MediaView key={f.id} file={f} />
            ))}
          </section>
        )}
        <footer>
          <Button
            variant="outline"
            type="button"
            disabled={busy}
            onClick={() => void save("draft")}
          >
            <Save size={16} />
            Salvar rascunho
          </Button>
          <Button type="submit" disabled={busy}>
            <Send size={16} />
            {admin(c) ? "Publicar conteúdo" : "Enviar para aprovação"}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
export function DecisionForm({
  p,
  c,
  act,
  error,
  close,
}: {
  p: Submission;
  c: Scope;
  act: Act;
  error: string;
  close: () => void;
}) {
  const [decision, setDecision] = useState<Status>("Aprovado e publicado"),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Modal title="Analisar envio cultural" close={close} compact>
      <div className="culture-form">
        <State value={p.status} />
        <h3>{p.draft.title}</h3>
        <p className="culture-prose">{p.draft.body}</p>
        {p.draft.files.map((f) => (
          <MediaView key={f.id} file={f} />
        ))}
        <form
          className="culture-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              if (
                await act(
                  (x) => decide(x, c, p.id, decision, note),
                  "Decisão registrada.",
                )
              )
                close();
            } finally {
              setBusy(false);
            }
          }}
        >
          {error && (
            <p role="alert" className="culture-error">
              {error}
            </p>
          )}
          <Pick
            label="Decisão"
            value={decision}
            onChange={(v) => setDecision(v as Status)}
            options={[
              "Aprovado e publicado",
              "Ajustes solicitados",
              "Rejeitado",
            ].map((id) => ({ id, name: id }))}
          />
          <Area
            label="Justificativa e orientações"
            value={note}
            onChange={setNote}
          />
          <footer>
            <Button type="submit" disabled={busy}>
              <Check size={16} />
              Registrar decisão
            </Button>
          </footer>
        </form>
      </div>
    </Modal>
  );
}
