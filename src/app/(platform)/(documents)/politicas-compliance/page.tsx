import { redirectSimulation } from "@/modules/profile-simulation/server";
import { documentsAccess } from "@/modules/documents/access";
import { DocumentWorkspace } from "@/modules/documents/workspace";
export const metadata = { title: "Políticas e Compliance" };
export default async function Page() {
  await redirectSimulation(`/politicas-compliance`);

  await documentsAccess();
  return <DocumentWorkspace library="politicas-compliance" />;
}
