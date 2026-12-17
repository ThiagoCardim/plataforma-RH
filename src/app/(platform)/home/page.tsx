import { careerScope } from "@/modules/career/access";
import { localSurveyKey } from "@/modules/surveys/engine";
import { redirectSimulation } from "@/modules/profile-simulation/server";
import { requirePermission } from "@/modules/access/server";
import { HomeWorkspace } from "@/modules/home/workspace";
import { availableShortcuts, type HomeAccess } from "@/modules/home/model";
export const metadata = { title: "Início" };
export default async function Home() {
  await redirectSimulation("/home");
  const a = await requirePermission("home.view"),
    management =
      a.permissions.includes("people.management.view") &&
      a.roles.some((r) => r === "hr" || r === "director"),
    leader = a.roles.includes("leadership"),
    employee = a.membership.contract_type !== "pj";
  const access: HomeAccess = {
    contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
      a.membership.contract_type
    ],
    people: a.permissions.includes("people.management.view"),
    dashboard: a.permissions.includes("people.dashboard.view"),
    management,
    leader,
    career: management || employee,
    pdi: management || employee,
    performance: true,
    offboarding: management || leader,
    recruitment: management
      ? a.roles.includes("hr")
        ? "hr"
        : "director"
      : leader
        ? "leader"
        : null,
  };
  const surveyScope = await careerScope();
  return (
    <HomeWorkspace
      key={`${a.organization.id}:${a.user.id}`}
      displayName={a.displayName}
      organization={a.organization.name}
      preferenceKey={`home-shortcuts-v1:real:${a.organization.id}:${a.user.id}`}
      options={availableShortcuts(access)}
      access={access}
      surveyFeed={{ key: localSurveyKey(surveyScope), scope: surveyScope }}
    />
  );
}
