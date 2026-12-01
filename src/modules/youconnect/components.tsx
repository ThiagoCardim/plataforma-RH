"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField, AreaField, Pick, Check } from "../academy/components";
import {
  type State,
  type Referral,
  type Settings,
  type Vacancy,
  statuses,
  rewardStatuses,
} from "./model";
export function Panel({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(95vw,760px)] overflow-y-auto rounded-2xl border bg-card p-0 shadow-2xl backdrop:bg-black/50"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-card p-5">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button variant="ghost" aria-label="Fechar painel" onClick={close}>
          <X size={18} />
        </Button>
      </header>
      <div className="space-y-5 p-5 sm:p-7">{children}</div>
    </dialog>
  );
}
const choices = (xs: readonly string[]) => xs.map((id) => ({ id, name: id }));
export function ReferralEditor({
  initial,
  state,
  manage,
  existing,
  save,
}: {
  initial: Referral;
  state: State;
  manage: boolean;
  existing: boolean;
  save: (r: Referral) => void;
}) {
  const [draft, set] = useState(() => structuredClone(initial));
  const patch = (p: Partial<Referral>) => set({ ...draft, ...p });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (
          existing &&
          draft.reward === "Paga" &&
          initial.reward !== "Paga" &&
          !confirm(
            "Simular o registro da recompensa como paga? Nenhum Pix ou outro pagamento será realizado.",
          )
        )
          return;
        save(draft);
      }}
      className="space-y-5"
    >
      <p className="rounded-xl bg-orange-50 p-3 text-xs leading-5 text-orange-900">
        Utilize somente nomes e contatos fictícios. Indicar não garante
        contratação ou premiação. Não há bloqueio automático por perfil ou
        duplicidade.
      </p>
      {manage && (
        <Pick
          label="Quem indicou"
          value={draft.owner}
          options={state.people}
          onChange={(owner) => patch({ owner })}
        />
      )}
      <Pick
        label="Vaga da indicação"
        value={draft.vacancy}
        onChange={(vacancy) => patch({ vacancy })}
        options={[
          { id: "", name: "Selecione uma vaga" },
          ...state.vacancies
            .filter((v) => v.open || (existing && v.id === draft.vacancy))
            .map((v) => ({
              id: v.id,
              name:
                v.title + (v.open ? "" : " · encerrada para novas indicações"),
            })),
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Nome do candidato fictício"
          value={draft.candidate}
          required
          onChange={(candidate) => patch({ candidate })}
        />
        <TextField
          label="E-mail do candidato fictício"
          type="email"
          required
          value={draft.email}
          onChange={(email) => patch({ email })}
        />
        <TextField
          label="Telefone (opcional)"
          value={draft.phone}
          onChange={(phone) => patch({ phone })}
        />
        <TextField
          label="Como você conhece essa pessoa? (opcional)"
          value={draft.relationship}
          onChange={(relationship) => patch({ relationship })}
        />
      </div>
      <AreaField
        label="Por que você indica esse talento? (opcional)"
        value={draft.message}
        onChange={(message) => patch({ message })}
      />
      {manage && existing && (
        <section className="space-y-4 rounded-xl border p-4">
          <h3 className="font-semibold">Gestão e validação manual</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Pick
              label="Status público da indicação"
              value={draft.status}
              onChange={(status) =>
                patch({ status: status as Referral["status"] })
              }
              options={choices(statuses)}
            />
            <Pick
              label="Validação interna do registro"
              value={draft.validation}
              onChange={(validation) =>
                patch({ validation: validation as Referral["validation"] })
              }
              options={choices(["Pendente", "Validada", "Revisar"])}
            />
            <Pick
              label="Situação da recompensa"
              value={draft.reward}
              onChange={(reward) =>
                patch({ reward: reward as Referral["reward"] })
              }
              options={choices(rewardStatuses)}
            />
            <TextField
              label="Meio de pagamento do registro (demonstrativo)"
              value={draft.method}
              onChange={(method) => patch({ method })}
            />
            <TextField
              label="Valor demonstrativo da recompensa (R$)"
              type="number"
              min="0"
              step="0.01"
              value={draft.amount / 100}
              onChange={(v) => patch({ amount: Math.round(Number(v) * 100) })}
            />
          </div>
          <AreaField
            label="Mensagem visível para quem indicou"
            value={draft.publicMessage}
            onChange={(publicMessage) => patch({ publicMessage })}
          />
          <AreaField
            label="Anotação interna — somente RH e Diretoria"
            value={draft.internalNote}
            onChange={(internalNote) => patch({ internalNote })}
          />
          <p className="text-xs leading-5 text-muted-foreground">
            Validar o registro não aprova automaticamente elegibilidade,
            contratação ou recompensa. Recompensas são controladas manualmente;
            o valor é preservado ao alterar a configuração geral. Apenas status
            e mensagens públicas aparecem para quem indicou.
          </p>
        </section>
      )}
      <Button type="submit">
        {existing ? "Salvar alterações" : "Registrar indicação demonstrativa"}
      </Button>
    </form>
  );
}
export function SettingsEditor({
  initial,
  save,
}: {
  initial: Settings;
  save: (s: Settings) => void;
}) {
  const [s, set] = useState(() => structuredClone(initial));
  const patch = (v: Partial<Settings>) => set({ ...s, ...v });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(s);
      }}
      className="space-y-5"
    >
      <TextField
        label="Título do banner"
        value={s.headline}
        onChange={(headline) => patch({ headline })}
      />
      <AreaField
        label="Apresentação do programa"
        value={s.intro}
        onChange={(intro) => patch({ intro })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Premiação demonstrativa (R$)"
          type="number"
          min="0"
          step="0.01"
          value={s.reward / 100}
          onChange={(v) => patch({ reward: Math.round(Number(v) * 100) })}
        />
        <TextField
          label="Meio de pagamento demonstrativo"
          value={s.method}
          onChange={(method) => patch({ method })}
        />
      </div>
      <AreaField
        label="Critérios de elegibilidade"
        value={s.eligibility}
        onChange={(eligibility) => patch({ eligibility })}
      />
      <AreaField
        label="Condições de pagamento"
        value={s.paymentConditions}
        onChange={(paymentConditions) => patch({ paymentConditions })}
      />
      <AreaField
        label="Regulamento do programa"
        value={s.regulation}
        onChange={(regulation) => patch({ regulation })}
      />
      <p className="text-xs leading-5 text-muted-foreground">
        Textos e valores são demonstrativos e editáveis. Não há verificação
        automática de elegibilidade ou duplicidade, nem serviço de pagamentos.
        Alterar a premiação padrão afeta somente novas indicações.
      </p>
      <Button type="submit">Salvar configuração do programa</Button>
    </form>
  );
}
export function VacancyEditor({
  initial,
  save,
}: {
  initial: Vacancy;
  save: (v: Vacancy) => void;
}) {
  const [v, set] = useState(() => structuredClone(initial));
  const patch = (p: Partial<Vacancy>) => set({ ...v, ...p });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save(v);
      }}
    >
      <p className="text-xs text-muted-foreground">
        Catálogo fictício próprio do YouConnect. Nenhuma vaga do Recrutamento
        será criada ou modificada.
      </p>
      <TextField
        label="Título da vaga demonstrativa"
        value={v.title}
        onChange={(title) => patch({ title })}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Setor"
          value={v.sector}
          onChange={(sector) => patch({ sector })}
        />
        <TextField
          label="Vínculo ou modalidade"
          value={v.contract}
          onChange={(contract) => patch({ contract })}
        />
      </div>
      <TextField
        label="Local ou modelo de trabalho"
        value={v.location}
        onChange={(location) => patch({ location })}
      />
      <AreaField
        label="Descrição da oportunidade"
        value={v.description}
        onChange={(description) => patch({ description })}
      />
      <Check
        label="Disponível para novas indicações"
        checked={v.open}
        onChange={(open) => patch({ open })}
      />
      <Button type="submit">Salvar vaga demonstrativa</Button>
    </form>
  );
}
