"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { simulationContext } from "./server";
import { simulationCookie, parseSelection, simulationPath } from "./model";
export async function chooseSimulation(data: FormData) {
  const { available, actor } = await simulationContext();
  if (!available)
    throw Error(
      "Simulação disponível somente para RH/Diretoria autenticados na homologação.",
    );
  const selection = parseSelection({
    persona: data.get("persona"),
    contract: data.get("contract"),
    sector: data.get("sector"),
  });
  if (!selection)
    throw Error("Selecione um perfil, vínculo e setor demonstrativos válidos.");
  (await cookies()).set(
    simulationCookie,
    JSON.stringify({ ...selection, actor: actor.user, org: actor.org }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 12 * 60 * 60,
    },
  );
  revalidatePath("/", "layout");
  const path = String(data.get("returnTo") ?? "/home");
  redirect(simulationPath(path));
}
export async function returnToRealProfile() {
  const { available } = await simulationContext();
  if (!available) throw Error("Ação restrita à homologação autorizada.");
  (await cookies()).delete(simulationCookie);
  revalidatePath("/", "layout");
  redirect("/home");
}
