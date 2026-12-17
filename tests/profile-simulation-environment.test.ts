import { describe, it, expect } from "vitest";
import { simulationEnvironment } from "@/modules/profile-simulation/environment";
import { eligible } from "@/modules/profile-simulation/model";
describe("Isolated fictitious profile switching", () => {
  it("defaults to disabled and requires an explicit Hostinger demo origin", () => {
    expect(simulationEnvironment({})).toBe("production");
    expect(simulationEnvironment({ environment: "demo" })).toBe("production");
    expect(
      simulationEnvironment({
        environment: "demo",
        origin: "https://rh-preview.youconprojetos.com.br",
      }),
    ).toBe("preview");
  });
  it("does not enable main-domain switching without explicit server authorization", () => {
    for (const config of [
      { vercel: "preview", origin: "https://rh.youconprojetos.com.br" },
      { environment: "demo", origin: "https://rh.youconprojetos.com.br" },
      { environment: "production", vercel: "preview" },
      {
        vercel: "production",
        environment: "demo",
        origin: "https://rh-preview.youconprojetos.com.br",
      },
    ])
      expect(simulationEnvironment(config)).toBe("production");
  });
  it("retains real RH/Director authorization checks even in the demonstration environment", () => {
    const actor = {
      user: "a",
      org: "o",
      roles: ["professional"],
      permissions: ["home.view", "people.management.view"],
    };
    expect(eligible(actor, "preview")).toBe(false);
    expect(eligible({ ...actor, roles: ["hr"] }, "preview")).toBe(true);
    expect(eligible({ ...actor, roles: ["director"] }, "production")).toBe(
      false,
    );
  });
});

it("allows the explicitly authorized main-domain demo while preserving real role and cookie boundaries", async () => {
  const { resolveSelection, simulationCookie } =
    await import("@/modules/profile-simulation/model");
  const environment = simulationEnvironment({
    environment: "production",
    origin: "https://rh.youconprojetos.com.br",
    allowProductionSimulation: true,
  });
  expect(environment).toBe("demo");
  const actor = {
    user: "a",
    org: "o",
    roles: ["hr"],
    permissions: ["home.view", "people.management.view"],
  };
  expect(eligible(actor, environment)).toBe(true);
  expect(eligible({ ...actor, roles: ["professional"] }, environment)).toBe(
    false,
  );
  expect(eligible({ ...actor, permissions: ["home.view"] }, environment)).toBe(
    false,
  );
  const cookie = JSON.stringify({
    persona: "clt",
    contract: "CLT",
    sector: "architecture",
    actor: "a",
    org: "o",
  });
  const view = resolveSelection(cookie, actor, environment);
  expect(view?.scope.org).toContain("simulation-org:");
  expect(
    resolveSelection(cookie, { ...actor, user: "other" }, environment),
  ).toBeNull();
  expect(
    resolveSelection(cookie, { ...actor, org: "other" }, environment),
  ).toBeNull();
  expect(simulationCookie).toBeTruthy();
});
