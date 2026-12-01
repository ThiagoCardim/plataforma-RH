import { redirectSimulation } from "@/modules/profile-simulation/server";
import { redirect } from "next/navigation";
import { requirePermission } from "@/modules/access/server";
export default async function Page() {
  await redirectSimulation(`/compliance-e-politicas`);

  await requirePermission("people.management.view");
  redirect("/compliance");
}
