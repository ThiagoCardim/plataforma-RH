"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Upload } from "@/modules/academy/components";
import { FileCard } from "@/modules/documents/file-card";
import type { Attachment } from "@/modules/documents/model";
import { usePeopleDemo } from "./demo-provider";
import { Photo, Field, Panel, Choice } from "./registry-ui";
import { ContractFields, termFields } from "./person-form";
import {
  latest,
  status,
  today,
  types,
  type PersonRecord,
  type Contract,
} from "../registry";
import { peoplePath, formatDate } from "../model";
const tabs = [
  "Visão Geral",
  "Dados Pessoais",
  "Contratos",
  "Documentos",
  "Dados Bancários",
  "Histórico",
  "Acessos",
];
const personalLabels: Record<string, string> = {
  birth: "Nascimento",
  nationality: "Nacionalidade",
  marital: "Estado civil",
  dependents: "Dependentes",
  identity: "RG / CIN",
  cpf: "CPF",
};
const contactLabels: Record<string, string> = {
  personalEmail: "E-mail pessoal",
  otherPhone: "Outro telefone",
  postal: "CEP",
  street: "Logradouro",
  number: "Número",
  complement: "Complemento",
  district: "Bairro",
  city: "Cidade",
  state: "Estado",
  country: "País",
  emergencyName: "Contato de emergência",
  emergencyRelationship: "Parentesco",
  emergencyPhone: "Telefone de emergência",
};
const bankLabels: Record<string, string> = {
  bank: "Banco",
  holder: "Titular",
  pix: "Pix",
  branch: "Agência",
  account: "Conta",
  type: "Tipo de conta",
};
const dt = (v: string) =>
  new Date(v).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
const money = (v?: string) =>
  v
    ? new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(Number(v))
    : "Não informado";
