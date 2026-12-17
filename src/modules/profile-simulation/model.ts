import type { Scope, Contract } from "../career/model";
export const simulationCookie = "youcon-profile-simulation-v1";
export const personas = {
  rh: "RH",
  diretoria: "Diretoria",
  clt: "Colaborador CLT",
  estagio: "Estagiário",
  pj: "Prestador PJ",
  lideranca: "Liderança",
} as const;
export const sectors = {
  architecture: "Arquitetura",
  engineering: "Engenharia",
  approval: "Aprovação",
  interiors: "Interiores",
  revenue: "Revenue",
  operations: "Operações",
} as const;
export type Selection = {
  persona: keyof typeof personas;
  contract: Contract;
  sector: keyof typeof sectors;
};
export type SimulationView = Selection & {
  key: string;
  label: string;
  sectorLabel: string;
  scope: Scope;
};
export type Actor = {
  user: string;
  org: string;
  roles: readonly string[];
  permissions: readonly string[];
};
export function eligible(actor: Actor, environment: string | undefined) {
  return (
    (environment === "preview" || environment === "demo") &&
    actor.permissions.includes("home.view") &&
    actor.permissions.includes("people.management.view") &&
    actor.roles.some((r) => r === "hr" || r === "director")
  );
}
export function parseSelection(value: unknown): Selection | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  if (
    typeof r.persona !== "string" ||
    !Object.hasOwn(personas, r.persona) ||
    typeof r.sector !== "string" ||
    !Object.hasOwn(sectors, r.sector) ||
    !["CLT", "Estágio", "PJ"].includes(String(r.contract))
  )
    return null;
  const persona = r.persona as Selection["persona"];
  return {
    persona,
    sector: r.sector as Selection["sector"],
    contract:
      persona === "lideranca"
        ? (r.contract as Contract)
        : persona === "pj"
          ? "PJ"
          : persona === "estagio"
            ? "Estágio"
            : "CLT",
  };
}
export function resolveSelection(
  raw: string | undefined,
  actor: Actor,
  environment: string | undefined,
): SimulationView | null {
  if (!eligible(actor, environment) || !raw) return null;
  try {
    const cookie = JSON.parse(raw);
    if (cookie.actor !== actor.user || cookie.org !== actor.org) return null;
    const selected = parseSelection(cookie);
    if (!selected) return null;
    const key = `profile-simulation-v1:${actor.org}:${actor.user}:${selected.persona}:${selected.contract}:${selected.sector}`;
    return {
      ...selected,
      key,
      label: personas[selected.persona],
      sectorLabel: sectors[selected.sector],
      scope: {
        user: `simulation-user:${actor.user}:${selected.persona}`,
        org: `simulation-org:${actor.org}:${actor.user}`,
        name: `${personas[selected.persona]} · pessoa fictícia`,
        rh: selected.persona === "rh",
        director: selected.persona === "diretoria",
        leader: selected.persona === "lideranca",
        contract: selected.contract,
        key,
      },
    };
  } catch {
    return null;
  }
}
export function simulationPath(path: string) {
  const p = path.split("?")[0];
  if (
    !p.startsWith("/") ||
    p.startsWith("//") ||
    p.includes("\\") ||
    p.includes("..")
  )
    return "/simulacao/home";
  return p === "/simulacao" || p.startsWith("/simulacao/")
    ? p
    : "/simulacao" + (p === "/" ? "/home" : p);
}
/** Presentation policy for fictitious previews only; never authorization for real data/actions. */
export function previewCapabilities(s: Selection) {
  const management = s.persona === "rh" || s.persona === "diretoria",
    leader = s.persona === "lideranca",
    employee = s.contract !== "PJ";
  return {
    management,
    leader,
    employee,
    recruitment: management
      ? s.persona === "rh"
        ? ("hr" as const)
        : ("director" as const)
      : leader
        ? ("leader" as const)
        : null,
    career: employee,
    pdi: employee,
    performance: true,
    offboarding: management || leader,
  };
}
