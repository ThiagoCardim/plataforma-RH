/** Trusted server configuration only; cookies, query strings and request headers cannot enable simulation. */
export function simulationEnvironment(config: {
  vercel?: string;
  environment?: string;
  origin?: string;
  allowProductionSimulation?: boolean;
}): "preview" | "production" | "demo" {
  // Explicit server-side authorization for the isolated fictitious experience.
  if (config.allowProductionSimulation === true) return "demo";
  if (config.vercel === "production" || config.environment === "production")
    return "production";
  let origin = "";
  try {
    if (config.origin) origin = new URL(config.origin).origin;
  } catch {
    return "production";
  }
  if (origin === "https://rh.youconprojetos.com.br") return "production";
  if (config.vercel === "preview") return "preview";
  return config.environment === "demo" &&
    origin === "https://rh-preview.youconprojetos.com.br"
    ? "preview"
    : "production";
}
