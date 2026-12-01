import { redirectSimulation } from "@/modules/profile-simulation/server";
import { redirect } from "next/navigation";
import { careerScope } from "@/modules/career/access";
import { admin } from "@/modules/career/model";
import { demoSurveys } from "@/modules/surveys/model";
import { SurveysWorkspace } from "@/modules/surveys/workspace";
export const metadata = { title: "Pesquisas Internas · Clima e eNPS" };
export default async function Page() {
  await redirectSimulation(`/pesquisas-internas`);

  const scope = await careerScope();
  if (!admin(scope)) redirect("/acesso-negado");
  return (
    <SurveysWorkspace
      key={scope.key}
      scope={scope}
      initial={demoSurveys(scope)}
    />
  );
}
