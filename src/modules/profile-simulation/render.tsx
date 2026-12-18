import { simulationMonthlyContext } from "../performance/monthly-context";
import "server-only";
import { simulatedDocumentsContext } from "../people/document-scope";
import Link from "next/link";
import { previewCapabilities, type SimulationView } from "./model";
import {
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
    const { HomeWorkspace } = await import("../home/workspace");
    const { availableShortcuts } = await import("../home/model");
    const access = {
      contract: v.contract,
      people: cap.management,
      dashboard: cap.management,
      management: cap.management,
      leader: cap.leader,
      career:
        cap.career &&
        ["architecture", "engineering", "operations"].includes(v.sector),
      pdi: cap.pdi,
      performance: cap.performance,
      offboarding: cap.offboarding,
      recruitment: cap.recruitment,
    };
    const names = {
      rh: "Renata",
      diretoria: "Daniel",
      clt: "Marina",
      estagio: "Lucas",
      pj: "Caio",
      lideranca: "Ana",
    };
    return (
      <HomeWorkspace
        key={v.key}
        displayName={names[v.persona]}
        organization="YouCon · organização demonstrativa"
        preferenceKey={`home-shortcuts-v1:simulation:${v.key}`}
        options={availableShortcuts(access)}
        access={access}
        simulation
        surveyFeed={{
          key: `internal-surveys-v2:${(await import("../home-office/simulation-scope")).simulationHomeContext(v).scope.sandboxKey}`,
          scope: simulationMonthlyContext(v).scope,
        }}
        profileLabel={`${v.label} · ${v.contract} · ${v.sectorLabel}`}
      />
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
  if (path === "/meu-espaco") {
    const { DemoProvider } = await import("../people/components/demo-provider");
    const { MyDocuments } = await import("../people/components/my-documents");
    return (
      <DemoProvider
        key={v.key}
        organizationId={c.org}
        documentScope={simulatedDocumentsContext(v)}
        author={c.name}
        canEdit={cap.management}
      >
        <MyDocuments />
      </DemoProvider>
    );
  }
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
      <DemoProvider
        key={v.key}
        organizationId={c.org}
        documentScope={simulatedDocumentsContext(v)}
        author={c.name}
        canEdit
      >
        {content}
      </DemoProvider>
    );
  }
  if (path === "/plano-de-carreira") {
    if (!cap.employee) return <Unavailable />;
    const { CareerWorkspace } = await import("../career/workspace");
    return (
      <CareerWorkspace
        key={v.key}
        scope={c}
        peopleContext={simulatedDocumentsContext(v)}
      />
    );
  }
  if (path === "/pdi") {
    if (!cap.pdi) return <Unavailable />;
    const { PdiWorkspace } = await import("../pdi/workspace");
    const context = simulationMonthlyContext(v);
    return (
      <PdiWorkspace
        key={v.key}
        scope={context.scope}
        peopleContext={context.context.people}
        sharedKey={context.context.sharedKey.replace(
          "performance-monthly-v1:",
          "pdi-scenario-v1:",
        )}
        initial={simulationPdi(v)}
      />
    );
  }
  if (path === "/avaliacao-de-desempenho" || path === "/metas-dos-lideres") {
    const { MonthlyWorkspace } =
      await import("../performance/monthly-workspace");
    const monthly = simulationMonthlyContext(v);
    return (
      <MonthlyWorkspace
        key={v.key}
        scope={monthly.scope}
        context={monthly.context}
        initial={simulationPerformance(v)}
        initialTab={
          path === "/metas-dos-lideres" || q("aba") === "liderancas"
            ? "Lideranças"
            : undefined
        }
      />
    );
  }
  if (path === "/hall-de-destaques") {
    const { HallWorkspace } = await import("../performance/hall");
    const { hallProjection } = await import("../performance/model");
    const { simulationMonthlyContext } =
      await import("../performance/monthly-context");
    const hall = simulationMonthlyContext(v);
    return (
      <HallWorkspace
        key={v.key}
        scope={hall.scope}
        context={hall.context}
        initial={hallProjection(simulationPerformance(v), hall.scope)}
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
      { demoAcademy } = await import("../academy/fixtures"),
      { upgrade } = await import("../academy/v1-model"),
      { simulationAcademyContext } = await import("../academy/v1-context");
    const academy = simulationAcademyContext(v);
    return (
      <AcademyWorkspace
        key={v.key}
        scope={academy.scope}
        initial={upgrade(demoAcademy(academy.seedScope), academy.seedScope)}
        peopleContext={academy.peopleContext}
        sharedKey={academy.sharedKey}
        targets={[]}
        initialContent={q("content")}
      />
    );
  }

  if (path === "/onboarding-offboarding" || path === "/offboarding") {
    const off = path === "/offboarding";

    const { OnboardingWorkspace } = await import("../onboarding/workspace"),
      { demoCulture } = await import("../culture/fixtures");
    return (
      <OnboardingWorkspace
        key={v.key + path}
        scope={journeyScope(v, off)}
        peopleContext={simulatedDocumentsContext(v)}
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
        peopleContext={fixture.peopleContext}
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
    const { SurveysWorkspace } = await import("../surveys/workspace");
    const { simulationHomeContext } =
      await import("../home-office/simulation-scope");
    const home = simulationHomeContext(v);
    const scope = { ...c, user: home.scope.user, name: home.scope.name };
    return (
      <SurveysWorkspace
        key={v.key}
        scope={scope}
        sharedKey={`internal-surveys-v2:${home.scope.sandboxKey}`}
        peopleContext={home.peopleContext}
        legacyKey={`internal-surveys-v1:${c.key}`}
      />
    );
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
