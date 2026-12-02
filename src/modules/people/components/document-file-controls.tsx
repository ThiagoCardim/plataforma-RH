"use client";
import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { Eye, Download, X, Paperclip, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Upload as ExistingUpload } from "@/modules/academy/components";
import type { Attachment } from "@/modules/documents/model";
export function Upload({
  label,
  onFile,
}: {
  label: string;
  onFile: (f: Attachment) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  return (
    <div ref={container}>
      <div className="hidden">
        <ExistingUpload label={label} onFile={onFile} />
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={() => container.current?.querySelector("input")?.click()}
      >
        <Paperclip size={16} />
        {label === "Enviar arquivo" ? "Adicionar arquivo" : label}
      </Button>
    </div>
  );
}
export function FileControls({ file }: { file: Attachment }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [demoUrl, setDemoUrl] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const local =
    file.url.startsWith("blob:") ||
    file.url === "/demo/people/documento-ficticio.pdf";
  const pdf = file.type === "application/pdf";
  const img = /^image\/(png|jpeg|webp|gif)$/.test(file.type);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    element?.showModal();
    const button = trigger.current;
    return () => {
      element?.close();
      button?.focus();
    };
  }, [open]);
  useEffect(() => {
    if (!open || file.url !== "/demo/people/documento-ficticio.pdf") return;
    let active = true;
    let url = "";
    fetch(file.url)
      .then((r) => {
        if (!r.ok) throw Error();
        return r.blob();
      })
      .then((blob) => {
        if (active) {
          url = URL.createObjectURL(
            new Blob([blob], { type: "application/pdf" }),
          );
          setDemoUrl(url);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, file.url]);
  if (!local) return null;
  return (
    <>
      <Button
        ref={trigger}
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Visualizar ${file.name}`}
        title="Visualizar documento"
        onClick={() => setOpen(true)}
      >
        <Eye size={18} />
      </Button>
      <Button asChild variant="ghost" size="icon">
        <a
          href={file.url}
          download={file.name}
          aria-label={`Baixar ${file.name}`}
          title="Baixar"
        >
          <Download size={17} />
        </a>
      </Button>
      {open && (
        <dialog
          ref={dialog}
          onCancel={() => setOpen(false)}
          aria-label="Visualizar documento"
          className="fixed inset-0 m-auto h-[85dvh] w-[min(960px,94vw)] max-w-none rounded-2xl border bg-white p-0 shadow-xl backdrop:bg-black/40"
        >
          <header className="flex items-center justify-between gap-3 border-b p-5">
            <div className="min-w-0">
              <h2 className="font-semibold">Visualizar documento</h2>
              <p className="truncate text-sm">{file.name}</p>
            </div>
            <Button asChild variant="ghost" size="icon">
              <a
                href={file.url}
                download={file.name}
                aria-label="Baixar documento"
              >
                <Download size={18} />
              </a>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Fechar visualização"
              onClick={() => setOpen(false)}
            >
              <X size={18} />
            </Button>
          </header>
          <div className="h-[calc(100%-90px)] overflow-auto p-4">
            {pdf ? (
              <iframe
                title={file.name}
                src={
                  file.url.startsWith("blob:") ? file.url : demoUrl || undefined
                }
                className="h-full min-h-96 w-full rounded-xl border"
              />
            ) : img ? (
              <Image
                unoptimized
                src={file.url}
                alt={file.name}
                width={1200}
                height={1000}
                className="h-auto max-h-full w-auto max-w-full object-contain"
              />
            ) : (
              <div className="space-y-4 rounded-xl border p-6">
                <FileText className="text-orange-600" />
                <p>Este formato está disponível para download.</p>
                <Button asChild>
                  <a href={file.url} download={file.name}>
                    Baixar arquivo
                  </a>
                </Button>
              </div>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
