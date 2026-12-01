import { redirectSimulation } from "@/modules/profile-simulation/server";
import { documentsAccess } from "@/modules/documents/access";
import { DocumentWorkspace } from "@/modules/documents/workspace";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await redirectSimulation(`/politicas-compliance/${(await params).id}`);

  await documentsAccess();
  const { id } = await params;
  return <DocumentWorkspace library="politicas-compliance" id={id} />;
}
