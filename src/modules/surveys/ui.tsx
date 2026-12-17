"use client";
import type { ReactNode } from "react";
import { SlidersHorizontal, ChevronDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import {
  numberLabel,
  type SurveyData,
  metrics,
  dimensionsMetrics,
  comparable,
} from "./engine";
import type { Questionnaire } from "./model";
export function Field({
  label,
  value,
  change,
  type = "text",
  required = false,
  placeholder = "",
  min,
  max,
}: {
  label: string;
  value: string | number;
  change: (s: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
}) {
  return (
    <label className="survey-field">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <Input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        min={min}
        max={max}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export function Area({
  label,
  value,
  change,
  required = false,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  required?: boolean;
}) {
  return (
    <label className="survey-field">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <Textarea
        rows={3}
        value={value}
        required={required}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export function Pick({
  label,
  value,
  change,
  options,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  options: { id: string; name: string }[];
}) {
  return (
    <label className="survey-field">
      <span>{label}</span>
      <Select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    </label>
  );
}
export function IconAction({
  label,
  children,
  click,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  click: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={click}
    >
      {children}
    </Button>
  );
}
export function Status({ value }: { value: string }) {
  const kind = ["Em aplicação", "Concluída", "Respondida"].includes(value)
    ? "green"
    : ["Planejada", "Em andamento"].includes(value)
      ? "orange"
      : value === "Encerrada"
        ? "ink"
        : "neutral";
  return (
    <Badge className={`survey-status survey-status-${kind}`}>{value}</Badge>
  );
}
export function Banner({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="survey-banner">
      <div className="survey-orbits" aria-hidden="true" />
      <div className="relative">
        <p className="survey-eyebrow">
          <Sparkles size={12} />
          YOUCON PEOPLE · CULTURA DE ESCUTA
        </p>
        <h2>{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-white/80">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}
export function Metric({
  label,
  value,
  detail,
  icon,
  dark = false,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  icon?: ReactNode;
  dark?: boolean;
}) {
  return (
    <article className={`survey-metric ${dark ? "survey-metric-dark" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span>{label}</span>
        {icon}
      </div>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </article>
  );
}
export function Bar({
  value,
  label,
  color = "var(--primary)",
}: {
  value: number | undefined;
  label?: string;
  color?: string;
}) {
  return (
    <div
      className="survey-bar"
      role={value === undefined ? undefined : "progressbar"}
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${value ?? 0}%`, background: color }} />
    </div>
  );
}
export function FilterBar({
  children,
  tools,
}: {
  children: ReactNode;
  tools?: ReactNode;
}) {
  return (
    <div className="survey-toolbar">
      {tools}
      <details className="survey-filters">
        <summary>
          <SlidersHorizontal size={15} />
          Filtros
          <ChevronDown size={13} />
        </summary>
        <div>{children}</div>
      </details>
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="survey-empty">{children}</div>;
}
export function Gauge({ value }: { value: number | undefined }) {
  const deg = value === undefined ? 0 : (value + 100) * 0.9;
  return (
    <figure className="survey-gauge">
      <svg
        viewBox="0 0 280 170"
        role="img"
        aria-label={`eNPS: ${numberLabel(value)}`}
      >
        <path
          d="M 35 135 A 105 105 0 0 1 245 135"
          fill="none"
          stroke="#eee9e3"
          strokeWidth="17"
        />
        <path
          d="M35 135 A105 105 0 0 1 71 56"
          fill="none"
          stroke="#d98276"
          strokeWidth="17"
        />
        <path
          d="M71 56 A105 105 0 0 1 209 56"
          fill="none"
          stroke="#dac18d"
          strokeWidth="17"
        />
        <path
          d="M209 56 A105 105 0 0 1 245 135"
          fill="none"
          stroke="#65a68a"
          strokeWidth="17"
        />
        {value !== undefined && (
          <g transform={`rotate(${deg} 140 135)`} className="survey-needle">
            <line
              x1="140"
              y1="135"
              x2="52"
              y2="135"
              stroke="#292521"
              strokeWidth="3"
            />
            <circle cx="140" cy="135" r="6" fill="#292521" />
          </g>
        )}
        <text
          x="140"
          y="111"
          textAnchor="middle"
          fontSize="30"
          fontWeight="700"
          fill="currentColor"
        >
          {value !== undefined && value > 0 ? "+" : ""}
          {numberLabel(value)}
        </text>
        <text x="28" y="162" fontSize="12" fill="currentColor">
          -100
        </text>
        <text x="135" y="30" fontSize="12" fill="currentColor">
          0
        </text>
        <text x="226" y="162" fontSize="12" fill="currentColor">
          +100
        </text>
      </svg>
      <figcaption>eNPS · escala de -100 a +100</figcaption>
    </figure>
  );
}
export function Distribution({
  promoters,
  neutrals,
  detractors,
  percentages = false,
}: {
  promoters: number;
  neutrals: number;
  detractors: number;
  percentages?: boolean;
}) {
  const total = promoters + neutrals + detractors;
  const p = total ? (promoters / total) * 100 : 0,
    n = total ? (neutrals / total) * 100 : 0;
  return (
    <div className="survey-distribution">
      <div
        className="survey-donut"
        role="img"
        aria-label={
          total
            ? `${numberLabel(p, "%")} promotores, ${numberLabel(n, "%")} neutros, ${numberLabel(100 - p - n, "%")} detratores`
            : "Sem resultados liberados"
        }
        style={{
          background: total
            ? `conic-gradient(#549c7c 0 ${p}%, #d5b367 ${p}% ${p + n}%, #d87d70 ${p + n}% 100%)`
            : "#eee9e3",
        }}
      >
        <div>
          <strong>{total ? (percentages ? "100%" : total) : "—"}</strong>
          <span>{percentages ? "distribuição" : "respostas"}</span>
        </div>
      </div>
      <div className="space-y-3 flex-1">
        {[
          ["Promotores", promoters, "#549c7c"],
          ["Neutros", neutrals, "#d5b367"],
          ["Detratores", detractors, "#d87d70"],
        ].map(([label, v, color]) => (
          <div key={label}>
            <div className="flex justify-between gap-2 text-xs">
              <span>{label}</span>
              <strong>
                {total ? numberLabel((+v / total) * 100, "%") : "—"}
              </strong>
            </div>
            <Bar
              value={total ? (+v / total) * 100 : undefined}
              color={String(color)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
export function Trend({
  rows,
  title = "Evolução histórica da satisfação",
  enps = false,
}: {
  rows: { id: string; label: string; value?: number; manual?: boolean }[];
  title?: string;
  enps?: boolean;
}) {
  const yOf = (v: number) => 158 - (enps ? (v + 100) / 2 : v) * 1.12;
  const suffix = enps ? "" : "%";
  const valid = rows.filter((r) => r.value !== undefined);
  if (!valid.length)
    return (
      <Empty>Os resultados aparecerão após a liberação do lote mínimo.</Empty>
    );
  const points = rows.map((r, i) => ({
    x: 55 + (rows.length === 1 ? 350 : (i / (rows.length - 1)) * 680),
    y: yOf(r.value ?? 0),
    ...r,
  }));
  return (
    <figure className="survey-trend">
      <svg viewBox="0 0 790 205" role="img" aria-label={title}>
        <title>{title}</title>
        {(enps ? [-100, 0, 100] : [0, 50, 100]).map((v) => (
          <g key={v}>
            <line
              x1="45"
              y1={yOf(v)}
              x2="755"
              y2={yOf(v)}
              stroke="#e9e6e1"
              strokeDasharray="4 5"
            />
            <text x="9" y={yOf(v) + 4} fontSize="12" fill="#686864">
              {v}
              {suffix}
            </text>
          </g>
        ))}
        {points
          .slice(1)
          .map((p, i) =>
            p.value !== undefined && points[i].value !== undefined ? (
              <line
                key={p.id}
                x1={points[i].x}
                y1={points[i].y}
                x2={p.x}
                y2={p.y}
                stroke="#c94409"
                strokeWidth="2.5"
              />
            ) : null,
          )}
        {points.map((p) => (
          <g key={p.id}>
            {p.value !== undefined && (
              <>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4"
                  fill={p.manual ? "#8a7560" : "#c94409"}
                />
                <text
                  x={p.x}
                  y={p.y - 12}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="600"
                  fill="#aa3e0b"
                >
                  {numberLabel(p.value, suffix)}
                </text>
              </>
            )}
            <text
              x={p.x}
              y="188"
              textAnchor="middle"
              fontSize="12"
              fill="#48443f"
            >
              {p.label.replace("semestre de", "sem.").slice(0, 22)}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        ● {enps ? "eNPS" : "Satisfação favorável"} · pontos neutros: cadastro
        histórico equivalente
      </figcaption>
    </figure>
  );
}
export function Analytics({
  data,
  record,
  overview = false,
}: {
  data: SurveyData;
  record?: Questionnaire;
  overview?: boolean;
}) {
  if (!record)
    return <Empty>Selecione uma pesquisa com resultados disponíveis.</Empty>;
  const m = metrics(data, record),
    dims = dimensionsMetrics(data, record),
    history = comparable(data).slice(-6),
    previous = history.filter((h) => h.id !== record.id).at(-1),
    delta =
      m.satisfaction !== undefined && previous?.value !== undefined
        ? m.satisfaction - previous.value
        : undefined;
  return (
    <>
      {!overview && (
        <>
          <div className="survey-metrics">
            <Metric
              label="Satisfação geral"
              value={numberLabel(m.satisfaction, "%")}
              detail={
                delta !== undefined
                  ? `${delta > 0 ? "+" : ""}${delta} p.p. em relação à aplicação anterior`
                  : "Respostas favoráveis · escala de 5 pontos"
              }
            />
            <Metric
              label="Participação consolidada"
              value={numberLabel(m.participation, "%")}
              detail={`${m.participants} de ${m.eligible ?? "—"} elegíveis · lotes de 5`}
            />
            {!overview && (
              <Metric
                label="eNPS"
                value={numberLabel(m.enps)}
                detail="Promotores menos detratores"
                dark
              />
            )}
          </div>
        </>
      )}
      <div className="survey-analytics-grid">
        <section className="survey-panel">
          <h3>eNPS geral</h3>
          <Gauge value={m.enps} />
        </section>
        <section className="survey-panel">
          <h3>Distribuição eNPS</h3>
          <Distribution {...m} />
        </section>
        <section className="survey-panel">
          <h3>Satisfação por dimensão</h3>
          <div className="space-y-3 mt-4">
            {dims.length ? (
              dims.map((d) => (
                <div key={d.id}>
                  <div className="flex justify-between text-xs gap-2">
                    <span>{d.title}</span>
                    <strong>{numberLabel(d.value, "%")}</strong>
                  </div>
                  <Bar value={d.value} label={d.title} />
                </div>
              ))
            ) : (
              <Empty>Sem dimensões de satisfação.</Empty>
            )}
          </div>
        </section>
      </div>
      <section className="survey-panel">
        <h3>Evolução histórica da satisfação</h3>
        <Trend rows={history} />
      </section>
    </>
  );
}
