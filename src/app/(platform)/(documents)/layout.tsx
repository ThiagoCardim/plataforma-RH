import { simulationContext } from "@/modules/profile-simulation/server";
import { documentsAccess } from "@/modules/documents/access";
import { demoDocuments } from "@/modules/documents/fixtures";
import { DocumentsProvider } from "@/modules/documents/store";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  if ((await simulationContext()).view) return <>{children}</>;
  const access = await documentsAccess();
  return (
    <DocumentsProvider
      key={access.key}
      initial={demoDocuments(access.manager, access.audience)}
      persistenceKey={`documents-unified-v1:${access.key}:${access.manager}:${access.audience}`}
      audience={access.audience}
      manager={access.manager}
      author={access.author}
    >
      {children}
    </DocumentsProvider>
  );
}
