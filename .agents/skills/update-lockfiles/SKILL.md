---
name: update-lockfiles
description: >-
  Update bun.lock after any dependency change, strip private registry proxy
  URLs from it, and verify it matches package.json. Use when adding, removing,
  or upgrading a package; when package.json dependencies change; when a Vercel
  build fails with install errors such as ENOTFOUND or a registry host it
  can't reach; or when the user mentions lockfiles, bun.lock, or
  strip-lock-proxy.
---

# Update lockfiles

`bun.lock` is the only lockfile. Vercel installs with `bun install`
(`vercel.ts`), from the public npm registry. It must pin every dependency in
`package.json` and must not contain private proxy URLs. Rule:
`.agents/rules/bun-clean-lock-rule.mdc`.

## Workflow

```
- [ ] 1. Change dependencies with bun
- [ ] 2. Strip proxy URLs
- [ ] 3. Verify
- [ ] 4. Commit package.json + bun.lock together
```

Step 1 needs registry access (request `full_network` in the sandbox).

### 1. Change dependencies with bun

```bash
bun add <pkg>            # or: bun add -d <pkg>, bun remove <pkg>, bun update <pkg>
```

This updates `package.json` and `bun.lock`. Pin exact versions (`bun add
--exact`), as the rest of `package.json` does. `bunfig.toml` enforces a 24h
`minimumReleaseAge` supply-chain guard; don't add `minimumReleaseAgeExcludes`
entries without asking the user.

### 2. Strip proxy URLs

```bash
bun run strip-lock-proxy
```

`postinstall` already runs this after `bun install`, but `bun add` and
`bun remove` can rewrite the lockfile afterwards, so run it again. Logic:
`scripts/strip-bun-lock-proxy.ts`.

### 3. Verify

```bash
bun run strip-lock-proxy:check    # no proxy URLs in bun.lock
bun install --frozen-lockfile     # bun.lock matches package.json
```

### 4. Commit

Stage `package.json` and `bun.lock` in the same commit. The pre-commit hook
(`.githooks/pre-commit`, enabled with `git config core.hooksPath .githooks`)
re-strips a staged `bun.lock`.

## Diagnosing a failed Vercel install

- **`ENOTFOUND` / timeouts on a non-npmjs host:** proxy URLs were committed.
  Run `bun run strip-lock-proxy:check`, then step 2.
- **`lockfile had changes, but lockfile is frozen`:** `bun.lock` is out of date
  for `package.json`. Run `bun install`, then steps 2 and 3.
