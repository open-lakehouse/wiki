// Generates .content-collections/, the page index that src/lib/pages.ts imports
// as "content-collections", without Vite. `bun run dev` and `bun run build`
// generate it too (plugins/content-collections.ts); `bun run typecheck` runs
// this first, so the types exist on a fresh clone.
import { fileURLToPath } from "node:url";

import { createBuilder } from "@content-collections/core";

const builder = await createBuilder(fileURLToPath(new URL("../content-collections.ts", import.meta.url)));
let errors = 0;
builder.on("_error", ({ _event, error }) => {
  errors++;
  console.error(`[content-collections] ${_event}: ${error.message}`);
});
await builder.build();
if (errors > 0) process.exit(1);
