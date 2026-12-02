import type { DocumentScope } from "./document-model";
import type { SimulationView } from "../profile-simulation/model";
type Access = {
  organization: { id: string };
  user: { id: string };
  roles: readonly string[];
  permissions: readonly string[];
  displayName: string;
  membership: { contract_type: "clt" | "intern" | "pj" };
};
export type DocumentsContext = DocumentScope & {
  contract: "clt" | "intern" | "pj";
  storageKey: string;
};
export function realDocumentsContext(a: Access): DocumentsContext {
  const management =
    a.permissions.includes("people.management.view") &&
    a.roles.some((r) => r === "hr" || r === "director");
  const key = management
    ? `real:${a.organization.id}:${a.user.id}:${[...a.roles].sort().join("-")}`
    : `self:${a.organization.id}:${a.user.id}:${a.membership.contract_type}`;
  return {
    org: a.organization.id,
    author: a.displayName,
    mode: management ? "management" : "self",
    ownPersonId: management
      ? "demo-1"
      : `own-demo-${a.membership.contract_type}`,
    contract: a.membership.contract_type,
    key,
    storageKey: `people-registry-v1:${key}`,
  };
}
export function simulatedDocumentsContext(v: SimulationView): DocumentsContext {
  const management = v.persona === "rh" || v.persona === "diretoria";
  const contract =
    v.contract === "PJ" ? "pj" : v.contract === "Estágio" ? "intern" : "clt";
  const key = `simulation:${v.key}`;
  return {
    org: v.scope.org,
    author: v.scope.name,
    mode: management ? "management" : "self",
    ownPersonId: management ? "demo-1" : `own-demo-${contract}`,
    contract,
    key,
    storageKey: `people-registry-v1:${key}`,
  };
}
