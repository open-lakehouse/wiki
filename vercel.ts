import type { VercelConfig } from "@vercel/config/v1";

// Vercel installs from the public npm registry, so bun.lock must not carry a
// private proxy's URLs (.agents/rules/bun-clean-lock-rule.mdc).
export const config: VercelConfig = {
  bunVersion: "1.x",
  installCommand: "bun install --frozen-lockfile",
  buildCommand: "bun run build",
};
