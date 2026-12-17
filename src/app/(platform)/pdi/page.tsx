import { requirePermission } from "@/modules/access/server";
import { realDocumentsContext } from "@/modules/people/document-scope";
import { redirectSimulation } from "@/modules/profile-simulation/server";
import { redirect } from "next/navigation";
import { careerScope } from "@/modules/career/access";
import { admin } from "@/modules/career/model";
import { demoPdi } from "@/modules/pdi/fixtures";
import { PdiWorkspace } from "@/modules/pdi/workspace";
export const metadata = { title: "PDI" };
export default async function Page() {
  await redirectSimulation(`/pdi`);

  const scope = await careerScope();
  const access = await requirePermission("home.view");
  if (!admin(scope) && scope.contract === "PJ") redirect("/acesso-negado");
  return (
    <PdiWorkspace
      key={scope.key}
      scope={scope}
      peopleContext={realDocumentsContext(access)}
      initial={demoPdi(scope)}
    />
  );
}
