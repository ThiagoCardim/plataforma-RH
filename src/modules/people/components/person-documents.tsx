"use client";
import { Folder, ArrowLeft, FileText, Trash2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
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
  person: PersonRecord;
  settings: Settings;
  scope: DocumentScope;
  onAction: (a: DocumentAction) => string;
  compact?: boolean;
}) {
  const [folder, setFolder] = useState("");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState("");
  const [showArchived, setArchived] = useState(false);
  const [typeId, setType] = useState("");
  const [newName, setName] = useState("");
  const [file, setFile] = useState<Attachment | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const manager = scope.mode === "management";
  const type = contractOf(person);
  useEffect(() => {
    if (!adding) return;
    const el = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    el?.showModal();
    return () => {
      el?.close();
      opener?.focus();
    };
  }, [adding]);
  const catalog = settings.documents.filter(
    (t) =>
      t.active &&
      settings.categories.some(
        (c) => c.id === t.categoryId && c.active && c.contracts.includes(type),
      ) &&
      t.contracts.includes(type) &&
      t.categoryId !== "invoices" &&
      (manager || t.professionalVisible),
  );
  const visible = person.documents.filter(
    (d) =>
      d.categoryId !== "invoices" &&
      visibleDocument(d, person, settings, scope) &&
      (showArchived || !d.archivedAt),
  );
  const files = visible.filter((d) => d.versions.length > 0);
  const requests = compact
    ? []
    : visible.filter((d) => !d.archivedAt && !d.versions.length);
  const folders = settings.categories.filter(
    (c) => c.id !== "invoices" && files.some((d) => d.categoryId === c.id),
  );
  const normalized = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase();
  const query = normalized(search.trim());
  const matching = (d: PersonnelDocument) =>
    !query ||
    normalized(
      d.name +
        " " +
        (d.versions.at(-1)?.file.name ?? "") +
        " " +
        (settings.categories.find((c) => c.id === d.categoryId)?.name ?? ""),
    ).includes(query);
  const fileCountFor = (id: string) =>
    files.filter((d) => d.categoryId === id).length;
  const activeCategory = settings.categories.find((c) => c.id === folder);
  const shownFiles = files.filter(
    (d) => (!folder || d.categoryId === folder) && matching(d),
  );
  const run = (a: DocumentAction) => {
    const error = onAction(a);
    setMessage(error || (compact ? "" : "Alterações salvas."));
    return !error;
  };
  return (
    <div className="space-y-4">
      {message && !adding && (
        <p role="status" className="rounded-xl bg-orange-50 p-3 text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-sm">
          <span>Arquivos: {files.filter((d) => !d.archivedAt).length}</span>
          {!compact && <span>Solicitações: {requests.length}</span>}
          <span>
            Vencidos:{" "}
            {
              files.filter(
                (d) => !d.archivedAt && documentSituation(d) === "Vencido",
              ).length
            }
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
              setType(
                catalog.find(
                  (t) => !restricted(t.categoryId ?? "other", settings),
                )?.id ?? "",
              );
              setFile(null);
              setName("");
              setMessage("");
              setAdding(true);
            }}
          >
            Adicionar documento
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="relative block w-full max-w-md">
          <Search
            aria-hidden="true"
            className="absolute left-3 top-3.5 size-4 text-muted-foreground"
          />
          <Input
            aria-label="Buscar categoria ou documento"
            placeholder="Buscar categoria ou documento"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </label>
        {!compact && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setArchived(e.target.checked)}
            />
            Mostrar arquivados
          </label>
        )}
      </div>
      {requesting && manager && !compact && (
        <Panel>
          <div className="flex flex-wrap items-end gap-3">
            <Choice
              label="Solicitar documento"
              value={typeId}
              onChange={setType}
              options={catalog
                .filter((t) => !restricted(t.categoryId ?? "other", settings))
                .map((t) => ({ value: t.id, label: t.name }))}
            />
            <Button
              type="button"
              disabled={!typeId}
              onClick={() => {
                if (run({ kind: "request", typeId })) setRequesting(false);
              }}
            >
              Solicitar
            </Button>
          </div>
        </Panel>
      )}
      {!folder && !query && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {folders.map((c) => (
            <button
              type="button"
              key={c.id}
              onClick={() => setFolder(c.id)}
              className="rounded-2xl border bg-white p-5 text-left transition hover:border-orange-400 hover:shadow-sm"
            >
              <Folder className="mb-4 text-orange-500" size={34} />
              <h3 className="font-semibold">{c.name}</h3>
              <p className="mt-2 text-xs">
                {fileCountFor(c.id)}{" "}
                {fileCountFor(c.id) === 1 ? "arquivo" : "arquivos"}
              </p>
            </button>
          ))}
        </div>
      )}
      {(folder || query) && (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setFolder("");
              setSearch("");
            }}
          >
            <ArrowLeft size={16} />
            Todas as pastas
          </Button>
          {activeCategory && (
            <h3 className="font-semibold">{activeCategory.name}</h3>
          )}
          <div className="space-y-3">
            {shownFiles.map((d) => (
              <DocumentRow
                key={d.id}
                document={d}
                settings={settings}
                scope={scope}
                onAction={run}
                compact={compact}
              />
            ))}
            {!shownFiles.length && (
              <p className="py-5 text-sm">Nenhum arquivo encontrado.</p>
            )}
          </div>
        </>
      )}
      {!files.length && !query && !folder && (
        <div className="rounded-2xl border border-dashed p-8 text-center">
          <Folder className="mx-auto mb-3 text-orange-400" size={30} />
          <p className="text-sm">Nenhum documento anexado.</p>
        </div>
      )}
      {!compact && requests.filter(matching).length > 0 && (
        <Panel>
          <h3 className="mb-4 font-semibold">Solicitações de documentos</h3>
          <div className="space-y-3">
            {requests.filter(matching).map((d) => (
              <DocumentRow
                key={d.id}
                document={d}
                settings={settings}
                scope={scope}
                onAction={run}
                compact={false}
              />
            ))}
          </div>
        </Panel>
      )}
      {adding && (
        <dialog
          ref={dialog}
          onCancel={() => setAdding(false)}
          aria-label="Adicionar documento"
          className="fixed inset-0 m-auto w-[min(520px,94vw)] max-h-[90dvh] overflow-y-auto rounded-2xl border bg-white p-6 shadow-xl backdrop:bg-black/40"
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Adicionar documento</h2>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Fechar inclusão"
              onClick={() => setAdding(false)}
            >
              <X size={18} />
            </Button>
          </div>
          <div className="space-y-4">
            <label className="grid gap-2 text-sm">
              Tipo de documento
              <select
                aria-label="Tipo de documento"
                className="h-11 w-full rounded-lg border bg-white px-3 text-sm"
                value={typeId}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="">Selecionar</option>
                {catalog.map((t) => (
                  <option
                    key={t.id}
                    value={t.id}
                    disabled={restricted(t.categoryId ?? "other", settings)}
                  >
                    {t.name}
                    {restricted(t.categoryId ?? "other", settings)
                      ? " · Acesso restrito"
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            <Field label="Nome (opcional)" value={newName} onChange={setName} />
            <Upload label="Selecionar arquivo" onFile={setFile} />
            {file && <p className="break-all text-sm">{file.name}</p>}
            {message && (
              <p role="status" className="text-sm text-red-700">
                {message}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdding(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={!file || !typeId}
                onClick={() => {
                  if (!file) return;
                  const t = catalog.find((t) => t.id === typeId);
                  if (!t) return;
                  const existing = person.documents.find(
                    (d) => d.requirementId === t.id && !d.archivedAt,
                  );
                  const ok = existing
                    ? run({ kind: "upload", id: existing.id, file })
                    : run({
                        kind: "create",
                        typeId: t.id,
                        name: newName.trim() || t.name,
                        categoryId: t.categoryId ?? "other",
                        file,
                      });
                  if (ok) {
                    setAdding(false);
                    setFile(null);
                    setFolder("");
                    setSearch("");
                  }
                }}
              >
                Adicionar arquivo
              </Button>
            </div>
          </div>
        </dialog>
      )}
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
