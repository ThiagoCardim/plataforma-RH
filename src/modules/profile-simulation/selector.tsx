"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { FlaskConical, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { chooseSimulation, returnToRealProfile } from "./actions";
import {
  type SimulationView,
  type Selection,
  personas,
  sectors,
  previewCapabilities,
} from "./model";
const Context = createContext<SimulationView | null>(null);
export const useProfileSimulation = () => useContext(Context);
export function ProfileSimulationProvider({
  view,
  children,
}: {
  view: SimulationView | null;
  children: ReactNode;
}) {
  return <Context value={view}>{children}</Context>;
}
export function ProfileSimulationSelector({
  view,
}: {
  view: SimulationView | null;
}) {
  const path = usePathname(),
    [open, setOpen] = useState(false),
    [persona, setPersona] = useState<Selection["persona"]>(
      view?.persona ?? "rh",
    ),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);
  return (
    <>
      <Button
        size="sm"
        variant={view ? "secondary" : "outline"}
        onClick={() => setOpen(true)}
        aria-label="Simular visualização por perfil"
      >
        <FlaskConical size={16} />
        <span className="hidden sm:inline">
          {view ? view.label : "Simular perfil"}
        </span>
      </Button>
      {open && (
        <dialog
          ref={ref}
          onCancel={() => setOpen(false)}
          aria-label="Simular visualização por perfil"
          className="fixed inset-0 m-auto max-h-[90dvh] w-[min(95vw,480px)] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl backdrop:bg-black/50"
        >
          <header className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Visualização demonstrativa</h2>
            <Button
              variant="ghost"
              aria-label="Fechar seletor"
              onClick={() => setOpen(false)}
            >
              <X size={18} />
            </Button>
          </header>
          <p className="mb-5 text-sm leading-6 text-muted-foreground">
            Sua conta e suas permissões reais serão preservadas. A simulação usa
            pessoas fictícias e armazenamento próprio, sem carregar dados locais
            do perfil real.
          </p>
          <form action={chooseSimulation} className="space-y-4">
            <input type="hidden" name="returnTo" value={path} />
            <label className="block text-sm">
              Perfil
              <Select
                name="persona"
                value={persona}
                onChange={(e) =>
                  setPersona(e.target.value as Selection["persona"])
                }
              >
                {Object.entries(personas).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            </label>
            <label className="block text-sm">
              Vínculo demonstrativo
              <Select
                name="contract"
                key={persona}
                defaultValue={
                  persona === "lideranca"
                    ? (view?.contract ?? "CLT")
                    : persona === "pj"
                      ? "PJ"
                      : persona === "estagio"
                        ? "Estágio"
                        : "CLT"
                }
              >
                {(persona === "lideranca"
                  ? ["CLT", "Estágio", "PJ"]
                  : persona === "pj"
                    ? ["PJ"]
                    : persona === "estagio"
                      ? ["Estágio"]
                      : ["CLT"]
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </label>
            <label className="block text-sm">
              Setor demonstrativo
              <Select
                name="sector"
                defaultValue={view?.sector ?? "architecture"}
              >
                {Object.entries(sectors).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            </label>
            <p className="text-xs leading-5 text-muted-foreground">
              Regras de apresentação provisórias. Alguns módulos mantêm os
              limites atualmente implementados. Nenhuma permissão definitiva
              será criada.
            </p>
            <Button type="submit" className="w-full">
              Aplicar visualização fictícia
            </Button>
          </form>
        </dialog>
      )}
    </>
  );
}
export function SimulationBanner({ view }: { view: SimulationView }) {
  const capabilities = previewCapabilities(view);
  return (
    <section
      role="status"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-300 bg-orange-50 p-4 text-orange-950"
    >
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <FlaskConical size={16} />
          Modo de simulação · {view.label}
        </p>
        <p className="mt-1 text-xs leading-5">
          {view.contract} · {view.sectorLabel} · apenas dados fictícios.{" "}
          {capabilities.management
            ? "Visão gerencial demonstrativa."
            : capabilities.leader
              ? "Visão da equipe demonstrativa."
              : "Visão individual demonstrativa."}{" "}
          A conta no menu Minha Conta continua sendo a real.
        </p>
      </div>
      <form action={returnToRealProfile}>
        <Button size="sm" variant="outline" type="submit">
          Voltar ao perfil real
        </Button>
      </form>
    </section>
  );
}
