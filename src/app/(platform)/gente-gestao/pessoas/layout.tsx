import { realDocumentsContext } from "@/modules/people/document-scope";
import { redirect } from "next/navigation";
import { simulationContext } from "@/modules/profile-simulation/server";
import { requirePermission } from "@/modules/access/server";
import { DemoProvider } from "@/modules/people/components/demo-provider";
export default async function PeopleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if ((await simulationContext()).view) return <>{children}</>;
  const access = await requirePermission("people.management.view");
  if (!access.roles.some((role) => role === "hr" || role === "director"))
    redirect("/acesso-negado");
  return (
    <DemoProvider
      key={`${access.user.id}:${access.organization.id}`}
      organizationId={access.organization.id}
      documentScope={realDocumentsContext(access)}
      author={access.displayName}
      canEdit={access.roles.some(
        (role) => role === "hr" || role === "director",
      )}
    >
      {children}
    </DemoProvider>
  );
}
