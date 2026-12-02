import { redirectSimulation } from "@/modules/profile-simulation/server";
import { requirePermission } from "@/modules/access/server";
import { realDocumentsContext } from "@/modules/people/document-scope";
import { DemoProvider } from "@/modules/people/components/demo-provider";
import { MyDocuments } from "@/modules/people/components/my-documents";
export const metadata = { title: "Meu Espaço" };
export default async function Page() {
  await redirectSimulation("/meu-espaco");
  const a = await requirePermission("home.view");
  const scope = realDocumentsContext(a);
  return (
    <DemoProvider
      organizationId={a.organization.id}
      documentScope={scope}
      author={a.displayName}
      canEdit={scope.mode === "management"}
    >
      <MyDocuments />
    </DemoProvider>
  );
}
