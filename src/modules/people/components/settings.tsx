"use client";
import { useState, useRef, useEffect } from "react";
import { settingUsage } from "../setting-usage";
import { Button } from "@/components/ui/button";
import { DocumentSettings } from "./document-settings";
import { usePeopleDemo } from "./demo-provider";
import { Field, Choice, Panel } from "./registry-ui";
import { types, type Settings, type Setting } from "../registry";
import type { ContractType } from "../model";
const labels: Record<keyof Settings, string> = {
  categories: "Categorias de documentos",
  sectors: "Setores",
  positions: "Cargos",
  units: "Unidades",
  fields: "Campos personalizados",
  documents: "Documentos solicitados",
};
export function PeopleSettings() {
  const { settings, configure, settingsHistory, people } = usePeopleDemo();
  const [tab, setTab] = useState<keyof Settings>("sectors");
  const [draft, setDraft] = useState<Setting | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [pending, setPending] = useState<{
    key: keyof Settings;
    item: Setting;
    action: "delete" | "toggle";
  } | null>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const confirming = !!pending;
  useEffect(() => {
    if (!confirming) return;
    const el = confirmation.current;
    const opener = document.activeElement as HTMLElement | null;
    el?.showModal();
    return () => {
      el?.close();
      if (opener?.isConnected) opener.focus();
      else document.getElementById("people-setting-add")?.focus();
    };
  }, [confirming]);
  const visibleItems = settings[tab].filter(
    (item) => showInactive || item.active,
  );
  const blocked =
    pending?.action === "delete"
      ? settingUsage(
          pending.key,
          settings[pending.key].find((i) => i.id === pending.item.id) ??
            pending.item,
          settings,
          people,
          settingsHistory,
        )
      : "";

  const dialog = useRef<HTMLDialogElement>(null);
  const editorOpen = !!draft;
  useEffect(() => {
    if (!editorOpen) return;
    const el = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    el?.showModal();
    return () => {
      el?.close();
      opener?.focus();
    };
  }, [editorOpen]);
  const apply = (next: Settings) => {
    const error = configure(next);
    setError(error);
    if (!error) setNotice("Configurações salvas neste navegador.");
    return !error;
  };
  const save = () => {
    if (!draft?.name.trim()) {
      setError("Informe o nome.");
      return;
    }
    if (!draft.contracts.length) {
      setError("Selecione pelo menos um vínculo.");
      return;
    }
    if (
      settings[tab].some(
        (x) =>
          x.id !== draft.id &&
          x.name.toLocaleLowerCase() === draft.name.trim().toLocaleLowerCase(),
      )
    ) {
      setError("Já existe um item com esse nome.");
      return;
    }
    if (
      tab === "documents" &&
      (!draft.categoryId ||
        !settings.categories.some(
          (c) =>
            c.id === draft.categoryId &&
            (c.active ||
              settings.documents.some(
                (t) => t.id === draft.id && t.categoryId === c.id,
              )),
        ))
    ) {
      setError("Selecione uma categoria ativa.");
      return;
    }
    if (
      tab === "documents" &&
      [draft.validityDays ?? 0, draft.reminderDays ?? 30].some(
        (n) => !Number.isInteger(n) || n < 0,
      )
    ) {
      setError("Use dias inteiros iguais ou maiores que zero.");
      return;
    }
    if (
      tab === "categories" &&
      draft.id === "invoices" &&
      (draft.contracts.length !== 1 || draft.contracts[0] !== "pj")
    ) {
      setError("Notas fiscais são exclusivas para PJ.");
      return;
    }
    if (tab === "documents") {
      const c = settings.categories.find((c) => c.id === draft.categoryId);
      if (c && draft.contracts.some((t) => !c.contracts.includes(t))) {
        setError("Selecione apenas vínculos atendidos pela categoria.");
        return;
      }
    }
    if (
      tab === "fields" &&
      draft.type === "select" &&
      !draft.options?.split(",").some((v) => v.trim())
    ) {
      setError("Adicione pelo menos uma opção de resposta.");
      return;
    }
    const saved = apply({
      ...settings,
      [tab]: settings[tab].some((x) => x.id === draft.id)
        ? settings[tab].map((x) =>
            x.id === draft.id ? { ...draft, name: draft.name.trim() } : x,
          )
        : [...settings[tab], { ...draft, name: draft.name.trim() }],
    });
    if (saved) {
      setDraft(null);
      setError("");
    }
  };
  const move = (id: string, direction: number) => {
    const index = visibleItems.findIndex((i) => i.id === id);
    const neighbor = visibleItems[index + direction];
    if (!neighbor) return;
    const items = [...settings[tab]];
    const from = items.findIndex((i) => i.id === id);
    const to = items.findIndex((i) => i.id === neighbor.id);
    [items[from], items[to]] = [items[to], items[from]];
    apply({ ...settings, [tab]: items });
  };
  const confirm = () => {
    if (!pending) return;
    const current = settings[pending.key].find((i) => i.id === pending.item.id);
    if (!current) {
      setPending(null);
      return;
    }
    if (pending.action === "delete" && !blocked) {
      if (
        apply({
          ...settings,
          [pending.key]: settings[pending.key].filter(
            (i) => i.id !== current.id,
          ),
        })
      )
        setPending(null);
      return;
    }
    if (blocked && !current.active) {
      setPending(null);
      return;
    }
    if (
      apply({
        ...settings,
        [pending.key]: settings[pending.key].map((i) =>
          i.id === current.id
            ? {
                ...i,
                active: pending.action === "delete" ? false : !current.active,
              }
            : i,
        ),
      })
    )
      setPending(null);
  };

  return (
    <div className="space-y-5">
      <nav className="flex flex-wrap gap-2" aria-label="Configurações">
        {Object.entries(labels)
          .filter(([key]) => key !== "units")
          .map(([key, label]) => (
            <Button
              type="button"
              key={key}
              variant={tab === key ? "default" : "outline"}
              onClick={() => {
                setTab(key as keyof Settings);
                setDraft(null);
                setError("");
              }}
            >
              {label}
            </Button>
          ))}
      </nav>
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {error && !draft && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Panel>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{labels[tab]}</h2>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
            />
            Mostrar inativos
          </label>
          <Button
            id="people-setting-add"
            type="button"
            onClick={() => {
              setError("");
              setDraft({
                id: crypto.randomUUID(),
                name: "",
                active: true,
                type: "text",
                categoryId: "personal",
                professionalVisible: true,
                reminderDays: 30,
                section: "Dados pessoais",
                required: false,
                contracts: ["clt", "intern", "pj"],
              });
            }}
          >
            Adicionar
          </Button>
        </div>
        <ul className="divide-y">
          {visibleItems.map((item, i) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-2 py-3"
            >
              <span className="min-w-44 flex-1 text-sm font-medium">
                {item.name}
                {!item.active && " · Inativo"}
                {(tab === "fields" ||
                  tab === "documents" ||
                  tab === "categories") && (
                  <span className="ml-3 font-normal text-muted-foreground">
                    {item.contracts.map((t) => types[t]).join(", ")}
                  </span>
                )}
              </span>
              <Button
                type="button"
                variant="ghost"
                aria-label={`Mover ${item.name} para cima`}
                disabled={!i}
                onClick={() => move(item.id, -1)}
              >
                ↑
              </Button>
              <Button
                type="button"
                variant="ghost"
                aria-label={`Mover ${item.name} para baixo`}
                disabled={i === visibleItems.length - 1}
                onClick={() => move(item.id, 1)}
              >
                ↓
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDraft(structuredClone(item));
                  setError("");
                }}
              >
                Editar
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setError("");
                  setPending({ key: tab, item, action: "toggle" });
                }}
              >
                {item.active ? "Desativar" : "Reativar"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setError("");
                  setPending({ key: tab, item, action: "delete" });
                }}
              >
                Excluir
              </Button>
            </li>
          ))}
        </ul>
        {!visibleItems.length && (
          <p className="py-5 text-sm text-muted-foreground">
            Nenhum item {showInactive ? "cadastrado" : "ativo"}.
          </p>
        )}
      </Panel>
      {settingsHistory.length > 0 && (
        <Panel>
          <details>
            <summary className="cursor-pointer text-sm font-medium">
              Histórico das configurações
            </summary>
            <div className="mt-4 space-y-4">
              {[...settingsHistory].reverse().map((v, i) => (
                <details key={`${v.at}-${i}`} className="rounded-xl border p-4">
                  <summary className="cursor-pointer text-sm">
                    {new Date(v.at).toLocaleString("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                    })}{" "}
                    · {v.author}
                  </summary>
                  <ul className="mt-3 space-y-2 text-sm">
                    {(v.settings[tab] ?? []).map((item) => (
                      <li key={item.id}>
                        {item.name} · {item.active ? "Ativo" : "Inativo"}
                        {tab === "fields" &&
                          ` · ${item.section} · ${item.required ? "Obrigatório" : "Opcional"}`}
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </details>
        </Panel>
      )}
      {pending && (
        <dialog
          ref={confirmation}
          aria-labelledby="setting-confirm-title"
          aria-describedby="setting-confirm-description"
          onCancel={() => setPending(null)}
          className="fixed inset-0 m-auto w-[min(480px,94vw)] max-h-[90dvh] overflow-auto rounded-2xl border bg-white p-6 shadow-xl backdrop:bg-black/40"
        >
          <h2 id="setting-confirm-title" className="text-lg font-semibold">
            {pending.action === "delete"
              ? blocked
                ? "Item vinculado"
                : "Excluir item"
              : pending.item.active
                ? "Desativar item"
                : "Reativar item"}
          </h2>
          <p className="mt-3 break-words text-sm font-medium">
            {pending.item.name}
          </p>
          <p
            id="setting-confirm-description"
            className="mt-3 text-sm leading-6"
          >
            {blocked
              ? `${blocked} Para preservar os registros, este item só pode ser desativado.`
              : pending.action === "delete"
                ? "Este item não possui vínculos. Deseja excluí-lo das configurações?"
                : pending.item.active
                  ? "O item deixará de aparecer nas novas seleções. Os registros existentes serão preservados."
                  : "O item voltará a aparecer nas seleções disponíveis."}
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPending(null)}
            >
              {blocked && !pending.item.active ? "Fechar" : "Cancelar"}
            </Button>
            {!(blocked && !pending.item.active) && (
              <Button type="button" onClick={confirm}>
                {pending.action === "delete"
                  ? blocked
                    ? "Desativar"
                    : "Excluir"
                  : pending.item.active
                    ? "Desativar"
                    : "Reativar"}
              </Button>
            )}
          </div>
        </dialog>
      )}
      {draft && (
        <dialog
          ref={dialog}
          aria-label={labels[tab]}
          onCancel={() => setDraft(null)}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[min(760px,94vw)] max-w-none overflow-y-auto rounded-2xl border bg-white p-0 shadow-xl backdrop:bg-black/40"
        >
          <Panel>
            <h3 className="mb-5 font-semibold">
              {settings[tab].some((x) => x.id === draft.id)
                ? "Editar"
                : "Adicionar"}{" "}
              · {labels[tab]}
            </h3>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Nome"
                value={draft.name}
                onChange={(name) => setDraft({ ...draft, name })}
              />
              {(tab === "documents" || tab === "categories") && (
                <DocumentSettings
                  kind={tab}
                  draft={draft}
                  setDraft={setDraft}
                  settings={settings}
                />
              )}
              {tab === "fields" && (
                <>
                  <Choice
                    label="Tipo de resposta"
                    value={draft.type ?? "text"}
                    onChange={(type) => setDraft({ ...draft, type })}
                    options={[
                      ["text", "Resposta curta"],
                      ["long", "Resposta longa"],
                      ["number", "Número"],
                      ["date", "Data"],
                      ["select", "Lista de opções"],
                      ["boolean", "Sim ou não"],
                    ].map(([value, label]) => ({ value, label }))}
                  />
                  <Choice
                    label="Seção"
                    value={draft.section ?? "Dados pessoais"}
                    onChange={(section) => setDraft({ ...draft, section })}
                    options={[
                      "Dados pessoais",
                      "Contato",
                      "Informações profissionais",
                    ].map((v) => ({ value: v, label: v }))}
                  />
                  {draft.type === "select" && (
                    <Field
                      label="Opções separadas por vírgula"
                      value={draft.options}
                      onChange={(options) => setDraft({ ...draft, options })}
                    />
                  )}
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!draft.required}
                      onChange={(e) =>
                        setDraft({ ...draft, required: e.target.checked })
                      }
                    />
                    Obrigatório
                  </label>
                </>
              )}
              {(tab === "fields" ||
                tab === "documents" ||
                tab === "categories") && (
                <fieldset>
                  <legend className="mb-2 text-sm">Vínculos</legend>
                  <div className="flex gap-4">
                    {Object.entries(types).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={draft.contracts.includes(
                            key as ContractType,
                          )}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contracts: e.target.checked
                                ? [...draft.contracts, key as ContractType]
                                : draft.contracts.filter((t) => t !== key),
                            })
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
            {error && (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <Button type="button" onClick={save}>
                Salvar
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDraft(null)}
              >
                Cancelar
              </Button>
            </div>
          </Panel>
        </dialog>
      )}
    </div>
  );
}
