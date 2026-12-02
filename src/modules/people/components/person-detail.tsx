"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { usePeopleDemo } from "./demo-provider";
import { Photo, Panel } from "./registry-ui";
import { PersonDocuments, Invoices } from "./person-documents";
import { BankFields } from "./professional-fields";
import { bankLabelsFor, professionalItems } from "../professional";
import { latest, status, types, today } from "../registry";
import { peoplePath, formatDate } from "../model";
function Data({ items }: { items: [string, string | undefined][] }) {
  return (
    <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items
        .filter(([, v]) => v?.trim())
        .map(([label, v]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-medium">
              {v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? formatDate(v) : v}
            </dd>
          </div>
        ))}
    </dl>
  );
}
export function PersonDetail({ personId }: { personId: string }) {
  const store = usePeopleDemo();
  const p = store.people.find((p) => p.id === personId);
  const q = useSearchParams();
  const [tab, setTab] = useState(
    q.get("aba") === "Documentos" ? "Documentos" : "Visão Geral",
  );
  const [bank, setBank] = useState<Record<string, string> | null>(null);
  const [message, setMessage] = useState("");
  if (!p)
    return (
      <Panel>
        <Link href={peoplePath}>Voltar para Colaboradores</Link>
        <p>Cadastro não encontrado.</p>
      </Panel>
    );
  const e = latest(p)!;
  const tabs = [
    "Visão Geral",
    "Dados Pessoais",
    "Documentos",
    "Dados Bancários",
    ...(e.type === "pj" ? ["Notas Fiscais"] : []),
  ];
  const supervisor =
    store.people.find((x) => x.id === e.leaderId)?.name || e.leader;
  const tenure = Math.max(
    0,
    Math.floor(
      (Date.parse(today() + "T12:00:00Z") -
        Date.parse(e.start + "T12:00:00Z")) /
        86400000 /
        30.4375,
    ),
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
            <p className="mt-2 text-sm">
              {[
                types[e.type],
                status(p),
                e.type === "clt" ? e.position : "",
                e.department,
                supervisor ? "Supervisor: " + supervisor : "",
                tenure + " meses de vínculo",
              ]
                .filter(Boolean)
                .join(" · ")}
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
              setBank(null);
              setMessage("");
            }}
          >
            {t}
          </Button>
        ))}
      </nav>
      {message && (
        <p role="status" className="rounded-xl bg-orange-50 p-3 text-sm">
          {message}
        </p>
      )}
      {tab === "Visão Geral" && (
        <Panel>
          <Data items={professionalItems({ ...e, leader: supervisor })} />
          {store.settings.fields.some(
            (f) =>
              f.active &&
              f.section === "Informações profissionais" &&
              p.custom[f.id],
          ) && (
            <div className="mt-5">
              <Data
                items={store.settings.fields
                  .filter(
                    (f) =>
                      f.active &&
                      f.contracts.includes(e.type) &&
                      f.section === "Informações profissionais",
                  )
                  .map((f) => [f.name, p.custom[f.id]])}
              />
            </div>
          )}
        </Panel>
      )}
      {tab === "Dados Pessoais" && (
        <>
          <Panel>
            <Data
              items={[
                ["Nome completo", p.name],
                ["Nome de preferência", p.displayName],
                ...Object.entries({
                  birth: "Nascimento",
                  nationality: "Nacionalidade",
                  marital: "Estado civil",
                  ...(e.type === "clt" ? { dependents: "Dependentes" } : {}),
                  identity: "RG",
                  cpf: "CPF",
                }).map(([k, label]): [string, string | undefined] => [
                  label,
                  p.personal[k],
                ]),
              ]}
            />
          </Panel>
          <Panel>
            <Data
              items={[
                ["E-mail", p.email || p.contact.personalEmail],
                ["Telefone", p.phone],
                ...Object.entries({
                  otherPhone: "Outro telefone",
                  postal: "CEP",
                  street: "Logradouro",
                  number: "Número",
                  complement: "Complemento",
                  district: "Bairro",
                  city: "Cidade",
                  state: "Estado",
                  country: "País",
                }).map(([k, label]): [string, string | undefined] => [
                  label,
                  p.contact[k],
                ]),
              ]}
            />
          </Panel>
          {store.settings.fields.some(
            (f) =>
              f.active &&
              f.contracts.includes(e.type) &&
              f.section !== "Informações profissionais" &&
              p.custom[f.id],
          ) && (
            <Panel>
              <Data
                items={store.settings.fields
                  .filter(
                    (f) =>
                      f.active &&
                      f.contracts.includes(e.type) &&
                      f.section !== "Informações profissionais",
                  )
                  .map((f) => [f.name, p.custom[f.id]])}
              />
            </Panel>
          )}
        </>
      )}
      {tab === "Documentos" && (
        <PersonDocuments
          person={p}
          settings={store.settings}
          scope={store.documentScope}
          onAction={(a) => store.dispatchDocument(p.id, a)}
        />
      )}
      {tab === "Dados Bancários" && (
        <Panel>
          <div className="mb-5 flex justify-between">
            <h2 className="font-semibold">Dados bancários</h2>
            <Button variant="outline" onClick={() => setBank({ ...p.bank })}>
              Editar
            </Button>
          </div>
          {bank ? (
            <>
              <BankFields
                contractType={e.type}
                value={bank}
                onChange={setBank}
              />
              <div className="mt-5 flex gap-3">
                <Button
                  onClick={() => {
                    const error = store.save(
                      { ...p, bank },
                      "Dados bancários atualizados",
                    );
                    setMessage(error || "Dados bancários salvos.");
                    if (!error) setBank(null);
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
              items={Object.entries(bankLabelsFor(e.type)).map(([k, label]) => [
                label,
                p.bank[k],
              ])}
            />
          )}
        </Panel>
      )}
      {tab === "Notas Fiscais" && e.type === "pj" && (
        <Invoices
          person={p}
          settings={store.settings}
          scope={store.documentScope}
          onAction={(a) => {
            const error = store.dispatchDocument(p.id, a);
            setMessage(error || "Alterações salvas.");
            return !error;
          }}
        />
      )}
    </div>
  );
}
