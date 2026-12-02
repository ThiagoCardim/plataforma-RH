"use client";
import { Field, Choice, Options } from "./registry-ui";
import { usePeopleDemo } from "./demo-provider";
import type { Contract } from "../registry";
import {
  changeStart,
  changeExperience,
  experienceOptions,
  bankLabelsFor,
  pixOptionsFor,
} from "../professional";
export function ProfessionalFields({
  value: e,
  onChange,
  personId,
}: {
  value: Contract;
  onChange: (e: Contract) => void;
  personId: string;
}) {
  const { people, settings } = usePeopleDemo();
  const term = (k: string, v: string) =>
    onChange({ ...e, terms: { ...e.terms, [k]: v } });
  return (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      <Field
        label="Data de entrada"
        type="date"
        value={e.start}
        onChange={(v) => onChange(changeStart(e, v))}
        required
      />
      <Options
        label="Setor"
        value={e.department}
        items={settings.sectors}
        onChange={(v) => onChange({ ...e, department: v })}
      />
      {e.type === "clt" && (
        <Options
          label="Cargo"
          value={e.position}
          items={settings.positions}
          onChange={(v) => onChange({ ...e, position: v })}
        />
      )}
      <Choice
        label="Supervisor"
        value={e.leaderId}
        onChange={(v) =>
          onChange({
            ...e,
            leaderId: v,
            leader: people.find((p) => p.id === v)?.name ?? "",
          })
        }
        options={people
          .filter((p) => p.id !== personId)
          .map((p) => ({ value: p.id, label: p.name }))}
      />
      {e.type === "clt" && (
        <>
          <Field
            label="CTPS (CPF quando digital)"
            value={e.terms.ctps}
            onChange={(v) => term("ctps", v)}
          />
          <Field
            label="PIS/PASEP"
            value={e.terms.pis}
            onChange={(v) => term("pis", v)}
          />
          <Field
            label="Modalidade contratual"
            value={e.terms.mode}
            onChange={(v) => term("mode", v)}
          />
          <Choice
            label="Contrato de experiência"
            value={e.terms.experiencePlan ?? "Sem experiência"}
            onChange={(v) => onChange(changeExperience(e, v))}
            options={experienceOptions.map((v) => ({ value: v, label: v }))}
          />
          {e.terms.experiencePlan &&
            e.terms.experiencePlan !== "Sem experiência" && (
              <>
                <Field
                  label="Término da experiência"
                  type="date"
                  value={e.terms.probationEnd}
                  onChange={(v) => term("probationEnd", v)}
                />
                {e.terms.experiencePlan === "Dois períodos de 45 dias" && (
                  <>
                    <Field
                      label="Prorrogação prevista"
                      type="date"
                      value={e.terms.extensionEnd}
                      onChange={(v) => term("extensionEnd", v)}
                    />
                    <p className="text-xs sm:col-span-2">
                      A prorrogação não é efetivada automaticamente.
                    </p>
                  </>
                )}
              </>
            )}
        </>
      )}
      {e.type === "intern" && (
        <>
          <Field
            label="Instituição de ensino"
            value={e.terms.school}
            onChange={(v) => term("school", v)}
          />
          <Field
            label="Curso"
            value={e.terms.course}
            onChange={(v) => term("course", v)}
          />
          <Field
            label="Semestre"
            value={e.terms.semester}
            onChange={(v) => term("semester", v)}
          />
          <Choice
            label="Jornada semanal"
            value={e.terms.hours ?? ""}
            onChange={(v) => term("hours", v)}
            options={[
              { value: "20", label: "20h" },
              { value: "30", label: "30h" },
            ]}
          />
          <Field
            label="Data de término do estágio"
            type="date"
            value={e.end}
            onChange={(v) => onChange({ ...e, end: v })}
          />
          <p className="text-xs sm:col-span-2">
            Renovações dependem de confirmação do RH ao salvar a nova data.
          </p>
        </>
      )}
      {e.type === "pj" && (
        <>
          <Field
            label="CNPJ"
            value={e.terms.cnpj}
            onChange={(v) => term("cnpj", v)}
          />
        </>
      )}
    </div>
  );
}
export function BankFields({
  contractType,
  value,
  onChange,
}: {
  contractType: import("../model").ContractType;
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  return (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      {Object.entries(bankLabelsFor(contractType)).map(([key, label]) =>
        key === "pixType" || key === "type" ? (
          <Choice
            key={key}
            label={label}
            value={
              key === "pixType" && value[key] === "Aleatória"
                ? "Chave aleatória"
                : (value[key] ?? "")
            }
            onChange={(v) => onChange({ ...value, [key]: v })}
            options={(key === "pixType"
              ? pixOptionsFor(contractType)
              : ["Corrente", "Poupança", "Pagamento"]
            ).map((v) => ({ value: v, label: v }))}
          />
        ) : (
          <Field
            key={key}
            label={label}
            value={value[key]}
            onChange={(v) => onChange({ ...value, [key]: v })}
          />
        ),
      )}
    </div>
  );
}
