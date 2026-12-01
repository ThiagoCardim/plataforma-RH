import "server-only";
import Link from "next/link";
import { previewCapabilities, type SimulationView } from "./model";
import {
  simulationCareer,
  simulationPdi,
  simulationPerformance,
  simulationJourney,
  journeyScope,
  simulationHomeOffice,
} from "./fixtures";
function Unavailable({
  title = "Visualização indisponível neste perfil",
}: {
  title?: string;
}) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm leading-6 text-muted-foreground">
        Esta combinação segue os limites demonstrativos já implementados no
        módulo. Nenhum dado do perfil real foi carregado. Use o seletor para
        explorar outra visualização; estas regras não definem permissões
        definitivas.
      </p>
      <Link className="text-sm text-primary underline" href="/simulacao/home">
        Ir ao início da simulação
      </Link>
    </section>
  );
}
export async function renderSimulation(
  v: SimulationView,
  path: string,
  query: Record<string, string | string[] | undefined>,
) {
  const c = v.scope,
    cap = previewCapabilities(v);
  const q = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : undefined;
  if (path === "/home" || path === "/") {
    const links = [
      { path: "/onboarding-offboarding", name: "Meu Onboarding" },
      { path: "/home-office", name: "Home Office" },
      { path: "/youcon-academy", name: "YouCon Academy" },
      { path: "/politicas-compliance", name: "Políticas e Compliance" },
      { path: "/programa-de-indicacao-de-vagas", name: "YouConnect" },
      ...(cap.employee
        ? [
            { path: "/plano-de-carreira", name: "Minha carreira" },
            { path: "/pdi", name: "PDI" },
            {
              path: "/avaliacao-de-desempenho",
              name: "Avaliação de Desempenho",
            },
          ]
        : []),
      ...(c.leader && cap.employee
        ? [{ path: "/metas-dos-lideres", name: "Minhas metas de liderança" }]
        : []),
    ];
    return (
      <div className="space-y-6">
        <section className="rounded-3xl bg-stone-950 p-7 text-white">
          <p className="text-xs uppercase tracking-widest text-orange-400">
            YouCon People · ambiente fictício
          </p>
          <h1 className="mt-4 text-3xl font-semibold">Olá, {v.label}.</h1>
          <p className="mt-4 text-sm text-stone-300">
            {v.contract} · {v.sectorLabel}. Explore as telas e ações
            demonstrativas deste perfil sem mudar sua conta real.
          </p>
        </section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((l) => (
            <Link
              key={l.path}
              href={"/simulacao" + l.path}
              className="rounded-2xl border bg-card p-5 font-medium transition-colors hover:border-orange-300"
            >
              {l.name}
              <p className="mt-2 text-xs font-normal text-muted-foreground">
                Abrir visualização com dados fictícios →
              </p>
            </Link>
          ))}
        </div>
      </div>
    );
  }
  if (path === "/gente-gestao/dashboard")
    return cap.management ? (
      <section className="space-y-3 rounded-2xl border bg-card p-6">
        <h1 className="text-2xl font-semibold">Dashboard Gerencial</h1>
        <p className="text-sm text-muted-foreground">
          Estrutura demonstrativa. Nenhum indicador real ou dado de
          profissionais foi consultado.
        </p>
      </section>
    ) : (
      <Unavailable />
    );
  if (path.startsWith("/gente-gestao")) {
    if (!cap.management) return <Unavailable />;
    const { DemoProvider } = await import("../people/components/demo-provider");
    let content;
    const parts = path.split("/").filter(Boolean);
    if (path.endsWith("/nova")) {
      const { PersonForm } = await import("../people/components/person-form");
      content = <PersonForm />;
    } else if (parts[1] === "pessoas" && parts[2]) {
      if (parts[3] === "editar") {
        const { PersonForm } = await import("../people/components/person-form");
        content = <PersonForm personId={parts[2]} />;
      } else {
        const { PersonDetail } =
          await import("../people/components/person-detail");
        content = <PersonDetail personId={parts[2]} />;
      }
    } else {
      const { PeopleList } = await import("../people/components/people-list");
      content = <PeopleList />;
    }
    return (
      <DemoProvider key={v.key} organizationId={c.org} canEdit>
        {content}
      </DemoProvider>
    );
  }
  if (path === "/plano-de-carreira") {
    if (!cap.employee) return <Unavailable />;
    const { CareerWorkspace } = await import("../career/workspace");
    const state = simulationCareer(v);
    if (!state.sectors.some((s) => s.id === v.sector))
      return (
        <Unavailable title="Trilhas demonstrativas ainda não configuradas para este setor" />
      );
    return <CareerWorkspace key={v.key} scope={c} initial={state} />;
  }
  if (path === "/pdi") {
    if (!cap.pdi) return <Unavailable />;
    const { PdiWorkspace } = await import("../pdi/workspace");
    return <PdiWorkspace key={v.key} scope={c} initial={simulationPdi(v)} />;
  }
  if (path === "/avaliacao-de-desempenho") {
    if (!cap.performance) return <Unavailable />;
    const { EvaluationWorkspace } = await import("../performance/evaluation");
    const pdi = simulationPdi(v),
      career = cap.management ? simulationCareer(v) : null;
    return (
      <EvaluationWorkspace
        key={v.key}
        scope={c}
        initial={simulationPerformance(v)}
        bridgeTargets={{
          plans: pdi.plans.map((p) => ({
            id: p.id,
            person: p.person,
            name: p.draft?.title || p.cycle.name,
          })),
          cycles:
            career?.finance?.cycles
              .filter((x) => x.status === "Aberto")
              .map((x) => ({ id: x.id, name: x.name })) ?? [],
        }}
      />
    );
  }
  if (path === "/metas-dos-lideres") {
    if (!cap.management && (!c.leader || !cap.employee)) return <Unavailable />;
    const { LeaderGoalsWorkspace } =
      await import("../performance/leader-goals");
    return (
      <LeaderGoalsWorkspace
        key={v.key}
        scope={c}
        initial={simulationPerformance(v)}
      />
    );
  }
  if (path === "/hall-de-destaques") {
    const { HallWorkspace } = await import("../performance/hall");
    const { hallProjection } = await import("../performance/model");
    return (
      <HallWorkspace
        key={v.key}
        scope={c}
        initial={hallProjection(simulationPerformance(v), c)}
      />
    );
  }
  if (path === "/cultura") {
    const { CultureWorkspace } = await import("../culture/workspace"),
      { demoCulture } = await import("../culture/fixtures"),
      { culturalRecognitions } = await import("../culture/model");
    return (
      <CultureWorkspace
        key={v.key}
        scope={c}
        initial={demoCulture(c)}
        initialRecognitions={culturalRecognitions(simulationPerformance(v), c)}
      />
    );
  }
  if (path === "/youcon-academy") {
    const { AcademyWorkspace } = await import("../academy/workspace"),
      { demoAcademy } = await import("../academy/fixtures");
    return (
      <AcademyWorkspace
        key={v.key}
        scope={c}
        initial={demoAcademy(c)}
        targets={[]}
        initialContent={q("content")}
      />
    );
  }
  if (path === "/onboarding-offboarding" || path === "/offboarding") {
    const off = path === "/offboarding";
    if (off && !cap.offboarding) return <Unavailable />;
    const { OnboardingWorkspace } = await import("../onboarding/workspace"),
      { demoCulture } = await import("../culture/fixtures");
    return (
      <OnboardingWorkspace
        key={v.key + path}
        scope={journeyScope(v, off)}
        initial={simulationJourney(v, off)}
        academyScope={c}
        initialCulture={off ? undefined : demoCulture(c)}
      />
    );
  }
  if (path === "/home-office") {
    const { HomeOfficeWorkspace } = await import("../home-office/workspace");
    const fixture = simulationHomeOffice(v);
    return (
      <HomeOfficeWorkspace
        key={v.key}
        scope={fixture.scope}
        initial={fixture.state}
      />
    );
  }
  if (path === "/programa-de-indicacao-de-vagas") {
    const { YouConnectWorkspace } = await import("../youconnect/workspace"),
      { demoYouConnect } = await import("../youconnect/model");
    return (
      <YouConnectWorkspace key={v.key} scope={c} initial={demoYouConnect(c)} />
    );
  }
  if (path === "/pesquisas-internas") {
    if (!cap.management) return <Unavailable />;
    const { SurveysWorkspace } = await import("../surveys/workspace"),
      { demoSurveys } = await import("../surveys/model");
    return <SurveysWorkspace key={v.key} scope={c} initial={demoSurveys(c)} />;
  }
  if (
    /^\/(politicas-compliance|politicas-internas|compliance)(\/|$)/.test(
      path,
    ) ||
    path === "/compliance-e-politicas"
  ) {
    const parts = path.split("/").filter(Boolean),
      id = parts[1];
    if (id === "novo" && !cap.management) return <Unavailable />;
    const { DocumentsProvider } = await import("../documents/store"),
      { demoDocuments } = await import("../documents/fixtures"),
      { DocumentWorkspace } = await import("../documents/workspace");
    return (
      <DocumentsProvider
        key={v.key}
        initial={demoDocuments(cap.management, c.contract)}
        persistenceKey={`documents-unified-v1:${v.key}:${cap.management}:${c.contract}`}
        audience={c.contract}
        manager={cap.management}
        author={c.name}
      >
        <DocumentWorkspace library="politicas-compliance" id={id} />
      </DocumentsProvider>
    );
  }
  if (path === "/recrutamento" || path.startsWith("/recrutamento/")) {
    const { workflowViews } = await import("../recruitment/workflow-types"),
      { workflowAllowed } = await import("../recruitment/workflow-model");
    const aliases: Record<string, string> = {
      "visao-geral": "processo-seletivo",
      match: "processo-seletivo",
      modelos: "configuracoes",
      carreiras: "configuracoes",
    };
    const raw = path.split("/")[2] ?? "processo-seletivo",
      view = workflowViews.find(([id]) => id === (aliases[raw] ?? raw))?.[0];
    if (!view || !workflowAllowed(c, view)) return <Unavailable />;
    const { OperationalWorkspace } =
        await import("../recruitment/operational-workspace"),
      { demoResumeDatabase } = await import("../recruitment/resume-fixtures");
    return (
      <OperationalWorkspace
        key={v.key + view}
        initial={demoResumeDatabase(c)}
        scope={c}
        view={view}
        globalSimulation
        assessment={q("assessment")}
        assessmentToken={q("token")}
      />
    );
  }
  if (path === "/candidatura-demonstrativa") {
    if (!c.rh) return <Unavailable />;
    const { IntakePage } = await import("../recruitment/intake-page"),
      { ResumeUpdatePage } = await import("../recruitment/resume-update-page"),
      { demoResumeDatabase } = await import("../recruitment/resume-fixtures");
    return q("atualizar") ? (
      <ResumeUpdatePage
        key={v.key}
        scope={c}
        initial={demoResumeDatabase(c)}
        request={q("atualizar")!}
        token={q("token") ?? ""}
      />
    ) : (
      <IntakePage
        key={v.key}
        scope={c}
        initial={demoResumeDatabase(c)}
        admission={q("admissao")}
        token={q("token")}
      />
    );
  }
  return (
    <Unavailable title="Esta rota ainda não possui adaptação de simulação" />
  );
}
