"use client";
import { Folder, ArrowLeft, FileText, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, FileControls } from "./document-file-controls";
import type { Attachment } from "@/modules/documents/model";
import { FileCard } from "@/modules/documents/file-card";
import { Field, Choice, Panel } from "./registry-ui";
import type { PersonRecord, Settings } from "../registry";

import {
  contractOf,
  documentSituation,
  documentToday,
  restricted,
  visibleDocument,
  deadlineFor,
  invoiceMonths,
  type PersonnelDocument,
  type DocumentAction,
  type DocumentScope,
} from "../document-model";
const date = (value?: string) =>
  value
    ? new Date(
        value.length === 10 ? value + "T12:00:00Z" : value,
      ).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : "—";
function DocumentFile({
  version,
}: {
  version: PersonnelDocument["versions"][number];
}) {
  const f = version.file;
  return (
    <div>
      {f.url === "/demo/people/documento-ficticio.pdf" ? (
        <div className="rounded-xl border p-4">
          <p className="text-sm font-medium">{f.name}</p>
          <p className="mt-1 text-xs">PDF · Exemplo fictício</p>
          <div className="mt-3 flex gap-4 text-sm text-orange-700 underline">
            <a href={f.url} target="_blank" rel="noopener noreferrer">
              Visualizar
            </a>
            <a href={f.url} download={f.name}>
              Baixar
            </a>
          </div>
        </div>
      ) : (
        <FileCard file={f} />
      )}
      <p className="mt-2 text-xs">
        {version.author} · {date(version.at)}
      </p>
    </div>
  );
}
export function PersonDocuments({
  person,
  settings,
  scope,
  onAction,
  compact = false,
}: {
  compact?: boolean;
  person: PersonRecord;
  settings: Settings;
  scope: DocumentScope;
  onAction: (a: DocumentAction) => string;
}) {
  const [folder, setFolder] = useState("");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const manager = scope.mode === "management";
  const [message, setMessage] = useState("");
  const [showArchived, setArchived] = useState(false);
  const [newName, setNewName] = useState("");
  const [category, setCategory] = useState("");
  const [typeId, setType] = useState("");
  const [request, setRequest] = useState("");
  const [selectedFile, setSelectedFile] = useState<Attachment | null>(null);
  const type = contractOf(person);
  const categories = settings.categories.filter(
    (c) =>
      c.contracts.includes(type) &&
      (c.active || person.documents.some((d) => d.categoryId === c.id)),
  );
  const allowedTypes = settings.documents.filter(
    (t) =>
      t.active &&
      t.contracts.includes(type) &&
      !restricted(t.categoryId ?? "other", settings) &&
      (manager || t.professionalVisible),
  );
  const run = (a: DocumentAction) => {
    const error = onAction(a);
    setMessage(error || "Alterações salvas.");
    return !error;
  };
  return (
    <div className="space-y-4">
      {message && (
        <p role="status" className="rounded-xl border bg-orange-50 p-3 text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-sm">
          <span>
            {
              person.documents.filter(
                (d) =>
                  !d.archivedAt &&
                  d.categoryId !== "invoices" &&
                  visibleDocument(d, person, settings, scope) &&
                  d.versions.length,
              ).length
            }{" "}
            documentos
          </span>
          <span>
            {
              allowedTypes.filter(
                (t) =>
                  t.categoryId !== "invoices" &&
                  !person.documents.some(
                    (d) =>
                      !d.archivedAt &&
                      d.requirementId === t.id &&
                      d.versions.length,
                  ),
              ).length
            }{" "}
            pendências
          </span>
          <span>
            {
              person.documents.filter(
                (d) =>
                  !d.archivedAt &&
                  visibleDocument(d, person, settings, scope) &&
                  documentSituation(d) === "Vencido",
              ).length
            }{" "}
            vencidos
          </span>
        </div>
        <div className="flex gap-2">
          {manager && !compact && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setRequesting(!requesting)}
            >
              Solicitar documento
            </Button>
          )}
          <Button
            type="button"
            onClick={() => {
              setAdding(!adding);
              const t = allowedTypes.find(
                (t) => t.categoryId === (folder || "personal"),
              );
              setType(t?.id ?? "");
              setCategory(t?.categoryId ?? folder ?? "personal");
              setSelectedFile(null);
              setNewName("");
            }}
          >
            Adicionar documento
          </Button>
        </div>
      </div>
      {!compact && (
        <div className="flex flex-wrap items-center gap-4">
          <Input
            aria-label="Buscar documentos"
            placeholder="Buscar documentos"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setArchived(e.target.checked)}
            />
            Mostrar arquivados
          </label>
        </div>
      )}
      {manager && requesting && (
        <Panel>
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
            <Choice
              label="Solicitar documento"
              value={request}
              onChange={setRequest}
              options={allowedTypes
                .filter((t) => t.categoryId !== "invoices")
                .map((t) => ({ value: t.id, label: t.name }))}
            />
            <Button
              type="button"
              disabled={!request}
              onClick={() => {
                if (run({ kind: "request", typeId: request })) setRequest("");
              }}
            >
              Solicitar documento
            </Button>
          </div>
        </Panel>
      )}
      {adding && (
        <Panel>
          <details open>
            <summary className="cursor-pointer text-sm font-semibold">
              Anexar documento
            </summary>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Choice
                label="Tipo de documento"
                value={typeId}
                onChange={(v) => {
                  setType(v);
                  const t = allowedTypes.find((t) => t.id === v);
                  if (t) {
                    setCategory(t.categoryId ?? "other");
                    setNewName(t.name);
                  }
                }}
                options={[
                  ...allowedTypes
                    .filter((t) => t.categoryId !== "invoices")
                    .map((t) => ({ value: t.id, label: t.name })),
                  ...(manager
                    ? [{ value: "other", label: "Outro documento" }]
                    : []),
                ]}
              />
              {manager && typeId === "other" && (
                <>
                  <Field
                    label="Nome (opcional)"
                    value={newName}
                    onChange={setNewName}
                  />
                  <Choice
                    label="Categoria"
                    value={category}
                    onChange={setCategory}
                    options={categories
                      .filter(
                        (c) =>
                          c.active &&
                          c.id !== "invoices" &&
                          !restricted(c.id, settings),
                      )
                      .map((c) => ({ value: c.id, label: c.name }))}
                  />
                </>
              )}
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                <Upload label="Selecionar arquivo" onFile={setSelectedFile} />
                {selectedFile && (
                  <span className="text-sm">{selectedFile.name}</span>
                )}
                <Button
                  type="button"
                  disabled={!selectedFile || !typeId}
                  onClick={() => {
                    if (!selectedFile) return;
                    const t = allowedTypes.find((t) => t.id === typeId);
                    const existing =
                      t &&
                      person.documents.find(
                        (d) => !d.archivedAt && d.requirementId === t.id,
                      );
                    const success = existing
                      ? run({
                          kind: "upload",
                          id: existing.id,
                          file: selectedFile,
                        })
                      : run({
                          kind: "create",
                          typeId: t?.id,
                          name: t?.name || newName.trim() || selectedFile.name,
                          categoryId: t?.categoryId || category,
                          file: selectedFile,
                        });
                    if (success) {
                      setSelectedFile(null);
                      setAdding(false);
                      setFolder(t?.categoryId || category);
                    }
                  }}
                >
                  Adicionar arquivo
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setAdding(false);
                    setSelectedFile(null);
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </details>
        </Panel>
      )}
      {!compact && !folder && !search && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories
            .filter((c) => c.id !== "invoices")
            .map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setFolder(c.id)}
                className="rounded-2xl border bg-white p-5 text-left transition hover:border-orange-300 hover:shadow-sm"
              >
                <Folder className="mb-5 text-orange-500" size={34} />
                <h3 className="font-semibold">{c.name}</h3>
                <p className="mt-2 text-xs">
                  {restricted(c.id, settings)
                    ? "Acesso restrito"
                    : `${person.documents.filter((d) => d.categoryId === c.id && !d.archivedAt && visibleDocument(d, person, settings, scope)).filter((d) => d.versions.length).length} arquivos`}
                </p>
              </button>
            ))}
        </div>
      )}
      {folder && !compact && (
        <Button type="button" variant="ghost" onClick={() => setFolder("")}>
          <ArrowLeft size={16} />
          Todas as pastas
        </Button>
      )}
      {categories
        .filter(
          (c) => c.id !== "invoices" && (compact || search || c.id === folder),
        )
        .map((c) => {
          const locked = restricted(c.id, settings);
          const docs = locked
            ? []
            : person.documents.filter(
                (d) =>
                  d.categoryId === c.id &&
                  (!search ||
                    d.name
                      .toLocaleLowerCase()
                      .includes(search.toLocaleLowerCase())) &&
                  (showArchived || !d.archivedAt) &&
                  visibleDocument(d, person, settings, scope),
              );
          const missing = locked
            ? []
            : allowedTypes.filter(
                (t) =>
                  t.categoryId === c.id &&
                  (!search ||
                    t.name
                      .toLocaleLowerCase()
                      .includes(search.toLocaleLowerCase())) &&
                  !person.documents.some(
                    (d) => d.requirementId === t.id && !d.archivedAt,
                  ),
              );
          if ((compact || !manager) && !docs.length && !missing.length)
            return null;
          return (
            <section key={c.id} className="rounded-2xl border bg-white">
              <details open>
                <summary className="cursor-pointer list-inside px-5 py-4 text-sm font-semibold">
                  {c.name}
                  {locked
                    ? " · Acesso restrito"
                    : ` · ${docs.length + missing.length}`}
                  {!c.active ? " · Inativa" : ""}
                </summary>
                <div className="space-y-4 border-t p-5">
                  {locked ? (
                    <p className="text-sm">
                      Acesso bloqueado. A autorização específica para saúde
                      ocupacional ainda não foi configurada.
                    </p>
                  ) : (
                    <>
                      {missing.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed p-4"
                        >
                          <div>
                            <p className="text-sm font-medium">{t.name}</p>
                            <span className="text-xs text-orange-700">
                              Pendente
                              {t.admissionRequired
                                ? " · Solicitado na admissão"
                                : ""}
                            </span>
                          </div>
                          <Upload
                            label="Enviar arquivo"
                            onFile={(file) =>
                              run({
                                kind: "create",
                                typeId: t.id,
                                name: t.name,
                                categoryId: c.id,
                                file,
                              })
                            }
                          />
                        </div>
                      ))}
                      {docs.map((d) => (
                        <DocumentRow
                          key={d.id}
                          document={d}
                          settings={settings}
                          scope={scope}
                          onAction={run}
                          compact={compact}
                        />
                      ))}
                      {!missing.length && !docs.length && (
                        <p className="text-sm">
                          Nenhum documento nesta categoria.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </details>
            </section>
          );
        })}
    </div>
  );
}
function DocumentRow({
  document: d,
  settings,
  scope,
  onAction,
  compact,
}: {
  document: PersonnelDocument;
  settings: Settings;
  scope: DocumentScope;
  onAction: (a: DocumentAction) => boolean;
  compact: boolean;
}) {
  const file = d.versions.at(-1)?.file;
  const canRemove =
    !d.archivedAt &&
    (scope.mode === "management" ||
      (d.status !== "Aprovado" &&
        d.versions.at(-1)?.source === "professional"));
  return (
    <article className="rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-orange-50 text-orange-600">
          <FileText size={21} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{d.name}</h3>
          {file && <p className="mt-1 break-all text-xs">{file.name}</p>}
          <span
            className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs ${file ? "bg-emerald-50 text-emerald-800" : "bg-orange-50 text-orange-800"}`}
          >
            {d.archivedAt
              ? "Removido / arquivado"
              : file
                ? "Enviado"
                : "Pendente"}
          </span>
          {file && !d.archivedAt && (
            <span className="ml-2 text-xs">{documentSituation(d)}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {file && <FileControls file={file} />}
          {!d.archivedAt && (
            <Upload
              label={file ? "Substituir" : "Adicionar arquivo"}
              onFile={(file) => onAction({ kind: "upload", id: d.id, file })}
            />
          )}
          {canRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remover ${d.name}`}
              title="Remover documento"
              onClick={() => {
                if (
                  window.confirm(
                    `Remover ${d.name}? O histórico será preservado.`,
                  )
                )
                  onAction({ kind: "remove", id: d.id });
              }}
            >
              <Trash2 size={17} />
            </Button>
          )}
        </div>
      </div>
      {!compact && (
        <details className="mt-4">
          <summary className="cursor-pointer text-xs font-medium">
            Informações e conferência
          </summary>
          <div className="mt-3">
            <DocumentCard
              document={d}
              settings={settings}
              scope={scope}
              onAction={onAction}
            />
          </div>
        </details>
      )}
    </article>
  );
}
function DocumentCard({
  document: d,
  settings,
  scope,
  onAction,
}: {
  document: PersonnelDocument;
  settings: Settings;
  scope: DocumentScope;
  onAction: (a: DocumentAction) => boolean;
}) {
  const manager = scope.mode === "management";
  const [editing, setEditing] = useState(false);
  const [meta, setMeta] = useState({
    name: d.name,
    categoryId: d.categoryId,
    expiresOn: d.expiresOn ?? "",
    visible: d.visible,
  });
  const [comment, setComment] = useState("");
  const situation = documentSituation(d);
  return (
    <article
      className={`rounded-xl border p-4 ${d.archivedAt ? "bg-stone-50" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{d.name}</h3>
          <p className="mt-1 text-xs">
            {d.versions.length
              ? `Enviado em ${date(d.versions.at(-1)!.at)} · ${d.versions.at(-1)!.author}`
              : `Solicitado em ${date(d.requestedAt)}`}
            {d.expiresOn ? ` · Validade ${date(d.expiresOn)}` : ""}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs ${d.archivedAt ? "bg-stone-200" : situation === "Aprovado" ? "bg-emerald-50 text-emerald-800" : situation === "Vencido" || situation === "Correção solicitada" ? "bg-red-50 text-red-800" : "bg-orange-50 text-orange-800"}`}
        >
          {d.archivedAt
            ? "Arquivado"
            : situation === "Vencido"
              ? `Vencido · ${d.status}`
              : situation}
        </span>
      </div>
      {d.comment && (
        <p className="mt-3 rounded-lg bg-orange-50 p-3 text-sm">{d.comment}</p>
      )}
      {d.versions.length > 0 && (
        <div className="mt-4">
          <DocumentFile version={d.versions.at(-1)!} />
        </div>
      )}
      {!d.archivedAt && (
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <Upload
            label={d.versions.length ? "Substituir arquivo" : "Enviar arquivo"}
            onFile={(file) => onAction({ kind: "upload", id: d.id, file })}
          />
          {manager && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditing(!editing);
                  setMeta({
                    name: d.name,
                    categoryId: d.categoryId,
                    expiresOn: d.expiresOn ?? "",
                    visible: d.visible,
                  });
                }}
              >
                Editar informações
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  if (
                    window.confirm(
                      `Arquivar ${d.name}? As versões serão preservadas.`,
                    )
                  )
                    onAction({ kind: "archive", id: d.id });
                }}
              >
                Arquivar
              </Button>
            </>
          )}
        </div>
      )}
      {editing && !d.archivedAt && (
        <div className="mt-5 space-y-4 rounded-xl bg-stone-50 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Nome"
              value={meta.name}
              onChange={(name) => setMeta({ ...meta, name })}
            />
            <Choice
              label="Categoria"
              value={meta.categoryId}
              onChange={(categoryId) => setMeta({ ...meta, categoryId })}
              options={settings.categories
                .filter(
                  (c) =>
                    c.active &&
                    d.contracts.some((t) => c.contracts.includes(t)) &&
                    !restricted(c.id, settings) &&
                    (c.id === "invoices") === (d.categoryId === "invoices"),
                )
                .map((c) => ({ value: c.id, label: c.name }))}
            />
            <Field
              label="Validade (opcional)"
              type="date"
              value={meta.expiresOn}
              onChange={(expiresOn) => setMeta({ ...meta, expiresOn })}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={meta.visible}
                onChange={(e) =>
                  setMeta({ ...meta, visible: e.target.checked })
                }
              />
              Visível ao profissional
            </label>
          </div>
          <Button
            type="button"
            onClick={() => {
              if (onAction({ kind: "edit", id: d.id, ...meta }))
                setEditing(false);
            }}
          >
            Salvar informações
          </Button>
        </div>
      )}
      {manager && !d.archivedAt && d.versions.length > 0 && (
        <details className="mt-5 rounded-xl border border-orange-100 p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Conferir documento
          </summary>
          <Field
            label="Comentário da conferência"
            type="textarea"
            value={comment}
            onChange={setComment}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => {
                if (
                  onAction({
                    kind: "review",
                    id: d.id,
                    status: "Aprovado",
                    comment,
                  })
                )
                  setComment("");
              }}
            >
              Aprovar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (
                  onAction({
                    kind: "review",
                    id: d.id,
                    status: "Correção solicitada",
                    comment,
                  })
                )
                  setComment("");
              }}
            >
              Solicitar correção
            </Button>
          </div>
        </details>
      )}
      <details className="mt-4">
        <summary className="cursor-pointer text-xs font-medium">
          Versões e histórico ({d.versions.length})
        </summary>
        <div className="mt-3 space-y-3">
          {d.versions.slice(0, -1).map((v, i) => (
            <div key={`${v.at}-${i}`}>
              <p className="mb-2 text-xs">Versão {i + 1}</p>
              <DocumentFile version={v} />
            </div>
          ))}
          <ol className="space-y-2 border-l-2 border-orange-100 pl-3">
            {[...d.history].reverse().map((h, i) => (
              <li key={`${h.at}-${i}`} className="text-xs">
                <strong>{h.action}</strong> · {h.author} · {date(h.at)}
                <p className="mt-1 break-words">{h.details}</p>
              </li>
            ))}
          </ol>
        </div>
      </details>
    </article>
  );
}
export function Invoices({
  person: p,
  settings,
  scope,
  onAction,
}: {
  person: PersonRecord;
  settings: Settings;
  scope: DocumentScope;
  onAction: (a: DocumentAction) => boolean;
}) {
  const now = documentToday();
  const [year, setYear] = useState(now.slice(0, 4));
  const [selected, setSelected] = useState(now.slice(0, 7));
  const [day, setDay] = useState(String(p.invoiceConfig.day));
  const [offset, setOffset] = useState(String(p.invoiceConfig.offset));
  const [deadline, setDeadline] = useState("");
  const manager = scope.mode === "management";
  const months = invoiceMonths(p, Number(year));
  const competence = months.includes(selected)
    ? selected
    : (months.at(-1) ?? "");
  const notes = p.documents.filter(
    (d) =>
      !d.archivedAt &&
      d.categoryId === "invoices" &&
      d.competence === competence &&
      visibleDocument(d, p, settings, scope),
  );
  return (
    <Panel>
      <h2 className="mb-5 text-lg font-semibold">Notas fiscais</h2>
      {manager && (
        <details className="mb-5">
          <summary className="cursor-pointer text-sm font-medium">
            Configurar prazo de envio
          </summary>
          <div className="mt-4 grid items-end gap-3 sm:grid-cols-3">
            <Field
              label="Dia de vencimento (1 a 31)"
              type="number"
              value={day}
              onChange={setDay}
            />
            <Choice
              label="Mês do envio"
              value={offset}
              onChange={setOffset}
              options={[
                { value: "0", label: "Mesma competência" },
                { value: "1", label: "Mês seguinte" },
              ]}
            />
            <Button
              type="button"
              onClick={() =>
                onAction({
                  kind: "invoice-config",
                  day: Number(day),
                  offset: Number(offset),
                })
              }
            >
              Salvar prazo padrão
            </Button>
          </div>
        </details>
      )}
      <div className="mb-5 max-w-48">
        <Field
          label="Ano"
          type="number"
          value={year}
          onChange={(v) => {
            if (!v || v.length <= 4) setYear(v);
          }}
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {months.map((month) => {
          const docs = p.documents.filter(
            (d) =>
              d.competence === month &&
              d.categoryId === "invoices" &&
              !d.archivedAt &&
              visibleDocument(d, p, settings, scope),
          );
          const due = deadlineFor(p, month);
          const label =
            month > now.slice(0, 7)
              ? "Programado"
              : docs.some((d) => d.status === "Correção solicitada")
                ? "Correção solicitada"
                : docs.length && docs.every((d) => d.status === "Aprovado")
                  ? "Aprovado"
                  : docs.some((d) => d.versions.length)
                    ? "Em análise"
                    : due < now
                      ? "Atrasado"
                      : "Pendente";
          return (
            <button
              type="button"
              key={month}
              onClick={() => {
                setSelected(month);
                setDeadline("");
              }}
              className={`rounded-xl border p-3 text-left hover:border-orange-400 ${competence === month ? "border-orange-400 bg-orange-50" : ""}`}
            >
              <strong className="text-sm">
                {new Date(month + "-01T12:00:00Z").toLocaleDateString("pt-BR", {
                  month: "long",
                })}
              </strong>
              <p
                className={`mt-1 text-xs ${label === "Atrasado" ? "text-red-700" : ""}`}
              >
                {label} · {docs.length} nota(s)
                {docs.some(
                  (d) =>
                    d.versions[0] &&
                    new Intl.DateTimeFormat("en-CA", {
                      timeZone: "America/Sao_Paulo",
                    }).format(new Date(d.versions[0].at)) > due,
                ) && (
                  <span className="mt-1 block text-red-700">
                    Envio após o prazo
                  </span>
                )}
              </p>
            </button>
          );
        })}
      </div>
      {competence ? (
        <div className="mt-5 space-y-4">
          <h3 className="font-semibold">
            Competência {competence.split("-").reverse().join("/")}
          </h3>
          <p className="text-sm">
            Prazo de envio: {date(deadlineFor(p, competence))}
          </p>
          {manager && (
            <div className="flex flex-wrap items-end gap-3">
              <Field
                label="Prazo específico desta competência"
                type="date"
                value={deadline}
                onChange={setDeadline}
              />
              <Button
                type="button"
                variant="outline"
                disabled={!deadline}
                onClick={() =>
                  onAction({
                    kind: "invoice-config",
                    day: p.invoiceConfig.day,
                    offset: p.invoiceConfig.offset,
                    month: competence,
                    deadline,
                  })
                }
              >
                Salvar prazo
              </Button>
            </div>
          )}
          <Upload
            label="Anexar nota fiscal fictícia"
            onFile={(file) =>
              onAction({
                kind: "create",
                name: `Nota fiscal · ${competence}`,
                categoryId: "invoices",
                competence,
                file,
              })
            }
          />
          {notes.map((d) => (
            <DocumentCard
              key={d.id}
              document={d}
              settings={settings}
              scope={scope}
              onAction={onAction}
            />
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm">
          Não há competências de contrato PJ neste ano.
        </p>
      )}
    </Panel>
  );
}
