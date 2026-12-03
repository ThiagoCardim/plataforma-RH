import { redirectSimulation } from "@/modules/profile-simulation/server";
import { careerScope } from "@/modules/career/access";
import { redirect } from "next/navigation";
export default async function Page() {
  await redirectSimulation("/metas-dos-lideres");
  await careerScope();
  redirect("/avaliacao-de-desempenho?aba=liderancas");
}
