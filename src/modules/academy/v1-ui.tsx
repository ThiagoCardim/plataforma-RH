"use client";
import { useRef, type ReactNode } from "react";
import {
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  MoreHorizontal,
  Check,
  Lock,
  Sparkles,
  Award,
  BookOpen,
  Mountain,
  Star,
  Wrench,
  Sun,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Modal } from "../onboarding/components";
import { Cover, hours } from "./components";
import { allLessons, type Course, type CourseData } from "./model";
import type { BadgeRule } from "./v1-model";
export { Modal };
export function Hero({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="learn-hero">
      <div className="learn-hero-art" aria-hidden="true">
        <div />
        <div />
        <GraduationCap size={105} strokeWidth={0.8} />
      </div>
      <div className="relative">
        <span className="learn-kicker">YOUCON / ACADEMY</span>
        <h2>{title}</h2>
        <p>{description}</p>
        {children}
      </div>
    </section>
  );
}
export function Meter({ value, label }: { value: number; label?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progresso"}
      className="learn-meter"
    >
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
export function Stat({
  label,
  value,
  icon,
  detail,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  detail?: string;
}) {
  return (
    <article className="learn-stat">
      <span>
        {label}
        {icon}
      </span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </article>
  );
}
export function State({ value }: { value: string }) {
  return (
    <span
      className={`learn-state ${/Conclu|Aprovad|Publicado|Publicada/.test(value) ? "done" : /Atras|Rejeit/.test(value) ? "late" : /aguard|aprova|Ajuste/i.test(value) ? "wait" : ""}`}
    >
      {value}
    </span>
  );
}
export function IconButton({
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
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={click}
    >
      {children}
    </Button>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="learn-empty">{children}</div>;
}
export function Filters({
  tools,
  children,
}: {
  tools?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="learn-toolbar">
      {tools}
      <details className="learn-filters">
        <summary>
          <SlidersHorizontal size={15} />
          Filtros
        </summary>
        <div>{children}</div>
      </details>
    </div>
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
    <Disclosure className="learn-menu">
      <summary aria-label={label} title={label}>
        <MoreHorizontal size={18} />
      </summary>
      <div>{children}</div>
    </Disclosure>
  );
}
export function CourseTile({
  course,
  data,
  percent,
  click,
  action,
  summary = false,
}: {
  course?: Course;
  data?: CourseData;
  percent?: number;
  click: () => void;
  action?: ReactNode;
  summary?: boolean;
}) {
  const d = data ?? course?.published ?? course?.draft;
  if (!d) return null;
  return (
    <article className="learn-course">
      <button type="button" className="learn-course-open" onClick={click}>
        <Cover cover={d.cover} title={d.title} />
        <div className="learn-course-body">
          <div className="learn-course-meta">
            <span>{d.difficulty}</span>
            <span>{hours(d.minutes)}</span>
          </div>
          <h3>{d.title}</h3>
          {summary && (
            <>
              <p className="academy-course-description">{d.description}</p>
              <span className="academy-course-lessons">
                <BookOpen size={13} />
                {allLessons(d).length} aulas · Curso
              </span>
            </>
          )}
          <p>{d.instructor}</p>
          {percent !== undefined ? (
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1">
                <span>
                  {percent === 100 ? "Concluído" : "Continue de onde parou"}
                </span>
                <strong>{percent}%</strong>
              </div>
              <Meter value={percent} />
            </div>
          ) : (
            <span className="learn-course-link">
              Conhecer curso
              <ChevronRight size={14} />
            </span>
          )}
        </div>
      </button>
      {action && <footer className="learn-course-footer">{action}</footer>}
    </article>
  );
}
export function Rail({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section className="learn-section">
      <header>
        <h2>{title}</h2>
        <div>
          <IconButton
            label={`Voltar em ${title}`}
            click={() =>
              ref.current?.scrollBy({ left: -550, behavior: "smooth" })
            }
          >
            <ChevronLeft size={17} />
          </IconButton>
          <IconButton
            label={`Avançar em ${title}`}
            click={() =>
              ref.current?.scrollBy({ left: 550, behavior: "smooth" })
            }
          >
            <ChevronRight size={17} />
          </IconButton>
        </div>
      </header>
      <div className="learn-rail" ref={ref}>
        {children}
      </div>
    </section>
  );
}
const badgeSymbols = {
  step: Sparkles,
  book: BookOpen,
  tool: Wrench,
  star: Star,
  mountain: Mountain,
  sun: Sun,
};
export function BadgeArt({
  badge,
  unlocked = false,
}: {
  badge: BadgeRule;
  unlocked?: boolean;
}) {
  const Icon = badgeSymbols[badge.symbol as keyof typeof badgeSymbols] ?? Award;
  return (
    <div
      className={`learn-badge-art ${badge.theme} ${unlocked ? "unlocked" : "locked"}`}
    >
      <div className="learn-ribbon" />
      <div className="learn-medallion">
        {badge.image?.url.startsWith("blob:") ? (
          <Image
            unoptimized
            src={badge.image.url}
            alt={badge.name}
            width={80}
            height={80}
          />
        ) : (
          <Icon size={31} strokeWidth={1.4} />
        )}
      </div>
      <div className="learn-badge-mark">
        {unlocked ? <Check size={12} /> : <Lock size={12} />}
      </div>
    </div>
  );
}
