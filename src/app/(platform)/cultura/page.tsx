import { requirePermission } from "@/modules/access/server";
import { realDocumentsContext } from "@/modules/people/document-scope";
import { redirectSimulation } from "@/modules/profile-simulation/server";
import { careerScope } from "@/modules/career/access";
import { CultureWorkspace } from "@/modules/culture/workspace";
export const metadata = { title: "Cultura YouCon" };
export default async function Page() {
  await redirectSimulation("/cultura");
  const scope = await careerScope();
  const context = realDocumentsContext(await requirePermission("home.view"));
  return <CultureWorkspace key={scope.key} scope={scope} context={context} />;
}
