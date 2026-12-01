import { redirectSimulation } from "@/modules/profile-simulation/server";
import { redirect } from "next/navigation";
import { recruitmentScope } from "@/modules/recruitment/access";
export default async function Page() {
  await redirectSimulation(`/recrutamento`);

  await recruitmentScope("visao-geral");
  redirect("/recrutamento/processo-seletivo");
}
