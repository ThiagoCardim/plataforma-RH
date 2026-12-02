"use client";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { settingUsage } from "../setting-usage";
import { useLocalDemo } from "@/modules/local-demo/use-local-demo";
import {
  initialRegistry,
  current,
  today,
  validateRecord,
  type Registry,
  type PersonRecord,
} from "../registry";
import {
  documentChange,
  upgradeDocuments,
  type DocumentAction,
} from "../document-model";
import type { DocumentsContext } from "../document-scope";
import { seedDocumentExamples } from "../document-fixtures";
import {
  documentNotifications,
  documentsEvent,
} from "../document-notifications";
type Store = {
  people: PersonRecord[];
  settings: Registry["settings"];
  settingsHistory: Registry["settingsHistory"];
  organizationId: string;
  canEdit: boolean;
  author: string;
  documentScope: DocumentsContext;
  dispatchDocument: (
    personId: string,
    action: DocumentAction,
    ownView?: boolean,
  ) => string;
  save: (p: PersonRecord, title?: string) => string;
  configure: (s: Registry["settings"]) => string;
};
const Context = createContext<Store | null>(null);
export function DemoProvider({
  organizationId,
  canEdit,
  children,
  author = "RH demonstrativo",
  documentScope,
}: {
  organizationId: string;
  canEdit: boolean;
  children: ReactNode;
  author?: string;
  documentScope: DocumentsContext;
}) {
  const seed = initialRegistry(organizationId);
  if (documentScope.mode === "self") {
    const own = seed.people.find(
      (p) => p.engagements.at(-1)?.type === documentScope.contract,
    )!;
    seed.people = [
      {
        ...own,
        id: documentScope.ownPersonId,
        name: "Profissional demonstrativo",
        displayName: "Meu cadastro",
        source: { professionalId: documentScope.ownPersonId },
        engagements: own.engagements.map((e) => ({
          ...e,
          leaderId: "",
          leader: "",
        })),
      },
    ];
  }
  const { value, setValue, ready, error } = useLocalDemo(
    documentScope.storageKey,
    seedDocumentExamples(seed),
    (v) => {
      const upgraded = upgradeDocuments(v);
      return {
        ...upgraded,
        people: upgraded.people.filter(
          (p) =>
            p.organizationId === organizationId &&
            (documentScope.mode === "management" ||
              p.id === documentScope.ownPersonId),
        ),
      };
    },
  );
  useEffect(() => {
    if (ready)
      window.dispatchEvent(
        new CustomEvent(documentsEvent, {
          detail: {
            key: documentScope.storageKey,
            items: documentNotifications(value, documentScope),
          },
        }),
      );
  }, [value, ready, documentScope]);
  function dispatchDocument(
    personId: string,
    action: DocumentAction,
    ownView = false,
  ) {
    if (!ready) return "Aguarde o carregamento dos documentos.";
    const person = value.people.find((p) => p.id === personId);
    if (!person) return "Cadastro indisponível.";
    const result = documentChange(
      person,
      value.settings,
      ownView ? { ...documentScope, mode: "self" } : documentScope,
      action,
    );
    if ("error" in result) return result.error;
    setValue((s) => ({
      ...s,
      people: s.people.map((p) =>
        p.id === personId
          ? {
              ...result.person,
              history: [
                ...p.history,
                {
                  id: crypto.randomUUID(),
                  date: today(),
                  title: "Documentos atualizados",
                  description: `${
                    {
                      request: "Solicitação de documento",
                      create: "Documento adicionado",
                      upload: "Arquivo enviado",
                      edit: "Informações editadas",
                      review: "Conferência registrada",
                      archive: "Documento arquivado",
                      remove: "Documento removido",
                      "invoice-config": "Prazo de nota fiscal atualizado",
                    }[action.kind]
                  } · ${author}`,
                  origin: "simulation" as const,
                },
              ],
            }
          : p,
      ),
    }));
    return "";
  }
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
        documentScope,
        dispatchDocument,
        save,
        configure: (s) => {
          if (!canEdit) return "Edição exclusiva de RH e Diretoria.";
          if (!ready) return "Aguarde o carregamento das configurações.";
          for (const key of Object.keys(
            value.settings,
          ) as (keyof Registry["settings"])[]) {
            for (const item of value.settings[key].filter(
              (item) => !s[key].some((next) => next.id === item.id),
            )) {
              const reason = settingUsage(
                key,
                item,
                value.settings,
                value.people,
                value.settingsHistory,
              );
              if (reason) return `${reason} Apenas a desativação é permitida.`;
            }
          }
          setValue((v) => ({
            ...v,
            people: v.people.map((original) => {
              const person = {
                ...original,
                documents: original.documents.map((doc) => {
                  const before = v.settings.documents.find(
                    (t) => t.id === doc.requirementId,
                  );
                  const after = s.documents.find(
                    (t) => t.id === doc.requirementId,
                  );
                  if (!before || !after || doc.archivedAt) return doc;
                  const name = doc.name === before.name ? after.name : doc.name;
                  const categoryId =
                    doc.categoryId === before.categoryId
                      ? (after.categoryId ?? doc.categoryId)
                      : doc.categoryId;
                  if (name === doc.name && categoryId === doc.categoryId)
                    return doc;
                  return {
                    ...doc,
                    name,
                    categoryId,
                    history: [
                      ...doc.history,
                      {
                        at: new Date().toISOString(),
                        author,
                        action: "Tipo de documento atualizado",
                        details: `${doc.name} (${doc.categoryId}) → ${name} (${categoryId})`,
                      },
                    ],
                  };
                }),
              };
              const active =
                current(person) ??
                person.engagements.find((e) => e.start > today());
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
          return "";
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
      {!canEdit && documentScope.mode !== "self" ? (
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
