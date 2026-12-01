"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  Plus,
  X,
  Settings2,
  Check,
  Trophy,
  Megaphone,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { navigationIcons } from "../navigation/icons";
import { Portrait } from "../performance/ceremony";
import { useLocalDemo } from "../local-demo/use-local-demo";
import { personalName } from "@/lib/presentation/display-name";
import {
  type HomeAccess,
  type Shortcut,
  type HomeHighlight,
  type HomePreferences,
  defaultShortcuts,
  sanitizePreferences,
  demoHighlights,
  demoNews,
} from "./model";
function HomeDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(95vw,680px)] overflow-y-auto rounded-2xl border bg-card p-0 shadow-xl backdrop:bg-black/50"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-card p-5">
        <h2 className="font-semibold">{title}</h2>
        <Button variant="ghost" aria-label="Fechar painel" onClick={close}>
          <X size={18} />
        </Button>
      </header>
      <div className="space-y-5 p-5">{children}</div>
    </dialog>
  );
}
function Personalize({
  selected,
  options,
  defaults,
  save,
  close,
}: {
  selected: string[];
  options: Shortcut[];
  defaults: string[];
  save: (ids: string[]) => void;
  close: () => void;
}) {
  const [ids, set] = useState(selected);
  const move = (i: number, d: number) => {
    const next = [...ids],
      j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  return (
    <HomeDialog title="Personalizar acessos rápidos" close={close}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Escolha até seis atalhos e organize na sua ordem.
        </p>
        <span
          className="shrink-0 rounded-lg bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-800"
          aria-live="polite"
        >
          {ids.length}/6
        </span>
      </div>
      <section aria-label="Atalhos selecionados" className="space-y-2">
        {ids.map((id, i) => {
          const s = options.find((x) => x.id === id)!;
          return (
            <div
              key={id}
              className="flex items-center gap-2 rounded-xl border bg-muted/20 p-2"
            >
              <span className="px-1 text-xs text-muted-foreground">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">
                {s.title}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={!i}
                aria-label={`Subir atalho ${s.title}`}
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={14} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={i === ids.length - 1}
                aria-label={`Descer atalho ${s.title}`}
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={14} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remover atalho ${s.title}`}
                onClick={() => set(ids.filter((x) => x !== id))}
              >
                <X size={14} />
              </Button>
            </div>
          );
        })}
        {!ids.length && (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            Nenhum atalho selecionado. Adicione suas opções abaixo.
          </p>
        )}
      </section>
      <section
        aria-label="Opções de atalhos"
        className="grid gap-2 sm:grid-cols-2"
      >
        {options.map((s) => {
          const active = ids.includes(s.id),
            Icon = navigationIcons[s.icon];
          return (
            <button
              type="button"
              key={s.id}
              disabled={!active && ids.length >= 6}
              aria-pressed={active}
              onClick={() =>
                set(active ? ids.filter((x) => x !== s.id) : [...ids, s.id])
              }
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${active ? "border-orange-300 bg-orange-50" : "hover:border-orange-300"}`}
            >
              <Icon size={17} className="shrink-0 text-primary" />
              <span className="min-w-0 flex-1 text-sm">{s.title}</span>
              {active ? (
                <Check size={15} className="text-primary" />
              ) : (
                <Plus size={15} />
              )}
            </button>
          );
        })}
      </section>
      <p className="text-xs leading-5 text-muted-foreground">
        As opções seguem as telas disponíveis para esta visualização. A
        preferência fica neste navegador e não modifica suas permissões.
      </p>
      <footer className="flex flex-wrap gap-2">
        <Button onClick={() => save(ids)}>Salvar atalhos</Button>
        <Button variant="outline" onClick={close}>
          Cancelar
        </Button>
        <Button variant="ghost" onClick={() => set(defaults)}>
          Restaurar padrão
        </Button>
      </footer>
    </HomeDialog>
  );
}
export function HomeWorkspace({
  displayName,
  organization,
  preferenceKey,
  options,
  access,
  simulation = false,
  profileLabel,
  highlights = demoHighlights,
}: {
  displayName: string;
  organization: string;
  preferenceKey: string;
  options: Shortcut[];
  access: HomeAccess;
  simulation?: boolean;
  profileLabel?: string;
  highlights?: HomeHighlight[];
}) {
  const defaults = defaultShortcuts(options, access),
    initial: HomePreferences = { version: 1, ids: defaults };
  const local = useLocalDemo(preferenceKey, initial, (v) =>
      sanitizePreferences(v, options, defaults),
    ),
    preferences = sanitizePreferences(local.value, options, defaults);
  const [personalize, setPersonalize] = useState(false),
    [news, setNews] = useState<string>(),
    [notice, setNotice] = useState("");
  const firstName = personalName(displayName)?.split(/\s+/)[0];
  const prefix = simulation ? "/simulacao" : "",
    href = (path: string) => prefix + path,
    article = demoNews.find((n) => n.id === news);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[.2em] text-muted-foreground">
            Seu ponto de conexão
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {firstName ? `Olá, ${firstName}.` : "Boas-vindas."}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Que bom ter você por aqui.
          </p>
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
          {simulation ? profileLabel : organization}
        </p>
      </header>
      <section
        aria-label="Nossa essência"
        className="relative overflow-hidden rounded-2xl bg-stone-950 px-5 py-5 text-white sm:px-6"
      >
        <div
          className="pointer-events-none absolute -right-5 -top-12 h-40 w-40 rotate-12 border-[24px] border-orange-500/10"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[.22em] text-orange-400">
              A essência YouCon
            </p>
            <h2 className="mt-2 text-xl font-medium tracking-tight">
              Grandes projetos começam com{" "}
              <span className="text-orange-400">pessoas.</span>
            </h2>
          </div>
          <Link
            href={href("/cultura")}
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-200 transition-colors hover:text-orange-300"
          >
            Nossa cultura
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
      <section aria-labelledby="home-shortcuts-title" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="home-shortcuts-title" className="text-base font-semibold">
              Acessos rápidos
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Seu dia a dia, na sua ordem.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={!local.ready}
            onClick={() => setPersonalize(true)}
          >
            <Settings2 size={14} />
            Personalizar
          </Button>
        </div>
        {local.error && (
          <p
            role="alert"
            className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs text-orange-900"
          >
            {local.error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-xs text-muted-foreground">
            {notice}
          </p>
        )}
        {!local.ready ? (
          <p role="status" className="py-4 text-sm text-muted-foreground">
            Carregando seus atalhos…
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {preferences.ids.map((id) => {
                const s = options.find((x) => x.id === id)!,
                  Icon = navigationIcons[s.icon];
                return (
                  <Link
                    key={id}
                    href={href(s.href)}
                    className="group flex min-h-24 items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
                      <Icon size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {s.title}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {s.description}
                      </span>
                    </span>
                    <ArrowUpRight
                      size={15}
                      className="shrink-0 text-muted-foreground group-hover:text-orange-600"
                    />
                  </Link>
                );
              })}
            </div>
            {!preferences.ids.length && (
              <div className="rounded-xl border border-dashed p-5">
                <p className="text-sm text-muted-foreground">
                  Deixe seu início com a sua cara.
                </p>
                <Button
                  variant="ghost"
                  className="mt-2"
                  onClick={() => setPersonalize(true)}
                >
                  <Plus size={14} />
                  Adicionar atalhos
                </Button>
              </div>
            )}
          </>
        )}
        <p className="text-[11px] text-muted-foreground">
          {simulation
            ? "Preferências deste perfil fictício, isoladas das reais."
            : "Preferências individuais salvas apenas neste navegador."}
        </p>
      </section>
      <section aria-labelledby="home-highlights-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="home-highlights-title"
              className="flex items-center gap-2 text-base font-semibold"
            >
              <Trophy size={17} className="text-orange-600" />
              Destaques do Mês
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Reconhecer quem inspira faz parte da nossa jornada.
            </p>
          </div>
          <Link
            href={href("/hall-de-destaques")}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary"
          >
            Ver Hall de Destaques
            <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {highlights.map((h) => (
            <article
              key={h.id}
              className="flex items-center gap-4 rounded-xl border bg-card p-4"
            >
              <Portrait
                photo={h.photo}
                name={h.name}
                className="aspect-square h-16 w-16 shrink-0 rounded-xl"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{h.name}</p>
                <p className="mt-1 text-xs leading-5 text-orange-700">
                  {h.category}
                </p>
                <span className="mt-1 block text-[10px] text-muted-foreground">
                  Exemplo fictício
                </span>
              </div>
            </article>
          ))}
        </div>
        <p className="text-[11px] leading-5 text-muted-foreground">
          Nomes, retratos e reconhecimentos demonstrativos. A integração com o
          Hall da Cultura será realizada posteriormente.
        </p>
      </section>
      <section aria-labelledby="home-news-title" className="space-y-3">
        <div>
          <h2
            id="home-news-title"
            className="flex items-center gap-2 text-base font-semibold"
          >
            <Megaphone size={17} className="text-orange-600" />
            Por Dentro da YouCon
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Comunicados e novidades · conteúdos demonstrativos.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {demoNews.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setNews(n.id)}
              className="group flex flex-col rounded-xl border bg-card p-5 text-left transition-colors hover:border-orange-300"
            >
              <span className="text-[10px] font-medium uppercase tracking-wider text-orange-700">
                {n.tag}
              </span>
              <h3 className="mt-3 text-sm font-semibold leading-6">
                {n.title}
              </h3>
              <p className="mt-2 mb-4 text-xs leading-6 text-muted-foreground">
                {n.excerpt}
              </p>
              <span className="mt-auto inline-flex items-center gap-2 text-xs font-medium text-primary">
                Ler comunicado
                <ArrowRight size={13} />
              </span>
            </button>
          ))}
        </div>
      </section>
      {personalize && (
        <Personalize
          selected={preferences.ids}
          options={options}
          defaults={defaults}
          close={() => setPersonalize(false)}
          save={(ids) => {
            local.setValue(
              sanitizePreferences({ version: 1, ids }, options, defaults),
            );
            setPersonalize(false);
            setNotice("Seus atalhos foram atualizados neste navegador.");
          }}
        />
      )}
      {article && (
        <HomeDialog
          title="Por Dentro da YouCon"
          close={() => setNews(undefined)}
        >
          <p className="text-xs font-medium uppercase tracking-wider text-orange-700">
            {article.tag} · comunicado fictício
          </p>
          <h2 className="text-2xl font-semibold leading-tight">
            {article.title}
          </h2>
          <p className="text-sm leading-7 text-muted-foreground">
            {article.body}
          </p>
          <Button asChild variant="outline">
            <Link href={href(article.link)}>
              {article.linkLabel}
              <ArrowUpRight size={15} />
            </Link>
          </Button>
        </HomeDialog>
      )}
    </div>
  );
}
