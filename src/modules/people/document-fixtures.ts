import type { Registry } from "./registry";
import { contractOf, pendingDocument } from "./document-model";
/** Metadata and files are exclusively fictional; existing saved files are never reseeded. */
export function seedDocumentExamples(registry: Registry): Registry {
  const at = new Date().toISOString();
  const now = new Date();
  const date = (days: number) =>
    new Date(now.getTime() + days * 86400000).toISOString().slice(0, 10);
  return {
    ...registry,
    people: registry.people.map((p, i) => {
      const type = registry.settings.documents.find(
        (t) => t.active && t.contracts.includes(contractOf(p)),
      );
      if (!type) return p;
      const doc = pendingDocument(type, at);
      doc.id = `document-example-${p.id}`;
      if (i % 3 !== 2) {
        doc.status =
          registry.people.length === 1
            ? "Correção solicitada"
            : i % 3 === 0
              ? "Em análise"
              : "Correção solicitada";
        doc.comment =
          registry.people.length === 1 || i % 3 === 1
            ? "Envie uma cópia demonstrativa mais legível."
            : undefined;
        doc.versions = [
          {
            file: {
              id: `example-file-${p.id}`,
              name: "documento-ficticio.pdf",
              size: 720,
              type: "application/pdf",
              url: "/demo/people/documento-ficticio.pdf",
            },
            at,
            author: "Profissional · exemplo",
            source: "professional",
          },
        ];
        doc.expiresOn = date(i % 2 ? -2 : 15);
      }
      doc.history = [
        {
          at,
          author: "RH demonstrativo",
          action: "Documento solicitado",
          details: "Exemplo fictício para conferência.",
        },
      ];
      return { ...p, documents: [...p.documents, doc] };
    }),
  };
}
