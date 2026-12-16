"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "../onboarding/components";
import { admin, uid, type Scope } from "../career/model";
import type { MonthlyState, MonthlyTemplate } from "./monthly-model";
import { MonthlyModelForm, type MonthlyAct } from "./monthly-forms";
import { saveTeamTemplate } from "./planning-model";
export function TeamTemplates({
  state,
  scope,
  act,
}: {
  state: MonthlyState;
  scope: Scope;
  act: MonthlyAct;
}) {
  const [open, setOpen] = useState(false),
    [edit, setEdit] = useState<MonthlyTemplate>();
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Templates da equipe
      </Button>
      {open && (
        <Modal title="Templates da equipe" close={() => setOpen(false)}>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {state.monthly?.models.map((t) => (
                <Button
                  size="sm"
                  variant="outline"
                  key={t.id}
                  onClick={() =>
                    setEdit({
                      ...structuredClone(t),
                      id: uid(),
                      name: t.name + " · minha equipe",
                    })
                  }
                >
                  Novo template{" "}
                  {t.serviceOnly
                    ? "de entregas PJ"
                    : t.kind === "Operacional"
                      ? "técnico"
                      : "comportamental"}
                </Button>
              ))}
            </div>
            {state.teamModels
              ?.filter((t) => admin(scope) || t.owner === scope.user)
              .map((t) => (
                <article
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
                >
                  <strong className="text-sm">
                    {t.name} · v{t.version}
                  </strong>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEdit(t)}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setEdit({
                          ...structuredClone(t),
                          id: uid(),
                          name: t.name + " · cópia",
                        })
                      }
                    >
                      Duplicar
                    </Button>
                  </div>
                </article>
              ))}
          </div>
        </Modal>
      )}
      {edit && (
        <Modal title="Template da equipe" close={() => setEdit(undefined)}>
          <MonthlyModelForm
            initial={edit}
            save={async (t) => {
              const ok = await act((s) => saveTeamTemplate(s, scope, t));
              if (ok) setEdit(undefined);
              return ok;
            }}
          />
        </Modal>
      )}
    </>
  );
}
