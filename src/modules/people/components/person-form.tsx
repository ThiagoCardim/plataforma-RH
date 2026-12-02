"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Upload } from "@/modules/academy/components";
import { PersonDocuments } from "./person-documents";
import { documentChange } from "../document-model";
import { usePeopleDemo } from "./demo-provider";
import { Field, Choice, Options, Panel, Photo } from "./registry-ui";
import {
  emptyRecord,
  latest,
  types,
  type PersonRecord,
  type Contract,
} from "../registry";
import { peoplePath, type ContractType } from "../model";
export const termFields: Record<ContractType, [string, string, string?][]> = {
  clt: [
    ["amount", "Salário bruto", "number"],
    ["hours", "Jornada semanal", "number"],
    ["mode", "Modalidade contratual"],
    ["commission", "Comissão"],
    ["probation", "Experiência"],
    ["probationEnd", "Fim da experiência", "date"],
  ],
  intern: [
    ["amount", "Bolsa-auxílio", "number"],
    ["hours", "Jornada semanal", "number"],
    ["school", "Instituição de ensino"],
    ["course", "Curso"],
    ["semester", "Semestre"],
    ["supervisor", "Supervisor"],
  ],
  pj: [
    ["cnpj", "CNPJ"],
    ["company", "Razão social"],
    ["amount", "Valor contratual", "number"],
    ["service", "Objeto do serviço"],
    ["payment", "Forma de pagamento"],
  ],
};
export function ContractFields({
  contract,
  onChange,
  personId,
  section = "all",
}: {
  contract: Contract;
  onChange: (e: Contract) => void;
  personId: string;
  section?: "all" | "professional" | "contract";
}) {
  const { settings, people } = usePeopleDemo();
  const put = (k: keyof Contract, v: string) =>
    onChange({ ...contract, [k]: v });
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {section !== "contract" && (
        <>
          <Choice
            label="Vínculo"
            value={contract.type}
            onChange={(v) => {
              if (v)
                onChange({ ...contract, type: v as ContractType, terms: {} });
            }}
            options={Object.entries(types).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <Field
            label="Data de ingresso"
            type="date"
            value={contract.start}
            onChange={(v) => put("start", v)}
            required
          />
          <Options
            label="Setor"
            items={settings.sectors}
            value={contract.department}
            onChange={(v) => put("department", v)}
          />
          <Options
            label="Cargo"
            items={settings.positions}
            value={contract.position}
            onChange={(v) => put("position", v)}
          />
          <Options
            label="Unidade"
            items={settings.units}
            value={contract.unit}
            onChange={(v) => put("unit", v)}
          />
          <Choice
            label="Responsável"
            value={contract.leaderId}
            onChange={(v) =>
              onChange({
                ...contract,
                leaderId: v,
                leader: people.find((p) => p.id === v)?.name ?? "",
              })
            }
            options={people
              .filter((p) => p.id !== personId)
              .map((p) => ({ value: p.id, label: p.name }))}
          />
        </>
      )}
      {section !== "professional" && (
        <>
          <Field
            label="Fim da vigência"
            value={contract.end}
            type="date"
            onChange={(v) => put("end", v)}
          />
          <Field
            label="Observações do contrato"
            type="textarea"
            value={contract.detail}
            onChange={(v) => put("detail", v)}
          />
          {termFields[contract.type].map(([key, label, type]) => (
            <Field
              key={key}
              label={label}
              type={type}
              value={contract.terms[key]}
              onChange={(v) =>
                onChange({
                  ...contract,
                  terms: { ...contract.terms, [key]: v },
                })
              }
            />
          ))}
        </>
      )}
    </div>
  );
}
export function PersonForm({ personId }: { personId?: string }) {
  const store = usePeopleDemo();
  const router = useRouter();
  const existing = store.people.find((p) => p.id === personId);
  const [p, set] = useState<PersonRecord>(() =>
    structuredClone(existing ?? emptyRecord(store.organizationId)),
  );
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  if (personId && !existing) return <p>Cadastro não encontrado.</p>;
  const e = latest(p)!;
  const setContract = (c: Contract) =>
    set({
      ...p,
      engagements: p.engagements.map((x) => (x.id === c.id ? c : x)),
    });
  const record = (
    section: "personal" | "contact",
    fields: [string, string, string?][],
  ) =>
    fields.map(([k, label, type]) => (
      <Field
        key={k}
        label={label}
        type={type}
        value={p[section][k]}
        onChange={(v) => set({ ...p, [section]: { ...p[section], [k]: v } })}
      />
    ));
  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="page-title">
          {existing ? "Editar cadastro" : "Novo cadastro"}
        </h1>
        <Button variant="outline" asChild>
          <Link href={existing ? `${peoplePath}/${p.id}` : peoplePath}>
            Cancelar
          </Link>
        </Button>
      </header>
      <nav aria-label="Etapas do cadastro" className="flex flex-wrap gap-2">
        {[
          "Dados pessoais",
          "Contato",
          "Informações profissionais",
          "Contrato",
          "Documentos",
          "Conferir",
        ].map((label, i) => (
          <Button
            key={label}
            variant={step === i ? "default" : "outline"}
            onClick={() => setStep(i)}
          >
            {i + 1}. {label}
          </Button>
        ))}
      </nav>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (step < 5) {
            setStep(step + 1);
            return;
          }
          const problem = store.save(
            p,
            existing ? "Cadastro atualizado" : "Novo cadastro",
          );
          setError(problem);
          if (!problem) router.push(`${peoplePath}/${p.id}`);
        }}
      >
        <Panel>
          {step === 0 ? (
            <>
              <div className="mb-6 flex items-center gap-5">
                <Photo person={p} />
                <Upload
                  label="Foto"
                  accept="image/png,image/jpeg,image/webp"
                  onFile={(f) => set({ ...p, photo: f.url })}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Nome completo"
                  value={p.name}
                  onChange={(v) => set({ ...p, name: v })}
                  required
                />
                <Field
                  label="Nome de preferência"
                  value={p.displayName}
                  onChange={(v) => set({ ...p, displayName: v })}
                />
                {record("personal", [
                  ["birth", "Nascimento", "date"],
                  ["nationality", "Nacionalidade"],
                  ["marital", "Estado civil"],
                  ["dependents", "Dependentes (se houver)", "number"],
                  ["identity", "RG / CIN"],
                  ["cpf", "CPF"],
                ])}
              </div>
            </>
          ) : step === 1 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="E-mail profissional"
                type="email"
                value={p.email}
                onChange={(v) => set({ ...p, email: v })}
              />
              <Field
                label="Telefone"
                value={p.phone}
                onChange={(v) => set({ ...p, phone: v })}
              />
              {record("contact", [
                ["personalEmail", "E-mail pessoal", "email"],
                ["otherPhone", "Outro telefone"],
                ["postal", "CEP"],
                ["street", "Logradouro"],
                ["number", "Número"],
                ["complement", "Complemento"],
                ["district", "Bairro"],
                ["city", "Cidade"],
                ["state", "Estado"],
                ["country", "País"],
                ["emergencyName", "Contato de emergência"],
                ["emergencyRelationship", "Parentesco"],
                ["emergencyPhone", "Telefone de emergência"],
              ])}
            </div>
          ) : step === 2 || step === 3 ? (
            <>
              <ContractFields
                contract={e}
                section={step === 2 ? "professional" : "contract"}
                personId={p.id}
                onChange={(c) => {
                  if (
                    existing &&
                    (c.type !== e.type ||
                      c.start !== e.start ||
                      c.end !== e.end)
                  ) {
                    setError(
                      "Para alterar o vínculo ou a vigência, use a aba Contratos.",
                    );
                    return;
                  }
                  setContract(c);
                }}
              />
              {existing && (
                <p className="mt-5 text-xs">
                  Novos vínculos e encerramentos são registrados na aba
                  Contratos.
                </p>
              )}
            </>
          ) : step === 4 ? (
            <>
              <p className="mb-4 text-sm">
                Você pode concluir o cadastro com documentos pendentes.
              </p>
              <PersonDocuments
                person={p}
                settings={store.settings}
                scope={store.documentScope}
                onAction={(action) => {
                  const result = documentChange(
                    p,
                    store.settings,
                    store.documentScope,
                    action,
                  );
                  if ("error" in result) return result.error;
                  set(result.person);
                  return "";
                }}
              />
            </>
          ) : (
            <div className="space-y-4">
              <Photo person={p} />
              <h2 className="text-xl font-semibold">
                {p.name || "Nome não informado"}
              </h2>
              <p>
                {types[e.type]} · {e.position || "Cargo não informado"} ·{" "}
                {e.department || "Setor não informado"}
              </p>
              <p className="text-sm">
                As informações opcionais podem ser completadas depois.
              </p>
            </div>
          )}
          {step < 3 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {store.settings.fields
                .filter(
                  (f) =>
                    f.active &&
                    f.contracts.includes(e.type) &&
                    f.section ===
                      [
                        "Dados pessoais",
                        "Contato",
                        "Informações profissionais",
                      ][step],
                )
                .map((f) =>
                  f.type === "select" || f.type === "boolean" ? (
                    <Choice
                      key={f.id}
                      label={f.name + (f.required ? " *" : "")}
                      value={p.custom[f.id] ?? ""}
                      onChange={(v) =>
                        set({ ...p, custom: { ...p.custom, [f.id]: v } })
                      }
                      options={(f.type === "boolean"
                        ? ["Sim", "Não"]
                        : (f.options ?? "")
                            .split(",")
                            .map((v) => v.trim())
                            .filter(Boolean)
                      ).map((v) => ({ value: v, label: v }))}
                    />
                  ) : (
                    <Field
                      key={f.id}
                      label={f.name}
                      type={
                        f.type === "long"
                          ? "textarea"
                          : f.type === "number" || f.type === "date"
                            ? f.type
                            : "text"
                      }
                      required={f.required}
                      value={p.custom[f.id]}
                      onChange={(v) =>
                        set({ ...p, custom: { ...p.custom, [f.id]: v } })
                      }
                    />
                  ),
                )}
            </div>
          )}
        </Panel>
        {error && (
          <p role="alert" className="my-4 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={!step}
            onClick={() => setStep(step - 1)}
          >
            Voltar
          </Button>
          <Button type="submit">
            {step === 5 ? "Salvar cadastro" : "Continuar"}
          </Button>
        </div>
      </form>
    </div>
  );
}
