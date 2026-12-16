import { redirectSimulation } from "@/modules/profile-simulation/server";
import { careerScope } from "@/modules/career/access";
import { admin } from "@/modules/career/model";
import { demoCareer } from "@/modules/career/fixtures";
import { demoPdi } from "@/modules/pdi/fixtures";
import { demoPerformance } from "@/modules/performance/fixtures";
import { MonthlyWorkspace } from "@/modules/performance/monthly-workspace";
import { realDocumentsContext } from "@/modules/people/document-scope";
import { getAccess } from "@/modules/access/server";
export const metadata = { title: "Avaliação de Desempenho" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  await redirectSimulation(`/avaliacao-de-desempenho`);

  const scope = await careerScope();
  const access = await getAccess();
  const params = await searchParams;
  const p =
    admin(scope) || (scope.leader && scope.contract !== "PJ")
      ? demoPdi(scope)
      : null;
  return (
    <MonthlyWorkspace
      key={scope.key}
      scope={scope}
      context={{ people: realDocumentsContext(access) }}
      initialTab={params.aba === "liderancas" ? "Lideranças" : undefined}
      initial={demoPerformance(scope)}
      bridgeTargets={{
        plans:
          p?.plans.map((x) => ({
            id: x.id,
            person: x.person,
            name: `${p.people.find((v) => v.id === x.person)?.name} · ${x.cycle.name}`,
          })) ?? [],
        cycles: admin(scope)
          ? demoCareer(scope)
              .finance!.cycles.filter((c) => c.status === "Aberto")
              .map((c) => ({ id: c.id, name: c.name }))
          : [],
      }}
    />
  );
}
