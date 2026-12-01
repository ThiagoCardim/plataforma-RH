import { redirectSimulation } from "@/modules/profile-simulation/server";
import { requirePermission } from "@/modules/access/server";
import { PersonForm } from "@/modules/people/components/person-form";
export const metadata = { title: "Cadastrar pessoa" };
export default async function NewPersonPage() {
  await redirectSimulation(`/gente-gestao/pessoas/nova`);

  await requirePermission("people.management.view");
  return <PersonForm />;
}
