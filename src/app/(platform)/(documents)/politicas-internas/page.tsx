import { redirectSimulation } from "@/modules/profile-simulation/server";
import { redirect } from "next/navigation";
export default async function Page() {
  await redirectSimulation(`/politicas-internas`);

  redirect("/politicas-compliance");
}
