"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Upload } from "@/modules/academy/components";
import { PersonDocuments } from "./person-documents";
import { documentChange } from "../document-model";
import { usePeopleDemo } from "./demo-provider";
import { Field, Choice, Panel, Photo } from "./registry-ui";
import { ProfessionalFields, BankFields } from "./professional-fields";
import { initialInternEnd } from "../professional";
import { emptyRecord, latest, types, type PersonRecord } from "../registry";
import { peoplePath, type ContractType } from "../model";
export function PersonForm({ personId }: { personId?: string }) {
  const store = usePeopleDemo();
  const router = useRouter();
  const existing = store.people.find((p) => p.id === personId);
  const [p, set] = useState<PersonRecord>(() =>
    structuredClone(
      existing
        ? {
            ...existing,
            email: existing.email || existing.contact.personalEmail || "",
          }
        : emptyRecord(store.organizationId),
    ),
  );
  const [chosen, setChosen] = useState(!!existing);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [cepStatus, setCepStatus] = useState("");
  const cepRequest = useRef(0);
  const e = latest(p)!;
  const fields = (
    section: "personal" | "contact",
    items: [string, string, string?][],
  ) =>
    items.map(([key, label, type]) => (
      <Field
        key={key}
        label={label}
        type={type}
        value={p[section][key]}
        onChange={(v) => set({ ...p, [section]: { ...p[section], [key]: v } })}
      />
    ));
  async function lookupCep(v: string) {
    const cep = v.replace(/\D/g, "");
    const request = ++cepRequest.current;
    set((current) => ({
      ...current,
      contact: { ...current.contact, postal: v },
    }));
    if (cep.length !== 8) {
      setCepStatus("");
      return;
    }
    setCepStatus("Consultando CEP…");
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw Error();
      const data = await r.json();
      if (request !== cepRequest.current) return;
      if (data.erro) throw Error();
      set((current) => ({
        ...current,
        contact: {
          ...current.contact,
          street: data.logradouro ?? "",
          district: data.bairro ?? "",
          city: data.localidade ?? "",
          state: data.uf ?? "",
        },
      }));
      setCepStatus("");
    } catch {
      if (request === cepRequest.current)
        setCepStatus(
          "Não foi possível consultar o CEP. Preencha o endereço manualmente.",
        );
    }
  }
  if (personId && !existing) return <p>Cadastro não encontrado.</p>;
  function choose(type: ContractType) {
    set({
      ...p,
      engagements: p.engagements.map((c) =>
        c.id === e.id
          ? {
              ...c,
              type,
              position:
                type === "clt"
                  ? ""
                  : type === "intern"
                    ? "Estágio"
                    : "Prestação de serviços",
              unit: c.unit || "Sede",
              end: type === "intern" ? initialInternEnd(c.start) : undefined,
              terms: type === "intern" ? { hours: "30" } : {},
              detail: "",
            }
          : c,
      ),
    });
    setChosen(true);
  }
  const steps = [
    "Dados pessoais",
    "Contato",
    "Informações profissionais",
    "Dados bancários",
    "Documentos",
    "Conferir e salvar",
  ];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">
          {existing ? "Editar cadastro" : "Novo cadastro"}
        </h1>
        <Button asChild variant="outline">
          <Link href={existing ? `${peoplePath}/${p.id}` : peoplePath}>
            Cancelar
          </Link>
        </Button>
      </header>
      {!chosen ? (
        <Panel>
          <h2 className="mb-5 text-lg font-semibold">Selecione o vínculo</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {Object.entries(types).map(([type, label]) => (
              <Button
                key={type}
                variant="outline"
                className="h-24 text-lg"
                onClick={() => choose(type as ContractType)}
              >
                {label}
              </Button>
            ))}
          </div>
        </Panel>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-medium text-orange-800">
              {types[e.type]}
            </span>
            {!existing && (
              <Button variant="ghost" onClick={() => setChosen(false)}>
                Alterar vínculo
              </Button>
            )}
          </div>
          <nav aria-label="Etapas do cadastro" className="flex flex-wrap gap-2">
            {steps.map((label, i) => (
              <Button
                key={label}
                variant={step === i ? "default" : "outline"}
                onClick={() => {
                  setStep(i);
                  setError("");
                }}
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
              if (
                existing &&
                e.type === "intern" &&
                e.end &&
                (latest(existing)?.end ?? "") < e.end &&
                !window.confirm(
                  "Confirmar a renovação do estágio até " +
                    e.end.split("-").reverse().join("/") +
                    "?",
                )
              )
                return;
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
                  <div className="mb-6 flex items-center gap-4">
                    <Photo person={p} />
                    <Upload
                      label="Foto"
                      accept="image/png,image/jpeg,image/webp"
                      onFile={(f) => set({ ...p, photo: f.url })}
                    />
                  </div>
                  <div className="grid items-start gap-5 sm:grid-cols-2">
                    <Field
                      label="Nome completo"
                      value={p.name}
                      required
                      onChange={(v) => set({ ...p, name: v })}
                    />
                    <Field
                      label="Nome de preferência"
                      value={p.displayName}
                      onChange={(v) => set({ ...p, displayName: v })}
                    />
                    {fields("personal", [
                      ["birth", "Nascimento", "date"],
                      ["nationality", "Nacionalidade"],
                      ["marital", "Estado civil"],
                      ...(e.type === "clt"
                        ? [
                            [
                              "dependents",
                              "Dependentes (se houver)",
                              "number",
                            ] as [string, string, string],
                          ]
                        : []),
                      ["identity", "RG"],
                      ["cpf", "CPF"],
                    ])}
                  </div>
                </>
              ) : step === 1 ? (
                <div className="grid items-start gap-5 sm:grid-cols-2">
                  <Field
                    label="E-mail"
                    value={p.email}
                    type="email"
                    onChange={(v) => set({ ...p, email: v })}
                  />
                  <Field
                    label="Telefone"
                    value={p.phone}
                    onChange={(v) => set({ ...p, phone: v })}
                  />
                  <Field
                    label="CEP"
                    value={p.contact.postal}
                    onChange={lookupCep}
                  />
                  {fields("contact", [
                    ["street", "Logradouro"],
                    ["number", "Número"],
                    ["complement", "Complemento"],
                    ["district", "Bairro"],
                    ["city", "Cidade"],
                    ["state", "Estado"],
                    ["country", "País"],
                  ])}
                </div>
              ) : step === 2 ? (
                <ProfessionalFields
                  value={e}
                  personId={p.id}
                  onChange={(next) =>
                    set({
                      ...p,
                      engagements: p.engagements.map((c) =>
                        c.id === next.id ? next : c,
                      ),
                    })
                  }
                />
              ) : step === 3 ? (
                <BankFields
                  contractType={e.type}
                  value={p.bank}
                  onChange={(bank) => set({ ...p, bank })}
                />
              ) : step === 4 ? (
                <>
                  <p className="mb-4 text-sm">Anexos opcionais.</p>
                  <PersonDocuments
                    compact
                    person={p}
                    settings={store.settings}
                    scope={store.documentScope}
                    onAction={(action) => {
                      const r = documentChange(
                        p,
                        store.settings,
                        store.documentScope,
                        action,
                      );
                      if ("error" in r) return r.error;
                      set(r.person);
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
                    {types[e.type]}
                    {e.department ? " · " + e.department : ""}
                  </p>
                  <p className="text-sm">
                    Confira as etapas antes de salvar. Informações opcionais
                    podem ser completadas depois.
                  </p>
                </div>
              )}
              {step === 1 && cepStatus && (
                <p role="status" className="mt-3 text-xs">
                  {cepStatus}
                </p>
              )}
              {step < 3 && (
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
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
                          label={f.name}
                          value={p.custom[f.id] ?? ""}
                          onChange={(v) =>
                            set({ ...p, custom: { ...p.custom, [f.id]: v } })
                          }
                          options={(f.type === "boolean"
                            ? ["Sim", "Não"]
                            : (f.options ?? "").split(",").map((v) => v.trim())
                          ).map((v) => ({ value: v, label: v }))}
                        />
                      ) : (
                        <Field
                          key={f.id}
                          label={f.name}
                          type={
                            f.type === "long"
                              ? "textarea"
                              : f.type === "date" || f.type === "number"
                                ? f.type
                                : "text"
                          }
                          value={p.custom[f.id]}
                          onChange={(v) =>
                            set({ ...p, custom: { ...p.custom, [f.id]: v } })
                          }
                        />
                      ),
                    )}
                </div>
              )}
              {step === 2 && (
                <div className="mt-5">
                  <Field
                    label="Observações"
                    type="textarea"
                    value={e.detail}
                    onChange={(detail) =>
                      set({
                        ...p,
                        engagements: p.engagements.map((c) =>
                          c.id === e.id ? { ...c, detail } : c,
                        ),
                      })
                    }
                  />
                </div>
              )}
            </Panel>
            {error && (
              <p role="alert" className="mt-4 text-sm text-red-700">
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
                {step === 5 ? "Conferir e salvar" : "Continuar"}
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
