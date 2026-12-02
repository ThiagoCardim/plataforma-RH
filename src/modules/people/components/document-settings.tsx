"use client";
import type { Setting, Settings } from "../registry";
import { Choice, Field } from "./registry-ui";
export function DocumentSettings({
  kind,
  draft,
  setDraft,
  settings,
}: {
  kind: "documents" | "categories";
  draft: Setting;
  setDraft: (v: Setting) => void;
  settings: Settings;
}) {
  const locked =
    draft.id === "health" ||
    (kind === "documents" && draft.categoryId === "health");
  return kind === "categories" ? (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={!!draft.restricted || draft.id === "health"}
        disabled={draft.id === "health"}
        onChange={(e) => setDraft({ ...draft, restricted: e.target.checked })}
      />
      Acesso restrito (bloqueado nesta demonstração)
    </label>
  ) : (
    <>
      <Choice
        label="Categoria"
        value={draft.categoryId ?? ""}
        onChange={(categoryId) =>
          setDraft({
            ...draft,
            categoryId,
            contracts: settings.categories
              .find((c) => c.id === categoryId)
              ?.contracts.filter((t) => draft.contracts.includes(t)).length
              ? draft.contracts.filter((t) =>
                  settings.categories
                    .find((c) => c.id === categoryId)
                    ?.contracts.includes(t),
                )
              : (settings.categories.find((c) => c.id === categoryId)
                  ?.contracts ?? draft.contracts),
            professionalVisible:
              categoryId === "health" ? false : draft.professionalVisible,
          })
        }
        options={settings.categories
          .filter((c) => c.active || c.id === draft.categoryId)
          .map((c) => ({
            value: c.id,
            label: c.name + (c.active ? "" : " (inativa)"),
          }))}
      />
      <Field
        label="Validade em dias (opcional)"
        type="number"
        value={draft.validityDays ? String(draft.validityDays) : ""}
        onChange={(v) =>
          setDraft({ ...draft, validityDays: v ? Number(v) : undefined })
        }
      />
      <Field
        label="Lembrar antes do vencimento (dias)"
        type="number"
        value={String(draft.reminderDays ?? 30)}
        onChange={(v) => setDraft({ ...draft, reminderDays: Number(v) })}
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={!!draft.admissionRequired}
          onChange={(e) =>
            setDraft({ ...draft, admissionRequired: e.target.checked })
          }
        />
        Obrigatório na admissão
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={!locked && (draft.professionalVisible ?? true)}
          disabled={locked}
          onChange={(e) =>
            setDraft({ ...draft, professionalVisible: e.target.checked })
          }
        />
        Visível ao profissional
      </label>
    </>
  );
}
