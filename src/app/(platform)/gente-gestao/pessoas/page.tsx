import { redirectSimulation } from "@/modules/profile-simulation/server";
import { requirePermission } from "@/modules/access/server";
import { PeopleList } from "@/modules/people/components/people-list";
export const metadata = { title: "Colaboradores" };
export default async function PeoplePage() {
  await redirectSimulation(`/gente-gestao/pessoas`);

  await requirePermission("people.management.view");
  return <PeopleList />;
}
