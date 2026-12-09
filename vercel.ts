import type { VercelConfig } from "@vercel/config/v1";

// Vercel installs from the public npm registry, so bun.lock must not carry a
// private proxy's URLs (.agents/rules/bun-clean-lock-rule.mdc).
//
// Its build clone is shallow, and page dates come from git history
// (src/lib/git-dates.ts), so the build first fetches the full history
// (scripts/unshallow.ts). That step never fails the build.
export const config: VercelConfig = {
  bunVersion: "1.x",
  installCommand: "bun install --frozen-lockfile",
  buildCommand: "bun scripts/unshallow.ts; bun run build",
};
