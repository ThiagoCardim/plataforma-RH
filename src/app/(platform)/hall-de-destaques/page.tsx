import { getAccess } from "@/modules/access/server";
import { realDocumentsContext } from "@/modules/people/document-scope";
import { redirectSimulation } from "@/modules/profile-simulation/server";
import { careerScope } from "@/modules/career/access";
import { demoPerformance } from "@/modules/performance/fixtures";
import { hallProjection } from "@/modules/performance/model";
import { HallWorkspace } from "@/modules/performance/hall";
export const metadata = { title: "Hall de Destaques" };
export default async function Page() {
  await redirectSimulation(`/hall-de-destaques`);

  const scope = await careerScope();
  const access = await getAccess();
  return (
    <HallWorkspace
      key={scope.key}
      scope={scope}
      context={{ people: realDocumentsContext(access) }}
      initial={hallProjection(demoPerformance(scope), scope)}
    />
  );
}
