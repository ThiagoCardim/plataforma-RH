import { redirect } from "next/navigation";
import { simulationContext } from "@/modules/profile-simulation/server";
import { renderSimulation } from "@/modules/profile-simulation/render";
export const metadata = {
  title: "Simulação de perfil · YouCon People",
  robots: { index: false, follow: false },
};
export default async function SimulationPage({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { view } = await simulationContext();
  if (!view) redirect("/home");
  const p = await params;
  return renderSimulation(
    view,
    "/" + (p.path?.join("/") || "home"),
    await searchParams,
  );
}
