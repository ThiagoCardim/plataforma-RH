import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
vi.mock("server-only", () => ({}));
vi.mock("@/modules/profile-simulation/server", () => ({
  redirectSimulation: vi.fn(async () => {}),
}));
vi.mock("@/modules/access/server", () => ({ requirePermission: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/gente-gestao/dashboard",
  redirect: (path: string) => { throw new Error(path); },
}));
import { requirePermission } from "@/modules/access/server";
import { Navigation } from "@/components/layout/navigation";
import {
  isNavigationActive,
  moduleEntries,
  routeLabel,
} from "@/modules/navigation/catalog";
const guard = vi.mocked(requirePermission);
beforeEach(() => vi.resetAllMocks());
describe("navigation preserves access and existing destinations", () => {
  it("groups the requested modules and keeps the dashboard separate", () => {
    const html = renderToStaticMarkup(
      createElement(Navigation, { management: true, dashboard: true }),
    );
    expect(html.indexOf(">Pessoas<")).toBeLessThan(
      html.indexOf(">Desempenho<"),
    );
    expect(html.indexOf(">Desempenho<")).toBeLessThan(
      html.indexOf(">Políticas<"),
    );
    expect(html.indexOf(">Políticas<")).toBeLessThan(
      html.indexOf(">Visão gerencial<"),
    );
    for (const [, entry] of moduleEntries.filter(([id]) => id !== "offboarding" && id !== "metas-dos-lideres"))
      expect(html).toContain(`aria-label="${entry.label}"`);
    expect(html).toContain('href="/gente-gestao"');
    expect(html).not.toContain("Próximos espaços");
    expect(html).not.toContain("Gente &amp; Gestão");
  });
  it("does not expose managerial links without the existing permissions", () => {
    const html = renderToStaticMarkup(
      createElement(Navigation, { management: false, dashboard: false }),
    );
    expect(html).toContain('href="/home"');
    expect(html).not.toContain("Colaboradores");
    for (const [id] of moduleEntries.filter(
      ([id]) =>
        id !== "politicas-compliance" &&
        id !== "onboarding-offboarding" &&
        id !== "offboarding" &&
        id !== "home-office" &&
        id !== "plano-de-carreira" &&
        id !== "pdi" &&
        id !== "hall-de-destaques" &&
        id !== "avaliacao-de-desempenho" &&
        id !== "metas-dos-lideres" &&
        id !== "youcon-academy" &&
        id !== "cultura" && id !== "programa-de-indicacao-de-vagas" && id !== "pesquisas-internas",
    ))
      expect(html).not.toContain(`href="/${id}"`);
    expect(html).not.toContain("Dashboard Gerencial");
  });
  it("uses the combined onboarding/offboarding menu without duplicate links", () => {
    for (const management of [true, false]) {
      const html = renderToStaticMarkup(createElement(Navigation, { management, dashboard: false }));
      expect(html).toContain('href="/onboarding-offboarding"');
      expect(html).not.toContain('href="/offboarding"');
      expect(html).toContain('href="/programa-de-indicacao-de-vagas"');
    }
  });
  it("keeps dashboard access independent of management access", () => {
    const html = renderToStaticMarkup(
      createElement(Navigation, { management: false, dashboard: true }),
    );
    expect(html).toContain("Dashboard Gerencial");
    expect(html).not.toContain("Colaboradores");
  });
  it("adds eligible career and PDI links without exposing administrative modules", () => {
    const employee = renderToStaticMarkup(
      createElement(Navigation, {
        management: false,
        dashboard: false,
        career: true,
        pdi: true,
      }),
    );
    expect(employee).toContain('href="/plano-de-carreira"');
    expect(employee).toContain('href="/pdi"');
    expect(employee).not.toContain('href="/gente-gestao"');
    expect(employee).not.toContain('href="/avaliacao-de-desempenho"');
    const pj = renderToStaticMarkup(
      createElement(Navigation, {
        management: false,
        dashboard: false,
        career: false,
        pdi: false,
      }),
    );
    expect(pj).not.toContain('href="/plano-de-carreira"');
    expect(pj).not.toContain('href="/pdi"');
  });
  it("only selects Colaboradores for its actual subtree", () => {
    expect(
      isNavigationActive(
        "/gente-gestao/pessoas/demo-1/editar",
        "/gente-gestao",
      ),
    ).toBe(true);
    expect(isNavigationActive("/gente-gestao/dashboard", "/gente-gestao")).toBe(
      false,
    );
    expect(routeLabel("/gente-gestao/pessoas")).toBe("Colaboradores");
    expect(routeLabel("/gente-gestao/pessoas/demo-1")).toBe("Ficha da pessoa");
  });
});
describe("evolved modules retain server guards", () => {
  const actor = (manager: boolean) => ({
    user: { id: "user" }, organization: { id: "org" }, displayName: "Teste",
    membership: { contract_type: "clt" }, roles: manager ? ["hr"] : ["professional"],
    permissions: manager ? ["home.view", "people.management.view"] : ["home.view"],
  } as Awaited<ReturnType<typeof requirePermission>>);
  for (const id of ["pesquisas-internas", "programa-de-indicacao-de-vagas"]) {
    it(`requires authenticated access to ${id}`, async () => {
      guard.mockRejectedValue(new Error("denied"));
      const { default: Page } = await import(`../src/app/(platform)/${id}/page.tsx`);
      await expect(Page()).rejects.toThrow("denied");
      expect(guard).toHaveBeenCalledWith("home.view");
    });
  }
  it("allows authenticated staff to participate while keeping management scoped", async () => {
    const { default: Page } = await import("../src/app/(platform)/pesquisas-internas/page");
    guard.mockResolvedValue(actor(false));
    expect((await Page()).props.scope.rh).toBe(false);
    guard.mockResolvedValue(actor(true));
    expect((await Page()).props.scope.rh).toBe(true);
  });
  it("allows authenticated professionals to access referrals in their own scope", async () => {
    const { default: Page } = await import("../src/app/(platform)/programa-de-indicacao-de-vagas/page");
    guard.mockResolvedValue(actor(false));
    const page = await Page();
    expect(page.props.scope.user).toBe("user");
    expect(page.props.scope.rh).toBe(false);
  });
});