function Data({ items }: { items: [string, string | undefined][] }) {
  return (
    <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-1 break-words text-sm font-medium">
            {value || "Não informado"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function PersonDetail({ personId }: { personId: string }) {
  const store = usePeopleDemo();
  const p = store.people.find((x) => x.id === personId);
  const [tab, setTab] = useState(tabs[0]);
  const [message, setMessage] = useState("");
  const [contract, setContract] = useState<Contract | null>(null);
  const [editingId, setEditingId] = useState("");
  const [bank, setBank] = useState<Record<string, string> | null>(null);
  const [documentName, setDocumentName] = useState("");
  if (!p)
    return (
      <Panel>
        <Link href={peoplePath}>Voltar para Colaboradores</Link>
        <p className="mt-5">Cadastro não encontrado.</p>
      </Panel>
    );
  const e = latest(p)!;
  const responsible =
    store.people.find((x) => x.id === e.leaderId)?.name || e.leader;
  function persist(next: PersonRecord, title: string) {
    const problem = store.save(next, title);
    setMessage(problem || "Alterações salvas.");
    return !problem;
  }
  const tenure = () => {
    const start = new Date(e.start + "T12:00:00Z");
    const now = new Date(today() + "T12:00:00Z");
    if (start > now) return "Ingresso programado";
    const end = e.end && e.end < today() ? new Date(e.end + "T12:00:00Z") : now;
    const months = Math.max(
      0,
      (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
        end.getUTCMonth() -
        start.getUTCMonth() -
        (end.getUTCDate() < start.getUTCDate() ? 1 : 0),
    );
    return months < 12
      ? `${months} ${months === 1 ? "mês" : "meses"} de vínculo`
      : `${Math.floor(months / 12)} ${Math.floor(months / 12) === 1 ? "ano" : "anos"} e ${months % 12} meses de vínculo`;
  };
  const addFile = (
    file: Attachment,
    requirementId?: string,
    replaceId?: string,
  ) => {
    const old = p.documents.find((d) => d.id === replaceId);
    const name =
      old?.name ??
      store.settings.documents.find((d) => d.id === requirementId)?.name ??
      documentName.trim();
    if (!name) {
      setMessage("Informe o nome do documento antes de adicionar o arquivo.");
      return;
    }
    const version = {
      file,
      at: new Date().toISOString(),
      author: store.author,
    };
    persist(
      {
        ...p,
        documents: old
          ? p.documents.map((d) =>
              d.id === old.id
                ? { ...d, versions: [...d.versions, version] }
                : d,
            )
          : [
              ...p.documents,
              {
                id: crypto.randomUUID(),
                name,
                requirementId,
                versions: [version],
              },
            ],
      },
      old ? "Documento substituído" : "Documento recebido",
    );
    setDocumentName("");
  };
  const custom = store.settings.fields.filter(
    (f) => (f.active && f.contracts.includes(e.type)) || p.custom[f.id],
  );
  return (
    <div className="space-y-5">
      <Button asChild variant="ghost">
        <Link href={peoplePath}>← Colaboradores</Link>
      </Button>
      <Panel>
        <header className="flex flex-wrap items-center gap-5">
          <Photo person={p} />
          <div className="flex-1">
            <h1 className="text-2xl font-semibold">
              {p.displayName || p.name}
            </h1>
            <p className="mt-1 text-sm">
              {e.position} · {e.department}
            </p>
            <p className="mt-2 text-xs">
              {types[e.type]} · {status(p)} · {tenure()} · Responsável:{" "}
              {responsible || "Não informado"}
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href={`${peoplePath}/${p.id}/editar`}>Editar cadastro</Link>
          </Button>
        </header>
      </Panel>
      <nav className="flex flex-wrap gap-2" aria-label="Ficha do colaborador">
        {tabs.map((t) => (
          <Button
            key={t}
            variant={tab === t ? "default" : "outline"}
            onClick={() => {
              setTab(t);
              setMessage("");
              setContract(null);
              setBank(null);
            }}
          >
            {t}
          </Button>
        ))}
      </nav>
      {message && (
        <p role="status" className="rounded-xl border bg-orange-50 p-3 text-sm">
          {message}
        </p>
      )}
      {tab === "Visão Geral" && (
        <>
          <Panel>
            <Data
              items={[
                ["Nome completo", p.name],
                ["Cargo", e.position],
                ["Setor", e.department],
                ["Unidade", e.unit],
                ["Responsável", responsible],
                ["Data de ingresso", formatDate(e.start)],
                ["E-mail", p.email],
                ["Telefone", p.phone],
                ["Cadastro", p.code],
              ]}
            />
          </Panel>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Contratos", p.engagements.length],
              ["Documentos", p.documents.length],
              ["Histórico", p.history.length],
            ].map(([label, count]) => (
              <button
                key={label}
                className="rounded-2xl border bg-white p-5 text-left hover:border-orange-300"
                onClick={() => setTab(String(label))}
              >
                <span className="text-sm">{label}</span>
                <strong className="mt-2 block text-3xl">{count}</strong>
              </button>
            ))}
          </div>
        </>
      )}
      {tab === "Dados Pessoais" && (
        <>
          <Panel>
            <h2 className="mb-5 font-semibold">Dados pessoais</h2>
            <Data
              items={Object.entries(personalLabels).map(([k, v]) => [
                v,
                k === "birth" ? formatDate(p.personal[k]) : p.personal[k],
              ])}
            />
          </Panel>
          <Panel>
            <h2 className="mb-5 font-semibold">Contato</h2>
            <Data
              items={[
                ["E-mail profissional", p.email],
                ["Telefone", p.phone],
                ...Object.entries(contactLabels).map(
                  ([k, v]): [string, string | undefined] => [v, p.contact[k]],
                ),
              ]}
            />
          </Panel>
          {custom.length > 0 && (
            <Panel>
              <h2 className="mb-5 font-semibold">Campos personalizados</h2>
              <Data
                items={custom.map((f) => [
                  f.name + (f.active ? "" : " (inativo)"),
                  p.custom[f.id],
                ])}
              />
            </Panel>
          )}
        </>
      )}
      {tab === "Contratos" && (
        <>
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditingId("");
                setContract({
                  id: crypto.randomUUID(),
                  type: e.type,
                  start: today(),
                  end: "",
                  position: e.position,
                  department: e.department,
                  unit: e.unit,
                  leader: e.leader,
                  leaderId: e.leaderId,
                  detail: "",
                  terms: {},
                });
                setMessage("");
              }}
            >
              Novo contrato
            </Button>
          </div>
          {[...p.engagements].reverse().map((c) => (
            <Panel key={c.id}>
              <div className="mb-5 flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    {types[c.type]} · {c.position}
                  </h2>
                  <p className="mt-1 text-sm">
                    {formatDate(c.start)} —{" "}
                    {c.end ? formatDate(c.end) : "Sem término definido"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingId(c.id);
                    setContract(structuredClone(c));
                    setMessage("");
                  }}
                >
                  Editar contrato
                </Button>
              </div>
              <Data
                items={[
                  ["Setor", c.department],
                  ["Observações", c.detail],
                  ["Unidade", c.unit],
                  ["Responsável", c.leader],
                  ...termFields[c.type].map(
                    ([k, label]): [string, string | undefined] => [
                      label,
                      k === "amount" ? money(c.terms[k]) : c.terms[k],
                    ],
                  ),
                ]}
              />
            </Panel>
          ))}
          {contract && (
            <Panel>
              <h2 className="mb-5 text-lg font-semibold">
                {editingId ? "Editar contrato" : "Novo contrato"}
              </h2>
              <ContractFields
                contract={contract}
                personId={p.id}
                onChange={(c) => {
                  if (
                    editingId &&
                    (c.type !== contract.type || c.start !== contract.start)
                  ) {
                    setMessage(
                      "Para mudar o vínculo ou registrar reingresso, encerre o contrato e crie outro.",
                    );
                    return;
                  }
                  setContract(c);
                }}
              />
              <div className="mt-5 flex gap-3">
                <Button
                  onClick={() => {
                    const next = {
                      ...p,
                      engagements: editingId
                        ? p.engagements.map((x) =>
                            x.id === editingId ? contract : x,
                          )
                        : [...p.engagements, contract],
                    };
                    if (
                      persist(
                        next,
                        editingId ? "Contrato atualizado" : "Novo contrato",
                      )
                    )
                      setContract(null);
                  }}
                >
                  Salvar contrato
                </Button>
                <Button variant="outline" onClick={() => setContract(null)}>
                  Cancelar
                </Button>
              </div>
            </Panel>
          )}
        </>
      )}
      {tab === "Documentos" && (
        <>
          <Panel>
            <h2 className="mb-5 font-semibold">
              Documentos solicitados · {types[e.type]}
            </h2>
            <div className="space-y-4">
              {store.settings.documents
                .filter((d) => d.active && d.contracts.includes(e.type))
                .map((d) => {
                  const received = p.documents.some(
                    (x) => x.requirementId === d.id,
                  );
                  return (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
                    >
                      <div>
                        <h3 className="text-sm font-medium">{d.name}</h3>
                        <span
                          className={`text-xs ${received ? "text-emerald-700" : "text-orange-700"}`}
                        >
                          {received ? "Recebido" : "Pendente"}
                        </span>
                      </div>
                      {!received && (
                        <Upload
                          label="Adicionar arquivo"
                          onFile={(f) => addFile(f, d.id)}
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </Panel>
          <Panel>
            <h2 className="mb-5 font-semibold">Adicionar documento</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Nome do documento"
                value={documentName}
                onChange={setDocumentName}
              />
              <Upload label="Arquivo" onFile={(f) => addFile(f)} />
            </div>
          </Panel>
          {p.documents.map((d) => (
            <Panel key={d.id}>
              <h2 className="mb-4 font-semibold">{d.name}</h2>
              <FileCard file={d.versions.at(-1)!.file} />
              <p className="my-3 text-xs">
                Versão {d.versions.length} · {dt(d.versions.at(-1)!.at)} ·{" "}
                {d.versions.at(-1)!.author}
              </p>
              <Upload
                label="Substituir arquivo"
                onFile={(f) => addFile(f, undefined, d.id)}
              />
              {d.versions.length > 1 && (
                <details className="mt-5">
                  <summary className="cursor-pointer text-sm font-medium">
                    Versões anteriores ({d.versions.length - 1})
                  </summary>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {d.versions.slice(0, -1).map((v, i) => (
                      <div key={v.at}>
                        <p className="mb-2 text-xs">
                          Versão {i + 1} · {dt(v.at)} · {v.author}
                        </p>
                        <FileCard file={v.file} />
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </Panel>
          ))}
        </>
      )}
      {tab === "Dados Bancários" && (
        <Panel>
          <div className="mb-6 flex justify-between">
            <h2 className="font-semibold">Dados bancários</h2>
            <Button variant="outline" onClick={() => setBank({ ...p.bank })}>
              Editar
            </Button>
          </div>
          {bank ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                {Object.entries(bankLabels).map(([k, label]) =>
                  k === "type" ? (
                    <Choice
                      key={k}
                      label={label}
                      value={bank[k] ?? ""}
                      onChange={(v) => setBank({ ...bank, [k]: v })}
                      options={["Corrente", "Poupança", "Pagamento"].map(
                        (v) => ({ value: v, label: v }),
                      )}
                    />
                  ) : (
                    <Field
                      key={k}
                      label={label}
                      value={bank[k]}
                      onChange={(v) => setBank({ ...bank, [k]: v })}
                    />
                  ),
                )}
              </div>
              <div className="mt-5 flex gap-3">
                <Button
                  onClick={() => {
                    if (persist({ ...p, bank }, "Dados bancários atualizados"))
                      setBank(null);
                  }}
                >
                  Salvar
                </Button>
                <Button variant="outline" onClick={() => setBank(null)}>
                  Cancelar
                </Button>
              </div>
            </>
          ) : (
            <Data
              items={Object.entries(bankLabels).map(([k, label]) => [
                label,
                p.bank[k],
              ])}
            />
          )}
        </Panel>
      )}
      {tab === "Histórico" && (
        <>
          <Panel>
            <ol className="space-y-6 border-l-2 border-orange-100 pl-5">
              {[...p.history].reverse().map((h) => (
                <li key={h.id}>
                  <p className="text-xs text-orange-700">
                    {formatDate(h.date)}
                  </p>
                  <h2 className="mt-1 font-semibold">{h.title}</h2>
                  <p className="mt-1 text-sm">{h.description}</p>
                </li>
              ))}
            </ol>
          </Panel>
          {[...p.snapshots].reverse().map((s, i) => (
            <Panel key={`${s.at}-${i}`}>
              <details>
                <summary className="cursor-pointer text-sm font-medium">
                  Cadastro anterior · {dt(s.at)} · {s.author}
                </summary>
                <div className="mt-5 space-y-5">
                  {s.contracts.map((c) => (
                    <div key={c.id}>
                      <h3 className="mb-3 font-semibold">
                        {types[c.type]} · {formatDate(c.start)} —{" "}
                        {c.end ? formatDate(c.end) : "Sem término definido"}
                      </h3>
                      <Data
                        items={[
                          ["Cargo", c.position],
                          ["Setor", c.department],
                          ["Observações", c.detail],
                          ["Unidade", c.unit],
                          ["Responsável", c.leader],
                          ...termFields[c.type].map(
                            ([k, label]): [string, string | undefined] => [
                              label,
                              k === "amount" ? money(c.terms[k]) : c.terms[k],
                            ],
                          ),
                        ]}
                      />
                    </div>
                  ))}
                  <Data
                    items={s.fields
                      .filter((f) => s.custom[f.id])
                      .map((f) => [
                        f.name + (f.active ? "" : " (inativo)"),
                        s.custom[f.id],
                      ])}
                  />
                </div>
              </details>
            </Panel>
          ))}
        </>
      )}
      {tab === "Acessos" && (
        <Panel>
          <h2 className="mb-5 font-semibold">Conta de acesso</h2>
          <Data
            items={[
              [
                "Situação",
                {
                  none: "Sem conta associada",
                  enabled: "Conta demonstrativa associada",
                  revoked: "Acesso People encerrado",
                  exception: "Exceção de acesso registrada",
                }[p.access],
              ],
              ["Cadastro profissional", p.code],
              [
                "Referência para Admissão e Onboarding",
                p.source.professionalId,
              ],
            ]}
          />
          <p className="mt-6 text-sm">
            O cadastro profissional é independente da conta. Esta demonstração
            não cria contas nem altera acessos reais.
          </p>
        </Panel>
      )}
    </div>
  );
}
