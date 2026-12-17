import { describe, it, expect } from "vitest";
import { simulationEnvironment } from "@/modules/profile-simulation/environment";
import { eligible } from "@/modules/profile-simulation/model";
describe("Demonstration-only profile switching", () => {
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
  it("cannot enable switching on the production origin or production runtime", () => {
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
