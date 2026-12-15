import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/modules/profile-simulation/server", () => ({
  redirectSimulation: vi.fn(async () => {}),
}));
vi.mock("@/modules/access/server", () => ({ requirePermission: vi.fn() }));
import { requirePermission } from "@/modules/access/server";
import Home from "@/app/(platform)/home/page";
import Management from "@/app/(platform)/gente-gestao/page";
import Dashboard from "@/app/(platform)/gente-gestao/dashboard/page";
const guard = vi.mocked(requirePermission);
beforeEach(() => vi.clearAllMocks());
describe("presentation respects existing access boundaries", () => {
  for (const role of [
    "professional",
    "leadership",
    "hr",
    "director",
  ] as const) {
    it(`shows only authorized Home shortcuts for ${role}`, async () => {
      const managerial = role === "hr" || role === "director";
      guard.mockResolvedValue({
        displayName: "Pessoa de revisão",
        user: { id: "user" },
        organization: { id: "org", name: "Organização sintética" },
        membership: { contract_type: "pj" },
        roles: [role],
        permissions: managerial
          ? ["home.view", "people.management.view", "people.dashboard.view"]
          : ["home.view"],
      } as Awaited<ReturnType<typeof requirePermission>>);
      const page = await Home();
      expect(guard).toHaveBeenCalledWith("home.view");
      const hrefs = page.props.options.map((x: { href: string }) => x.href);
      expect(hrefs.includes("/gente-gestao/pessoas")).toBe(managerial);
      expect(hrefs.includes("/gente-gestao/dashboard")).toBe(managerial);
      expect(hrefs.includes("/programa-de-indicacao-de-vagas")).toBe(true);
      expect(page.props.access.career).toBe(managerial);
    });
  }
  for (const displayName of ["Profissional", "  profissional  ", ""]) {
    it(`passes display name and restricted access to the Home workspace: ${displayName}`, async () => {
      guard.mockResolvedValue({
        displayName,
        user: { id: "user" },
        organization: { id: "org", name: "Organização sintética" },
        membership: { contract_type: "pj" },
        roles: ["director"],
        permissions: ["home.view"],
      } as Awaited<ReturnType<typeof requirePermission>>);
      const page = await Home();
      expect(page.props.displayName).toBe(displayName);
      expect(page.props.organization).toBe("Organização sintética");
      expect(page.props.access.dashboard).toBe(false);
    });
  }
  it("keeps the management page server guard", async () => {
    guard.mockRejectedValue(new Error("access denied"));
    await expect(Management()).rejects.toThrow("access denied");
    expect(guard).toHaveBeenCalledWith("people.management.view");
  });
  it("keeps the dashboard page server guard", async () => {
    guard.mockRejectedValue(new Error("access denied"));
    await expect(Dashboard()).rejects.toThrow("access denied");
    expect(guard).toHaveBeenCalledWith("people.dashboard.view");
  });
});
