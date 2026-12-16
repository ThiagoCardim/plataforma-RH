"use client";
import Image from "next/image";
import { periodLabel } from "@/components/ui/period-select";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Trophy,
  Sparkles,
  Maximize2,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Award, type Member } from "./model";
const subscribe = (fn: () => void) => {
  const m = window.matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};
export function Portrait({
  photo,
  name,
  className = "",
}: {
  photo: string;
  name: string;
  className?: string;
}) {
  const match = photo.match(/^\/demo\/hall\/portraits\.png#([0-5])$/);
  if (match) {
    const index = Number(match[1]);
    return (
      <div
        role="img"
        aria-label={`Retrato fictício de ${name}, gerado por IA`}
        className={`bg-cover ${className}`}
        style={{
          backgroundImage: "url(/demo/hall/portraits.png)",
          backgroundSize: "auto 200%",
          backgroundPosition: `${className.includes("aspect-square") ? (index % 3) * 50 : [4.545, 50, 95.455][index % 3]}% ${index < 3 ? 0 : 100}%`,
        }}
      />
    );
  }
  // User-selected images are browser-local and never uploaded.
  return (
    <Image
      unoptimized
      width={600}
      height={750}
      alt={`Retrato demonstrativo de ${name}`}
      src={photo || "/demo/hall/portrait-0.svg"}
      className={`object-cover ${className}`}
    />
  );
}
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}
export function Ceremony({
  awards,
  people,
  preview,
  close,
  onRelease,
  sectorName = (id) => id,
}: {
  awards: Award[];
  people: Member[];
  preview: boolean;
  close: () => void;
  onRelease?: (ids: string[]) => void;
  sectorName?: (id: string) => string;
}) {
  const [list] = useState(() =>
    structuredClone(awards).sort(
      (a, b) => a.order - b.order || a.id.localeCompare(b.id),
    ),
  );
  const [step, setStep] = useState(0);
  const root = useRef<HTMLDivElement>(null),
    first = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const end = step >= list.length * 2,
    revealed = step % 2 === 1;
  const award = list[Math.floor(step / 2)],
    person = people.find((p) => p.id === award?.person);
  const unpublished = list
    .filter((a) => a.status !== "Publicado")
    .map((a) => a.id);
  const next = useCallback(
    () => setStep((s) => Math.min(list.length * 2, s + 1)),
    [list.length],
  );
  const back = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);
  useEffect(() => {
    const dialog = root.current,
      previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (["ArrowRight", "PageDown"].includes(e.key)) {
        e.preventDefault();
        next();
      }
      if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        back();
      }
      if (e.key === "Home") {
        e.preventDefault();
        setStep(0);
      }
      if (e.key === "Tab") {
        const elements = root.current?.querySelectorAll<HTMLButtonElement>(
          "button:not(:disabled)",
        );
        if (!elements?.length) return;
        const start = elements[0],
          last = elements[elements.length - 1];
        if (e.shiftKey && document.activeElement === start) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          start.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      if (document.fullscreenElement === dialog)
        void document.exitFullscreen().catch(() => {});
      previous?.focus();
    };
  }, [close, next, back]);
  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Cerimônia do Hall de Destaques"
      className="hall-ceremony fixed inset-0 z-[100] flex min-h-0 flex-col overflow-y-auto bg-[#151310] text-[#f9efdb]"
    >
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3 sm:px-8">
        <div>
          <p className="text-sm font-semibold tracking-widest">
            YOUCON PEOPLE · MONTHLY
          </p>
          <p className="mt-1 text-sm text-amber-100/70">
            {preview ? "Prévia privada" : "Cerimônia"}
            {list[0] ? ` · ${periodLabel(list[0].month)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          <Button
            variant="secondary"
            size="icon"
            aria-label="Tela cheia"
            onClick={() =>
              void root.current?.requestFullscreen?.().catch(() => {})
            }
          >
            <Maximize2 size={18} />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Tela anterior"
            disabled={step === 0}
            onClick={back}
          >
            <ChevronLeft size={18} />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Reiniciar cerimônia"
            onClick={() => setStep(0)}
          >
            <RotateCcw size={18} />
          </Button>
          <Button
            ref={first}
            variant="secondary"
            size="icon"
            aria-label="Sair da cerimônia"
            onClick={close}
          >
            <X size={18} />
          </Button>
        </div>
      </header>
      <main
        className="relative flex flex-1 items-center justify-center px-5 py-8 sm:px-10"
        aria-live="polite"
      >
        <div
          className="hall-aura pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        {end ? (
          <section className="hall-reveal relative max-w-3xl text-center">
            <Trophy size={94} className="mx-auto text-[#C4A064]" />
            <h2 className="mt-7 text-4xl font-semibold sm:text-6xl">
              {list.length
                ? "Parabéns a todos os destaques!"
                : "Sua próxima celebração começa aqui."}
            </h2>
            <p className="mt-5 text-lg text-stone-300">
              {list.length
                ? "Grandes atitudes. Grandes conquistas."
                : "Prepare os reconhecimentos desta competência."}
            </p>
            {!preview && onRelease && unpublished.length > 0 && (
              <Button className="mt-8" onClick={() => onRelease(unpublished)}>
                Liberar reconhecimentos
              </Button>
            )}
            {preview && (
              <p className="mt-5 text-sm text-amber-100/70">
                Prévia concluída. Nenhum resultado foi publicado.
              </p>
            )}
          </section>
        ) : !revealed ? (
          <section
            key={`suspense-${award.id}`}
            className="hall-reveal relative py-10 text-center"
          >
            <p className="text-base font-medium uppercase tracking-widest text-[#C4A064]">
              {award.category.kind === "Comportamental"
                ? award.category.name
                : sectorName(award.category.sector) || award.category.name}
            </p>
            <div className="hall-suspense mx-auto mt-8 flex size-40 items-center justify-center rounded-full border border-[#C4A064]/40 sm:size-52">
              <Trophy size={100} strokeWidth={1.3} className="text-[#C4A064]" />
            </div>
            <Sparkles
              size={24}
              className="mx-auto mt-7 text-[#C4A064]"
              aria-hidden="true"
            />
            <h2 className="mt-5 text-4xl font-semibold sm:text-6xl">
              E o destaque é...
            </h2>
          </section>
        ) : (
          <section
            key={`reveal-${award.id}`}
            className="hall-reveal relative grid w-full max-w-5xl items-center gap-8 md:grid-cols-[.8fr_1.2fr]"
          >
            <div className="relative mx-auto w-full max-w-xs">
              <div
                className="hall-portrait-glow absolute -inset-3 rounded-3xl"
                aria-hidden="true"
              />
              <Portrait
                photo={person?.photo || award.photo}
                name={person?.name ?? "Profissional"}
                className="relative aspect-[4/5] w-full rounded-3xl border border-[#C4A064]/60"
              />
            </div>
            <div className="relative text-center md:text-left">
              <p className="text-base font-medium text-[#C4A064]">
                {award.category.name}
              </p>
              <h2 className="mt-4 text-4xl font-semibold leading-tight sm:text-6xl">
                {person?.name ?? "Profissional"}
              </h2>
              <p className="mt-5 whitespace-pre-wrap text-lg leading-relaxed text-stone-200">
                {award.message}
              </p>
              <p className="mt-6 text-sm text-[#C4A064]">
                {periodLabel(award.month)}
              </p>
            </div>
          </section>
        )}
        {!reduced && (end || revealed) && list.length > 0 && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            aria-hidden="true"
          >
            {Array.from({ length: 26 }, (_, i) => (
              <span
                key={`${step}-${i}`}
                className="hall-confetti absolute top-0 h-3 w-1.5 rounded-sm"
                style={{
                  left: `${(i * 17) % 100}%`,
                  background: i % 2 ? "#C4A064" : "#C54108",
                  animationDelay: `${(i % 8) * 0.12}s`,
                }}
              />
            ))}
          </div>
        )}
      </main>
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4 sm:px-8">
        <span className="text-sm text-stone-300">
          {end
            ? "Apresentação concluída"
            : `${Math.floor(step / 2) + 1} de ${list.length}`}
        </span>
        {!end && (
          <Button
            className="bg-[#C4A064] px-6 text-[#151310] hover:bg-[#d7b67e]"
            onClick={next}
          >
            {revealed ? "Próxima categoria" : "Revelar destaque"}
            <ChevronRight size={18} />
          </Button>
        )}
        {end && (
          <Button variant="secondary" onClick={close}>
            Concluir
          </Button>
        )}
      </footer>
    </div>
  );
}
