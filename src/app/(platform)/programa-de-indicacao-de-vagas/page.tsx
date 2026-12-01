import { redirectSimulation } from "@/modules/profile-simulation/server";
import { careerScope } from "@/modules/career/access";
import { demoYouConnect } from "@/modules/youconnect/model";
import { YouConnectWorkspace } from "@/modules/youconnect/workspace";
export const metadata = {
  title: "YouConnect · Programa de Indicação de Vagas",
};
export default async function Page() {
  await redirectSimulation(`/programa-de-indicacao-de-vagas`);

  const scope = await careerScope();
  return (
    <YouConnectWorkspace
      key={scope.key}
      scope={scope}
      initial={demoYouConnect(scope)}
    />
  );
}
