"use client";
import { usePeopleDemo } from "./demo-provider";
import { PersonDocuments, Invoices } from "./person-documents";
export function MyDocuments() {
  const store = usePeopleDemo();
  const p = store.people.find((p) => p.id === store.documentScope.ownPersonId);
  return (
    <div className="space-y-6">
      <h1 className="page-title">Meu Espaço</h1>
      <h2 className="text-lg font-semibold">Meus documentos</h2>
      {p ? (
        <>
          <PersonDocuments
            person={p}
            settings={store.settings}
            scope={{ ...store.documentScope, mode: "self" }}
            onAction={(a) => store.dispatchDocument(p.id, a, true)}
          />
          {p.engagements.at(-1)?.type === "pj" && (
            <Invoices
              person={p}
              settings={store.settings}
              scope={{ ...store.documentScope, mode: "self" }}
              onAction={(a) => !store.dispatchDocument(p.id, a, true)}
            />
          )}
        </>
      ) : (
        <p>Cadastro demonstrativo indisponível.</p>
      )}
    </div>
  );
}
