import { simulationMonthlyContext } from "@/modules/performance/monthly-context";
import Link from "next/link";
import {
  realDocumentsContext,
  simulatedDocumentsContext,
} from "@/modules/people/document-scope";
import { simulationHomeContext } from "@/modules/home-office/simulation-scope";
import { NotificationCenter } from "@/modules/notifications/center";
import { demoNotifications } from "@/modules/notifications/model";
import { availableShortcuts, type HomeAccess } from "@/modules/home/model";
import { simulationContext } from "@/modules/profile-simulation/server";
import { previewCapabilities } from "@/modules/profile-simulation/model";
import {
  ProfileSimulationProvider,
  ProfileSimulationSelector,
  SimulationBanner,
} from "@/modules/profile-simulation/selector";
import { personalName } from "@/lib/presentation/display-name";
import {
  UserRound,
  Building2,
  ChevronDown,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { SidebarFrame } from "./sidebar-frame";
import { Breadcrumbs } from "./breadcrumbs";
import { contractLabels } from "@/modules/access/policy";
import { Navigation } from "./navigation";
import { logout, switchOrganization } from "@/components/auth/actions";
import { Disclosure } from "@/components/ui/disclosure";
import { Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { hasPermission, roleLabels } from "@/modules/access/policy";
import type { getAccess } from "@/modules/access/server";
type Access = Awaited<ReturnType<typeof getAccess>>;
export async function Shell({
  access,
  children,
}: {
  access: Access;
  children: React.ReactNode;
}) {
  const { available, view } = await simulationContext();
  const cap = view ? previewCapabilities(view) : null;
  const realManagement =
      hasPermission(access.permissions, "people.management.view") &&
      access.roles.some((r) => r === "hr" || r === "director"),
    realLeader = access.roles.includes("leadership"),
    employee = access.membership.contract_type !== "pj";
  const notificationAccess: HomeAccess = cap
    ? {
        contract: view!.contract,
        people: cap.management,
        dashboard: cap.management,
        management: cap.management,
        leader: cap.leader,
        career:
          cap.career &&
          ["architecture", "engineering", "operations"].includes(view!.sector),
        pdi: cap.pdi,
        performance: cap.performance,
        offboarding: cap.offboarding,
        recruitment: cap.recruitment,
      }
    : {
        contract: ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
          access.membership.contract_type
        ],
        people: hasPermission(access.permissions, "people.management.view"),
        dashboard: hasPermission(access.permissions, "people.dashboard.view"),
        management: realManagement,
        leader: realLeader,
        career: realManagement || employee,
        pdi: realManagement || employee,
        performance: true,
        offboarding: realManagement || realLeader,
        recruitment: realManagement
          ? access.roles.includes("hr")
            ? "hr"
            : "director"
          : realLeader
            ? "leader"
            : null,
      };
  const documentScope = view
    ? simulatedDocumentsContext(view)
    : realDocumentsContext(access);
  const notificationDestinations = [
    ...availableShortcuts(notificationAccess),
    {
      id: "own-documents",
      title: "Meus documentos",
      description: "Documentos pessoais",
      href: "/meu-espaco",
      icon: "policies" as const,
    },
    ...(documentScope.mode === "management"
      ? [
          {
            id: "people-documents",
            title: "Documentos de colaboradores",
            description: "Conferência de documentos",
            href: "/gente-gestao/pessoas",
            icon: "people" as const,
          },
        ]
      : []),
  ];
  const name = personalName(access.displayName);
  const navigation = (
    <Navigation
      simulation={!!view}
      performance={cap?.performance ?? true}
      performanceLabel={
        (view?.contract ??
          ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
            access.membership.contract_type
          ]) === "PJ"
          ? "Qualidade das Entregas"
          : "Avaliação de Desempenho"
      }
      career={cap?.career ?? access.membership.contract_type !== "pj"}
      pdi={cap ? cap.pdi : access.membership.contract_type !== "pj"}
      recruitment={
        cap
          ? cap.recruitment
          : hasPermission(access.permissions, "people.management.view") &&
              access.roles.includes("hr")
            ? "hr"
            : hasPermission(access.permissions, "people.management.view") &&
                access.roles.includes("director")
              ? "director"
              : access.roles.includes("leadership")
                ? "leader"
                : null
      }
      operational={cap ? cap.leader : access.roles.includes("leadership")}
      management={
        cap
          ? cap.management
          : hasPermission(access.permissions, "people.management.view")
      }
      dashboard={
        cap
          ? cap.management
          : hasPermission(access.permissions, "people.dashboard.view")
      }
    />
  );
  return (
    <ProfileSimulationProvider key={view?.key ?? "real"} view={view}>
      <SidebarFrame
        sidebar={
          <>
            <div className="sidebar-brand px-2">
              <Brand dark />
            </div>
            <div className="sidebar-organization my-5 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2.5 text-white">
              <Building2 size={18} className="shrink-0 text-white/70" />
              <div className="sidebar-label min-w-0">
                <p className="text-xs font-medium leading-5">
                  {view
                    ? "YouCon · organização demonstrativa"
                    : access.organization.name}
                </p>
                <p className="mt-1 text-xs text-white/60">Organização atual</p>
              </div>
            </div>
            {navigation}
            <div className="sidebar-label mt-auto border-t border-white/15 px-2 pt-4 text-[11px] leading-5 text-white/60">
              Pessoas no centro. Sempre.
            </div>
          </>
        }
        header={
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
            <Breadcrumbs
              contract={
                view?.contract ??
                ({ clt: "CLT", intern: "Estágio", pj: "PJ" } as const)[
                  access.membership.contract_type
                ]
              }
            />
            <div className="flex shrink-0 items-center gap-2">
              <NotificationCenter
                key={view?.key ?? `${access.organization.id}:${access.user.id}`}
                items={demoNotifications(notificationDestinations)}
                documentScope={documentScope}
                performanceFeed={
                  view
                    ? {
                        scope: simulationMonthlyContext(view).scope,
                        key: simulationMonthlyContext(view).context.sharedKey,
                      }
                    : {
                        scope: {
                          user: access.user.id,
                          name: access.displayName,
                          org: access.organization.id,
                          rh: realManagement && access.roles.includes("hr"),
                          director:
                            realManagement && access.roles.includes("director"),
                          leader: realLeader,
                          contract: (
                            { clt: "CLT", intern: "Estágio", pj: "PJ" } as const
                          )[access.membership.contract_type],
                          key: `${access.organization.id}:${access.user.id}:${[...access.roles].sort().join(",")}:${access.membership.contract_type}`,
                        },
                        key: `performance-hall-v1:${access.organization.id}:${access.user.id}:${[...access.roles].sort().join(",")}:${access.membership.contract_type}`,
                      }
                }
                homeScope={view ? simulationHomeContext(view).scope : undefined}
                destinations={notificationDestinations}
                persistenceKey={
                  view
                    ? `notifications-v1:simulation:${view.key}`
                    : `notifications-v1:real:${access.organization.id}:${access.user.id}`
                }
                simulation={!!view}
              />
              <Disclosure className="relative user-menu">
                <summary
                  aria-label="Abrir menu do usuário"
                  className="flex list-none items-center gap-3 rounded-lg p-2 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                    {name ? (
                      name.slice(0, 1).toUpperCase()
                    ) : (
                      <UserRound size={17} aria-hidden="true" />
                    )}
                  </span>
                  <span className="hidden text-left md:block">
                    <span className="block max-w-44 truncate text-xs font-semibold">
                      {name || "Minha conta"}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      Perfil e acessos
                    </span>
                  </span>
                  <ChevronDown size={14} className="text-muted-foreground" />
                </summary>
                <div className="absolute right-0 top-14 z-30 w-[min(20rem,calc(100vw-2rem))] rounded-xl border bg-card p-4 shadow-lg">
                  <p className="break-words text-sm font-semibold">
                    {name || "Minha conta"}
                  </p>
                  <dl className="my-4 space-y-3 text-xs">
                    <div>
                      <dt className="text-muted-foreground">
                        Vínculo contratual
                      </dt>
                      <dd className="mt-1 font-medium">
                        {contractLabels[access.membership.contract_type]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Papéis de acesso
                      </dt>
                      <dd className="mt-1 font-medium">
                        {access.roles
                          .map((role) => roleLabels[role])
                          .join(" · ") || "Sem papel atribuído"}
                      </dd>
                    </div>
                  </dl>
                  <p className="mb-3 break-words text-xs text-muted-foreground">
                    {access.user.email}
                  </p>
                  {access.memberships.length > 1 && (
                    <form
                      action={switchOrganization}
                      className="mb-4 space-y-2"
                    >
                      <label htmlFor="organization" className="text-xs">
                        Organização
                      </label>
                      <Select
                        id="organization"
                        name="organization_id"
                        defaultValue={access.organization.id}
                        className="w-full rounded-lg border p-2 text-xs"
                      >
                        {access.memberships.map((m, i) => (
                          <option key={m.id} value={m.organization_id}>
                            {m.organization_id === access.organization.id
                              ? access.organization.name
                              : `Organização ${i + 1} · ${m.organization_id.slice(0, 8)}`}
                          </option>
                        ))}
                      </Select>
                      <Button variant="outline" size="sm" type="submit">
                        Trocar organização
                      </Button>
                    </form>
                  )}
                  {available && (
                    <div className="mb-3">
                      <ProfileSimulationSelector
                        key={view?.key ?? "real"}
                        view={view}
                      />
                    </div>
                  )}
                  <Button variant="outline" className="mb-3 w-full" asChild>
                    <Link href={(view ? "/simulacao" : "") + "/meu-espaco"}>
                      Meu Espaço
                    </Link>
                  </Button>
                  <form action={logout}>
                    <Button variant="outline" className="w-full" type="submit">
                      <LogOut />
                      Sair da plataforma
                    </Button>
                  </form>
                </div>
              </Disclosure>
            </div>
          </div>
        }
      >
        <main
          id="main-content"
          className="mx-auto max-w-[1280px] min-w-0 p-5 md:px-9 md:py-8"
        >
          {view && <SimulationBanner view={view} />}
          {children}
        </main>
        <footer className="mx-5 flex flex-wrap items-center justify-between gap-3 border-t py-4 text-[11px] text-muted-foreground md:mx-10">
          <span>YouCon People · Construindo nossa jornada</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={12} />
            Ambiente restrito
          </span>
        </footer>
      </SidebarFrame>
    </ProfileSimulationProvider>
  );
}
