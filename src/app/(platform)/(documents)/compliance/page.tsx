import { redirectSimulation } from "@/modules/profile-simulation/server";
import { redirect } from "next/navigation";
export default async function Page() {
  await redirectSimulation(`/compliance`);

  redirect("/politicas-compliance");
}
