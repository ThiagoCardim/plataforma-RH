import "server-only";
import { createClient } from "@/lib/supabase/server";
import { requirePermission } from "@/modules/access/server";
import { simulationContext } from "@/modules/profile-simulation/server";
import type { Database } from "@/lib/supabase/types";
import type { PersonRecord, Registry, Setting, Settings } from "./registry";

type Tables = Database["youcon_people"]["Tables"];
type PersonRow = Tables["person_records"]["Row"];
type ContractRow = Tables["person_contracts"]["Row"];
type SettingRow = Tables["registry_settings"]["Row"];

async function context() {
  if ((await simulationContext()).view)
    throw new Error("Dados reais indisponíveis no modo de simulação.");
  const access = await requirePermission("people.management.view");
  if (!access.roles.some((r) => r === "hr" || r === "director"))
    throw new Error("Acesso exclusivo de RH e Diretoria.");
  return { client: await createClient(), organizationId: access.organization.id };
}

export function mapRegistry(people: PersonRow[], contracts: ContractRow[], settings: SettingRow[]): Registry {
  const names = new Map(people.map((p) => [p.id, p.full_name]));
  const grouped: Settings = { sectors: [], positions: [], units: [], fields: [], documents: [], categories: [] };
  for (const row of settings) {
    const options = row.options as Partial<Setting>;
    grouped[row.category].push({
      ...options, id: row.id, name: row.name, active: row.active,
      contracts: options.contracts ?? ["clt", "intern", "pj"],
    });
  }
  return {
    settings: grouped, settingsHistory: [],
    people: people.map((p): PersonRecord => ({
      id: p.id, organizationId: p.organization_id, code: p.code,
      name: p.full_name, displayName: p.display_name, email: p.email, phone: p.phone,
      personal: p.personal, contact: p.contact, bank: p.bank, custom: p.custom_fields,
      access: "none", photo: "", documents: [], history: [], snapshots: [],
      invoiceConfig: { day: 10, offset: 1, deadlines: {} },
      source: { professionalId: p.id },
      engagements: contracts.filter((c) => c.organization_id === p.organization_id && c.person_id === p.id).map((c) => ({
        id: c.id, type: c.contract_type, start: c.start_date, end: c.end_date ?? undefined,
        department: c.department, position: c.position, unit: c.unit_name,
        leaderId: c.leader_id ?? "", leader: names.get(c.leader_id ?? "") ?? "",
        detail: c.detail, terms: c.terms,
      })),
    })),
  };
}

export async function readRealRegistry(): Promise<Registry> {
  const { client, organizationId } = await context();
  const [people, contracts, settings] = await Promise.all([
    client.from("person_records").select("*").eq("organization_id", organizationId).order("full_name").range(0,999),
    client.from("person_contracts").select("*").eq("organization_id", organizationId).order("start_date").range(0,999),
    client.from("registry_settings").select("*").eq("organization_id", organizationId).order("name").range(0,999),
  ]);
  if (people.error || contracts.error || settings.error)
    throw new Error("Não foi possível consultar a base de pessoas.");
  if ([people.data, contracts.data, settings.data].some((rows) => (rows?.length ?? 0) >= 1000))
    throw new Error("A base requer paginação antes de ser carregada.");
  return mapRegistry(people.data ?? [], contracts.data ?? [], settings.data ?? []);
}
