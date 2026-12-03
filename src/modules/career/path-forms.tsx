"use client";
import { useState, type ReactNode } from "react";
import type { Registry } from "../people/registry";
import { current } from "../people/registry";
import { employeePosition } from "./catalog";
import { brl, cents } from "./model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/fields";
import {
  type Level,
  type Plan,
  type SalaryRange,
  type Evolution,
  evolutionTypes,
  eligiblePeople,
} from "./path-model";
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-xs font-medium">
      {label}
      {children}
    </label>
  );
}
export function LevelContent({ level }: { level: Level }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[
        ["Descrição", level.description],
        ["Responsabilidades", level.responsibilities],
        ["Competências esperadas", level.competencies],
        ["Maturidade e autonomia", level.autonomy],
        ["Complexidade das atividades", level.complexity],
        ["Expectativas de desenvolvimento", level.development],
        ["Benefícios", level.benefits || "Nenhum benefício cadastrado."],
      ].map(([label, text]) => (
        <section key={label} className="rounded-xl border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">{label}</h3>
          <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
            {text}
          </p>
        </section>
      ))}
    </div>
  );
}
export function LevelForm({
  initial,
  save,
  cancel,
}: {
  initial: Level;
  save: (value: Level) => Promise<void>;
  cancel: () => void;
}) {
  const [value, setValue] = useState(initial),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const change = (patch: Partial<Level>) =>
    setValue((v) => ({ ...v, ...patch }));
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await save(value);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Nome do nível">
        <Input
          aria-label="Nome do nível"
          required
          value={value.name}
          onChange={(e) => change({ name: e.target.value })}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            "description",
            "responsibilities",
            "competencies",
            "autonomy",
            "complexity",
            "development",
          ] as const
        ).map((key, i) => (
          <Field
            key={key}
            label={
              [
                "Descrição",
                "Responsabilidades",
                "Competências esperadas",
                "Maturidade e autonomia",
                "Complexidade das atividades",
                "Expectativas de desenvolvimento",
              ][i]
            }
          >
            <Textarea
              aria-label={
                [
                  "Descrição",
                  "Responsabilidades",
                  "Competências esperadas",
                  "Maturidade e autonomia",
                  "Complexidade das atividades",
                  "Expectativas de desenvolvimento",
                ][i]
              }
              required
              rows={3}
              value={value[key]}
              onChange={(e) => change({ [key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      <Field label="Benefícios">
        <Textarea
          aria-label="Benefícios"
          rows={3}
          value={value.benefits ?? ""}
          onChange={(e) => change({ benefits: e.target.value })}
        />
      </Field>
      {value.path === "technical" && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.intern}
            onChange={(e) => change({ intern: e.target.checked })}
          />
          Nível de estágio (ingresso direto em 4h ou 6h)
        </label>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={value.published}
          onChange={(e) => change({ published: e.target.checked })}
        />
        Publicado para os colaboradores
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={cancel}>
          Cancelar
        </Button>
        <Button disabled={busy} type="submit">
          Salvar nível
        </Button>
      </div>
    </form>
  );
}
export function RangeForm({
  initial,
  registry,
  plan,
  save,
}: {
  initial: SalaryRange;
  registry: Registry;
  plan: Plan;
  save: (value: SalaryRange) => Promise<void>;
}) {
  const [value, setValue] = useState(initial),
    [money, setMoney] = useState({
      min: String(initial.min / 100),
      reference: String(initial.reference / 100),
      max: String(initial.max / 100),
    }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const levels = plan.levels.filter(
    (l) =>
      !l.archived && (l.path === "leadership" || l.sectorId === value.sectorId),
  );
  const level = levels.find((l) => l.id === value.levelId);
  const change = (patch: Partial<SalaryRange>) =>
    setValue((v) => ({ ...v, ...patch }));
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          if (Object.values(money).some((s) => !s.trim()))
            throw Error("Preencha os três valores.");
          await save({
            ...value,
            positionId: level?.intern ? "" : value.positionId,
            hours: level?.intern ? (value.hours ?? 4) : undefined,
            min: cents(money.min),
            reference: cents(money.reference),
            max: cents(money.max),
          });
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Setor">
          <Select
            aria-label="Setor da faixa"
            value={value.sectorId}
            onChange={(e) => change({ sectorId: e.target.value, levelId: "" })}
          >
            {registry.settings.sectors
              .filter((s) => s.active)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Nível">
          <Select
            aria-label="Nível da faixa"
            required
            value={value.levelId}
            onChange={(e) => change({ levelId: e.target.value })}
          >
            <option value="">Selecionar nível</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} · {l.path === "technical" ? "Técnica" : "Liderança"}
              </option>
            ))}
          </Select>
        </Field>
        {level?.intern ? (
          <Field label="Jornada do estágio">
            <Select
              aria-label="Jornada do estágio"
              value={value.hours ?? 4}
              onChange={(e) =>
                change({ hours: Number(e.target.value) as 4 | 6 })
              }
            >
              <option value={4}>4h diárias</option>
              <option value={6}>6h diárias</option>
            </Select>
          </Field>
        ) : (
          <Field label="Cargo ou posição">
            <Select
              aria-label="Cargo da faixa"
              required
              value={value.positionId}
              onChange={(e) => change({ positionId: e.target.value })}
            >
              <option value="">Selecionar cargo</option>
              {registry.settings.positions.filter(employeePosition).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {level?.intern ? "Bolsa-auxílio" : "Salário bruto"} · Valores
        demonstrativos. As faixas técnica e de liderança são independentes.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {(["min", "reference", "max"] as const).map((key, i) => (
          <Field
            key={key}
            label={["Valor mínimo", "Valor de referência", "Valor máximo"][i]}
          >
            <Input
              aria-label={
                ["Valor mínimo", "Valor de referência", "Valor máximo"][i]
              }
              required
              type="number"
              step="0.01"
              min="0"
              value={money[key]}
              onChange={(e) =>
                setMoney((v) => ({ ...v, [key]: e.target.value }))
              }
            />
          </Field>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button disabled={busy} type="submit">
        Salvar faixa
      </Button>
    </form>
  );
}
export type EvolutionInput = Pick<
  Evolution,
  "id" | "personId" | "kind" | "after" | "planned" | "reason"
> & { currentAmount?: number };
export function EvolutionForm({
  initial,
  registry,
  plan,
  org,
  save,
}: {
  initial?: Evolution;
  registry: Registry;
  plan: Plan;
  org: string;
  save: (value: EvolutionInput) => Promise<void>;
}) {
  const people = eligiblePeople(registry, org);
  const [personId, setPerson] = useState(
    initial?.personId ?? people[0]?.id ?? "",
  );
  const person = people.find((p) => p.id === personId),
    contract = person ? current(person) : undefined;
  const initialSector =
    registry.settings.sectors.find(
      (s) => s.name === contract?.department && s.active,
    )?.id ??
    registry.settings.sectors.find((s) => s.active)?.id ??
    "";
  const [kind, setKind] = useState<Evolution["kind"]>(
    initial?.kind ??
      (contract?.type === "intern"
        ? "Alteração de bolsa-auxílio"
        : "Mudança de nível"),
  );
  const [sectorId, setSector] = useState(
      initial?.after.sectorId ?? initialSector,
    ),
    [path, setPath] = useState<Level["path"]>(
      initial?.after.path ?? "technical",
    ),
    [levelId, setLevel] = useState(
      initial?.after.levelId ?? contract?.terms.careerLevelId ?? "",
    ),
    [positionId, setPosition] = useState(
      initial?.after.positionId ??
        registry.settings.positions.find(
          (p) => p.name === contract?.position && employeePosition(p),
        )?.id ??
        "",
    );
  const [amount, setAmount] = useState(
      initial
        ? String(initial.after.amount / 100)
        : (contract?.terms.amount ?? ""),
    ),
    [currentAmount, setCurrentAmount] = useState(
      contract?.terms.amount ??
        (initial ? String(initial.currentAmount / 100) : ""),
    );
  const [hours, setHours] = useState<4 | 6>(
      initial?.after.hours ?? (contract?.terms.hours === "20" ? 4 : 6),
    ),
    [date, setDate] = useState(
      initial?.planned ??
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/Sao_Paulo",
        }).format(new Date()),
    ),
    [reason, setReason] = useState(initial?.reason ?? ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const allowedTypes = evolutionTypes.filter((t) =>
    contract?.type === "intern"
      ? ["Alteração de bolsa-auxílio", "Efetivação"].includes(t)
      : !["Alteração de bolsa-auxílio", "Efetivação"].includes(t),
  );
  const levels = plan.levels.filter(
    (l) =>
      !l.archived &&
      l.published &&
      l.path === path &&
      (path === "leadership" || l.sectorId === sectorId) &&
      (kind === "Alteração de bolsa-auxílio" ? l.intern : !l.intern),
  );
  const level = levels.find((l) => l.id === levelId);
  const before = currentAmount.trim() ? Number(currentAmount) : null,
    proposed = amount.trim() ? Number(amount) : null;
  const diff = before === null || proposed === null ? null : proposed - before;
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          if (!person || !contract || !level)
            throw Error("Selecione colaborador e nível de destino.");
          await save({
            id: initial?.id ?? crypto.randomUUID(),
            personId,
            kind,
            planned: date,
            reason,
            currentAmount: cents(currentAmount),
            after: {
              sectorId,
              sectorName: "",
              positionId: level.intern ? "" : positionId,
              positionName: "",
              levelId,
              levelName: level.name,
              path: level.path,
              intern: level.intern,
              hours: level.intern ? hours : undefined,
              amount: cents(amount),
            },
          });
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {!people.length && (
        <p className="text-sm text-muted-foreground">
          Cadastre um colaborador CLT ou estagiário ativo em Colaboradores para
          iniciar uma evolução.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Colaborador">
          <Select
            aria-label="Colaborador da evolução"
            disabled={!!initial}
            required
            value={personId}
            onChange={(e) => {
              const p = people.find((p) => p.id === e.target.value),
                c = p ? current(p) : undefined;
              setPerson(e.target.value);
              setKind(
                c?.type === "intern"
                  ? "Alteração de bolsa-auxílio"
                  : "Mudança de nível",
              );
              setSector(
                registry.settings.sectors.find(
                  (s) => s.name === c?.department && s.active,
                )?.id ?? "",
              );
              setPosition(
                registry.settings.positions.find(
                  (p) => p.name === c?.position && employeePosition(p),
                )?.id ?? "",
              );
              setLevel("");
              setAmount(c?.terms.amount ?? "");
              setCurrentAmount(c?.terms.amount ?? "");
              setPath("technical");
            }}
          >
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {current(p)?.type === "intern" ? "Estágio" : "CLT"}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tipo de evolução">
          <Select
            aria-label="Tipo de evolução"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as Evolution["kind"]);
              setLevel("");
            }}
          >
            {allowedTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
      </div>
      <section className="rounded-xl border bg-muted/30 p-3">
        <h3 className="mb-2 text-sm font-semibold">Situação atual</h3>
        <p className="text-sm">
          {contract?.type === "intern" ? "Estágio" : contract?.position} ·{" "}
          {contract?.department} ·{" "}
          {contract?.terms.careerLevel ?? "Nível não informado"}
        </p>
        <Field label="Remuneração atual">
          <Input
            aria-label="Remuneração atual"
            required
            readOnly={!!contract?.terms.amount}
            type="number"
            min="0"
            step="0.01"
            value={currentAmount}
            onChange={(e) => setCurrentAmount(e.target.value)}
          />
        </Field>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Setor de destino">
          <Select
            aria-label="Setor de destino"
            required
            value={sectorId}
            onChange={(e) => {
              setSector(e.target.value);
              setLevel("");
            }}
          >
            <option value="">Selecionar setor</option>
            {registry.settings.sectors
              .filter((s) => s.active)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Caminho">
          <Select
            aria-label="Caminho da evolução"
            value={path}
            onChange={(e) => {
              setPath(e.target.value as Level["path"]);
              setLevel("");
            }}
          >
            <option value="technical">Carreira técnica</option>
            <option value="leadership">Carreira de liderança</option>
          </Select>
        </Field>
        <Field label="Novo nível">
          <Select
            aria-label="Novo nível"
            required
            value={levelId}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="">Selecionar nível publicado</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
        </Field>
        {level?.intern ? (
          <Field label="Jornada do estágio">
            <Select
              aria-label="Jornada proposta"
              value={hours}
              onChange={(e) => setHours(Number(e.target.value) as 4 | 6)}
            >
              <option value={4}>4h diárias</option>
              <option value={6}>6h diárias</option>
            </Select>
          </Field>
        ) : (
          <Field label="Nova posição">
            <Select
              aria-label="Nova posição"
              required
              value={positionId}
              onChange={(e) => setPosition(e.target.value)}
            >
              <option value="">Selecionar cargo</option>
              {registry.settings.positions.filter(employeePosition).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Remuneração proposta">
          <Input
            aria-label="Remuneração proposta"
            required
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Data prevista">
          <Input
            aria-label="Data prevista"
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-orange-50 p-3 text-sm">
        <span>
          Diferença mensal:{" "}
          <strong>{diff === null ? "—" : brl(Math.round(diff * 100))}</strong>
        </span>
        <span>
          {diff === null || !before
            ? "Percentual não disponível"
            : `${((diff / before) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`}
        </span>
      </div>
      <Field label="Justificativa">
        <Textarea
          aria-label="Justificativa"
          required
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        O registro fica em análise. A Diretoria decide; somente depois o RH pode
        efetivar a demonstração no cadastro local.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button disabled={busy || !people.length} type="submit">
        Salvar em análise
      </Button>
    </form>
  );
}
