/* eslint-disable @next/next/no-img-element -- Authorized browser-local media and illustrative fixtures; no public uploads. */
"use client";
import { useEffect, useState, useId, type ReactNode } from "react";
import {
  Heart,
  Users,
  Sparkles,
  Compass,
  Lightbulb,
  Leaf,
  Star,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Play,
  Bookmark,
  MessageCircle,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Disclosure } from "@/components/ui/disclosure";
import { Modal } from "../onboarding/components";
import { Portrait } from "../performance/ceremony";
import type { Attachment } from "../documents/model";
import type { Scope } from "../career/model";
import {
  type Hub,
  type Media,
  type Submission,
  type Payload,
  type Person,
  type Banner,
  actor,
  dateLabel,
  visiblePayload,
  react,
  bookmark,
  comment,
} from "./hub-model";
export type Act = (fn: (s: Hub) => Hub, message?: string) => Promise<boolean>;
export const symbols = {
  Heart,
  Users,
  Sparkles,
  Compass,
  Lightbulb,
  Leaf,
  Star,
};
export function Symbol({ name, size = 24 }: { name: string; size?: number }) {
  const Icon = symbols[name as keyof typeof symbols] ?? Heart;
  return <Icon size={size} strokeWidth={1.5} aria-hidden />;
}
export function Photo({
  p,
  className = "",
}: {
  p?: Pick<Person, "photo" | "name">;
  className?: string;
}) {
  return p ? (
    <Portrait
      photo={p.photo ?? ""}
      name={p.name}
      className={`culture-avatar aspect-square ${className}`}
    />
  ) : (
    <span className={`culture-avatar culture-avatar-empty ${className}`}>
      <Users size={20} />
    </span>
  );
}
export function MediaView({
  file,
  className = "",
}: {
  file?: Attachment;
  className?: string;
}) {
  if (!file)
    return (
      <div className={`culture-media-empty ${className}`}>
        <ImageIcon aria-hidden />
        <span>Um novo registro para a nossa história</span>
      </div>
    );
  return file.type.startsWith("video/") ? (
    <video
      className={`culture-image ${className}`}
      controls
      preload="metadata"
      src={file.url}
    />
  ) : (
    <img
      className={`culture-image ${className}`}
      src={file.url}
      alt={file.name}
    />
  );
}
export function Status({ value }: { value: string }) {
  return (
    <span
      className={`culture-status ${/publicad/i.test(value) ? "published" : /Ajust|aprova/.test(value) ? "pending" : /Rejeitado|Arquivado/.test(value) ? "muted" : ""}`}
    >
      {value}
    </span>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="culture-empty">
      <Sparkles size={25} />
      <p>{children}</p>
    </div>
  );
}
export function IconAction({
  label,
  click,
  children,
  disabled = false,
}: {
  label: string;
  click: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <span className="culture-icon-action">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={label}
        aria-describedby={id}
        disabled={disabled}
        onClick={click}
      >
        {children}
      </Button>
      <span id={id} role="tooltip">
        {label}
      </span>
    </span>
  );
}
export function Menu({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Disclosure className="culture-menu">
      <summary aria-label={label} title={label}>
        •••
      </summary>
      <div>{children}</div>
    </Disclosure>
  );
}
export function Intro({
  banner,
  people = [],
  small = false,
}: {
  banner?: Banner;
  people?: Person[];
  small?: boolean;
}) {
  if (!banner) return null;
  return (
    <section
      className={`culture-intro ${small ? "small" : ""} ${banner.image ? "has-image" : ""}`}
    >
      {banner.image && (
        <MediaView file={banner.image} className="culture-intro-bg" />
      )}
      <div className="culture-intro-shade" />
      <div className="culture-orbit" aria-hidden />
      <div className="culture-intro-copy">
        <span className="culture-kicker">{banner.kicker}</span>
        <h2>{banner.title}</h2>
        <p>{banner.body}</p>
        <span className="culture-intro-caption">
          {banner.demo ? "Conteúdo demonstrativo" : "YOUCON · NOSSA CULTURA"}
        </span>
      </div>
      {!!people.length && (
        <div
          className="culture-faces"
          aria-label="Profissionais fictícios da Base Central"
        >
          {people.slice(0, 3).map((p, i) => (
            <div key={p.id} className={`culture-face face-${i}`}>
              <Photo p={p} />
              <span>{p.name.split(" ")[0]}</span>
            </div>
          ))}
          <span className="culture-faces-caption">
            Diferentes histórias. Uma conexão.
          </span>
        </div>
      )}
    </section>
  );
}
export function Editorial({
  m,
  index = 0,
  click,
}: {
  m: Media;
  index?: number;
  click?: () => void;
}) {
  return (
    <article className={`culture-editorial editorial-${index % 3}`}>
      <div>
        <span className="culture-kicker">
          {String(index + 1).padStart(2, "0")} / NOSSA ESSÊNCIA
        </span>
        <h3>{m.title}</h3>
        <p>{m.body}</p>
        {m.demo && <small>Conteúdo demonstrativo</small>}
        {click && (
          <Button variant="ghost" onClick={click}>
            Viver na prática <ArrowUpRight size={16} />
          </Button>
        )}
      </div>
      {m.image && <MediaView file={m.image} />}{" "}
      {m.video && <MediaView file={m.video} />}
    </article>
  );
}
export function PostCard({
  post,
  payload,
  s,
  c,
  open,
  act,
}: {
  post: Submission;
  payload: Payload;
  s: Hub;
  c: Scope;
  open: () => void;
  act: Act;
}) {
  const from = s.people.find((x) => x.user === post.author),
    to = s.people.find((x) => x.id === payload.recipient),
    r = s.reactions.find((x) => x.target === post.id);
  const saved = s.saved.find((x) => x.user === c.user)?.ids.includes(post.id);
  return (
    <article
      className={`culture-post ${post.kind === "Reconhecimento" ? "recognition" : ""}`}
    >
      <header>
        <Photo p={from} />
        <div>
          <strong>{from?.name ?? "Profissional"}</strong>
          <span>
            {post.kind === "Reconhecimento"
              ? "reconheceu uma atitude"
              : payload.category}{" "}
            · {dateLabel(post.publishedAt ?? post.createdAt)}
          </span>
        </div>
        {post.demo && <span className="culture-demo-tag">Exemplo</span>}
      </header>
      {post.kind === "Reconhecimento" ? (
        <div className="culture-recipient">
          <Photo p={to} />
          <div>
            <span>UMA ATITUDE QUE INSPIRA</span>
            <h3>{to?.name ?? "Profissional"}</h3>
            <b>
              {s.values.find((v) => v.id === payload.value)?.title ??
                payload.category}
            </b>
          </div>
          <Heart size={32} strokeWidth={1} />
        </div>
      ) : (
        payload.files[0] && (
          <button
            className="culture-post-cover"
            onClick={open}
            aria-label={`Abrir ${payload.title}`}
          >
            {payload.files[0].type.startsWith("video/") ? (
              <div className="culture-video-poster">
                <Play size={40} />
                <span>Vídeo cultural</span>
              </div>
            ) : (
              <MediaView file={payload.files[0]} />
            )}
          </button>
        )
      )}
      <button className="culture-post-copy" onClick={open}>
        <h3>{payload.title}</h3>
        <p>{payload.body}</p>
      </button>
      <footer>
        <button
          aria-pressed={!!r?.users.includes(c.user)}
          onClick={() =>
            void act((x) => react(x, c, post.id), "Reação atualizada.")
          }
        >
          <Heart
            size={17}
            fill={r?.users.includes(c.user) ? "currentColor" : "none"}
          />
          {r?.count ?? r?.users.length ?? 0}
          <span className="sr-only">reações</span>
        </button>
        <button onClick={open}>
          <MessageCircle size={17} />
          {s.comments.filter((x) => x.target === post.id && !x.hidden).length}
          <span className="sr-only">comentários</span>
        </button>
        <button
          className="culture-save"
          aria-label={saved ? "Remover dos salvos" : "Salvar publicação"}
          title={saved ? "Remover dos salvos" : "Salvar publicação"}
          aria-pressed={!!saved}
          onClick={() =>
            void act(
              (x) => bookmark(x, c, post.id),
              saved ? "Removida dos salvos." : "Publicação salva.",
            )
          }
        >
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </footer>
    </article>
  );
}
export function PostDetail({
  id,
  s,
  c,
  act,
  close,
  error,
}: {
  id: string;
  s: Hub;
  c: Scope;
  act: Act;
  close: () => void;
  error: string;
}) {
  const [text, setText] = useState("");
  const post = s.posts.find((x) => x.id === id);
  if (!post) return null;
  const p = visiblePayload(s, c, post);
  if (!p) return null;
  const author = s.people.find((x) => x.user === post.author);
  return (
    <Modal title="Uma história que nos conecta" close={close} compact>
      <article className="culture-detail">
        <header>
          <Photo p={author} />
          <div>
            <h3>{author?.name ?? "Profissional"}</h3>
            <span>
              {dateLabel(post.publishedAt ?? post.createdAt)} · {p.category}
            </span>
          </div>
        </header>
        <h2>{p.title}</h2>
        {post.kind === "Reconhecimento" && (
          <div className="culture-recipient">
            <Photo p={s.people.find((x) => x.id === p.recipient)} />
            <strong>{s.people.find((x) => x.id === p.recipient)?.name}</strong>
          </div>
        )}
        <p>{p.body}</p>
        {p.files.map((f) => (
          <MediaView key={f.id} file={f} />
        ))}
        <h3>Conexões e comentários</h3>
        {s.comments
          .filter((x) => x.target === id && !x.hidden)
          .map((x) => (
            <div className="culture-comment" key={x.id}>
              <Photo p={s.people.find((p) => p.user === x.author)} />
              <div>
                <strong>
                  {s.people.find((p) => p.user === x.author)?.name ??
                    "Profissional"}
                </strong>
                <p>{x.text}</p>
                <small>{dateLabel(x.at)}</small>
              </div>
            </div>
          ))}
        <form
          className="culture-comment-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await act((x) => comment(x, c, id, text), "Comentário publicado.")
            )
              setText("");
          }}
        >
          <Photo p={actor(s, c)} />
          <Input
            aria-label="Seu comentário"
            placeholder="Compartilhe uma palavra…"
            value={text}
            required
            onChange={(e) => setText(e.target.value)}
          />
          <Button
            type="submit"
            aria-label="Publicar comentário"
            title="Publicar comentário"
          >
            <Send size={17} />
          </Button>
        </form>
        {error && <p role="alert">{error}</p>}
      </article>
    </Modal>
  );
}
export function Lightbox({
  files,
  index,
  setIndex,
  close,
}: {
  files: Attachment[];
  index: number;
  setIndex: (n: number) => void;
  close: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((index + 1) % files.length);
      if (e.key === "ArrowLeft")
        setIndex((index + files.length - 1) % files.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [files.length, index, setIndex]);
  return (
    <Modal
      title={`Memórias · ${index + 1} de ${files.length}`}
      close={close}
      wide
      compact
    >
      <div className="culture-lightbox">
        <MediaView file={files[index]} />
        <div>
          <Button
            variant="outline"
            onClick={() => setIndex((index + files.length - 1) % files.length)}
          >
            <ChevronLeft size={16} />
            Anterior
          </Button>
          <p>{files[index].name}</p>
          <Button
            variant="outline"
            onClick={() => setIndex((index + 1) % files.length)}
          >
            Próxima
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
