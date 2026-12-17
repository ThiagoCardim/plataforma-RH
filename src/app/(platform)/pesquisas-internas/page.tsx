import { redirectSimulation } from "@/modules/profile-simulation/server";
import { careerScope } from "@/modules/career/access";
import { requirePermission } from "@/modules/access/server";
import { realDocumentsContext } from "@/modules/people/document-scope";
import { SurveysWorkspace } from "@/modules/surveys/workspace";
export const metadata = { title: "Pesquisas Internas · Clima e eNPS" };
export default async function Page() {
  await redirectSimulation(`/pesquisas-internas`);

  const scope = await careerScope();
  const access = await requirePermission("home.view");
  return (
    <SurveysWorkspace
      key={scope.key}
      scope={scope}
      peopleContext={realDocumentsContext(access)}
    />
  );
}
