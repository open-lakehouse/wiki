// Each page's compiled MDX module, loaded on demand (one chunk per page).
// Route loaders call loadPageModule() so the module is ready before the page
// renders; components read it with usePageModule(). Same pattern as
// unitycatalog.io's blog (uc-website src/content/post-modules.ts).
import type { MDXComponents } from "mdx/types";
import { use, type ComponentType } from "react";

import type { FaqEntry } from "../../plugins/remark-faq.ts";
import type { Heading } from "../../plugins/rehype-heading-ids.ts";

export type { FaqEntry, Heading };

export interface PageModule {
  default: ComponentType<{ components?: MDXComponents }>;
  headings: Heading[];
  /** The page's "Frequently asked questions" entries (plugins/remark-faq.ts). */
  faq: FaqEntry[];
}

const loaders = import.meta.glob<PageModule>("/src/content/*/*.mdx");

type TrackedPromise<T> = Promise<T> & { status?: string; value?: T };
const modules = new Map<string, TrackedPromise<PageModule>>();

/** `file` is the page's path from the repository root, as in the page index. */
export function loadPageModule(file: string): Promise<PageModule> {
  let module = modules.get(file);
  if (!module) {
    const load = loaders[`/${file}`];
    if (!load) throw new Error(`No module for ${file}`);
    const promise: TrackedPromise<PageModule> = load().then((loaded) => {
      // Lets React's `use` read a loaded module without suspending.
      promise.status = "fulfilled";
      promise.value = loaded;
      return loaded;
    });
    module = promise;
    modules.set(file, module);
  }
  return module;
}

/** Reads a page's module, suspending until it has loaded (usually it has). */
export function usePageModule(file: string): PageModule {
  return use(loadPageModule(file));
}
