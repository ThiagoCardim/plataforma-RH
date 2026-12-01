import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAccess } from "../access/server";
import {
  eligible,
  resolveSelection,
  simulationCookie,
  simulationPath,
} from "./model";
export const simulationContext = cache(async () => {
  const real = await getAccess(),
    actor = {
      user: real.user.id,
      org: real.organization.id,
      roles: real.roles,
      permissions: real.permissions,
    };
  const available = eligible(actor, process.env.VERCEL_ENV);
  const view = available
    ? resolveSelection(
        (await cookies()).get(simulationCookie)?.value,
        actor,
        process.env.VERCEL_ENV,
      )
    : null;
  return { available, view, actor };
});
export async function redirectSimulation(
  path: string,
  query?: Record<string, string | string[] | undefined>,
) {
  const { view } = await simulationContext();
  if (!view) return;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (typeof v === "string") params.set(k, v);
    else if (Array.isArray(v)) v.forEach((x) => params.append(k, x));
  }
  redirect(simulationPath(path) + (params.size ? "?" + params.toString() : ""));
}
