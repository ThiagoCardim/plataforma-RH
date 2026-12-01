import { redirectSimulation } from "@/modules/profile-simulation/server";
import { redirect } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await redirectSimulation(`/politicas-internas/${(await params).id}`);

  const { id } = await params;
  redirect(`/politicas-compliance/${encodeURIComponent(id)}`);
}
