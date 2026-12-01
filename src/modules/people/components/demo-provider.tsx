"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useLocalDemo } from "@/modules/local-demo/use-local-demo";
import {
  initialRegistry,
  current,
  today,
  validateRecord,
  type Registry,
  type PersonRecord,
} from "../registry";
type Store = {
  people: PersonRecord[];
  settings: Registry["settings"];
  settingsHistory: Registry["settingsHistory"];
  organizationId: string;
  canEdit: boolean;
  author: string;
  save: (p: PersonRecord, title?: string) => string;
  configure: (s: Registry["settings"]) => void;
};
const Context = createContext<Store | null>(null);
export function DemoProvider({
  organizationId,
  canEdit,
  children,
  persistenceKey,
  author = "RH demonstrativo",
}: {
  organizationId: string;
  canEdit: boolean;
  children: ReactNode;
  persistenceKey: string;
  author?: string;
}) {
  const { value, setValue, ready, error } = useLocalDemo(
    `people-registry-v1:${persistenceKey}`,
    initialRegistry(organizationId),
    (v) => ({
      ...v,
      settingsHistory: v.settingsHistory ?? [],
      people: v.people.filter((p) => p.organizationId === organizationId),
    }),
  );
  function save(p: PersonRecord, title = "Cadastro atualizado") {
    if (!ready || !canEdit)
      return "Edição disponível somente para RH e Diretoria.";
    const problem = validateRecord(p, value, organizationId);
    if (problem) return problem;
    const before = value.people.find((x) => x.id === p.id);
    const at = new Date().toISOString();
    const changes = before
      ? Object.entries({
          name: "Nome",
          personal: "Dados pessoais",
          email: "E-mail",
          phone: "Telefone",
          displayName: "Nome de preferência",
          photo: "Foto",
          contact: "Contato",
          bank: "Dados bancários",
          custom: "Campos personalizados",
          documents: "Documentos",
          engagements: "Contratos",
        })
          .filter(
            ([k]) =>
              JSON.stringify(before[k as keyof PersonRecord]) !==
              JSON.stringify(p[k as keyof PersonRecord]),
          )
          .map(([, label]) => label)
      : ["Novo cadastro"];
    if (before) {
      for (const c of p.engagements) {
        const old = before.engagements.find((e) => e.id === c.id);
        if (!old) {
          changes.push(`Novo contrato: ${c.type.toUpperCase()} · ${c.start}`);
          continue;
        }
        for (const [key, label] of [
          ["position", "Cargo"],
          ["department", "Setor"],
          ["unit", "Unidade"],
          ["leader", "Responsável"],
          ["end", "Fim da vigência"],
        ] as const) {
          if (old[key] !== c[key])
            changes.push(
              `${label}: ${old[key] || "Não informado"} → ${c[key] || "Não informado"}`,
            );
        }
        if (old.terms.amount !== c.terms.amount)
          changes.push(
            `Valor do contrato: ${old.terms.amount || "Não informado"} → ${c.terms.amount || "Não informado"}`,
          );
      }
    }
    const saved = {
      ...p,
      history: [
        ...(before?.history ?? []),
        {
          id: crypto.randomUUID(),
          date: at.slice(0, 10),
          title,
          description: `${changes.join(", ") || "Cadastro conferido"} · ${author} · ${new Date(at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
          origin: "simulation" as const,
        },
      ],
      snapshots: before
        ? [
            ...before.snapshots,
            {
              at,
              author,
              contracts: structuredClone(before.engagements),
              personal: structuredClone(before.personal),
              custom: structuredClone(before.custom),
              fields: structuredClone(value.settings.fields),
            },
          ]
        : p.snapshots,
    };
    setValue((s) => ({
      ...s,
      people: before
        ? s.people.map((x) => (x.id === p.id ? saved : x))
        : [...s.people, saved],
    }));
    return "";
  }
  return (
    <Context
      value={{
        people: value.people,
        settings: value.settings,
        settingsHistory: value.settingsHistory,
        organizationId,
        canEdit,
        author,
        save,
        configure: (s) => {
          if (canEdit && ready)
            setValue((v) => ({
              ...v,
              people: v.people.map((person) => {
                const active = current(person);
                if (!active) return person;
                const updated = { ...active };
                for (const [collection, field] of [
                  ["sectors", "department"],
                  ["positions", "position"],
                  ["units", "unit"],
                ] as const) {
                  const old = v.settings[collection].find(
                    (item) => item.name === active[field],
                  );
                  const renamed =
                    old && s[collection].find((item) => item.id === old.id);
                  if (renamed) updated[field] = renamed.name;
                }
                if (JSON.stringify(updated) === JSON.stringify(active))
                  return person;
                const at = new Date().toISOString();
                return {
                  ...person,
                  engagements: person.engagements.map((e) =>
                    e.id === active.id ? updated : e,
                  ),
                  snapshots: [
                    ...person.snapshots,
                    {
                      at,
                      author,
                      contracts: structuredClone(person.engagements),
                      personal: structuredClone(person.personal),
                      custom: structuredClone(person.custom),
                      fields: structuredClone(v.settings.fields),
                    },
                  ],
                  history: [
                    ...person.history,
                    {
                      id: crypto.randomUUID(),
                      date: today(),
                      title: "Configuração renomeada",
                      description: `${active.department} / ${active.position} / ${active.unit} → ${updated.department} / ${updated.position} / ${updated.unit} · ${author}`,
                      origin: "simulation" as const,
                    },
                  ],
                };
              }),
              settings: s,
              settingsHistory: [
                ...v.settingsHistory,
                {
                  at: new Date().toISOString(),
                  author,
                  settings: structuredClone(v.settings),
                },
              ],
            }));
        },
      }}
    >
      <p className="mb-5 rounded-xl border border-orange-100 bg-orange-50 px-4 py-2 text-xs">
        Dados fictícios · Salvos apenas neste navegador, sem sincronização. Use
        somente informações demonstrativas.
      </p>
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {!canEdit ? (
        <p>Acesso exclusivo de RH e Diretoria.</p>
      ) : !ready ? (
        <p role="status">Carregando cadastros…</p>
      ) : (
        children
      )}
    </Context>
  );
}
export function usePeopleDemo() {
  const c = useContext(Context);
  if (!c) throw new Error("Cadastros indisponíveis.");
  return c;
}
