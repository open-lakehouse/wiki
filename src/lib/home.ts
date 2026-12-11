// The Main Page's curated parts: the stack layers, the learning paths, the
// popular comparisons and the search chips. Everything else on the Main Page
// (counts, "Did you know", latest releases, lifecycle) comes from the pages
// themselves, in src/lib/home-data.ts.
//
// Every title here must be an existing page that is not a redirect:
// `checkHome` below fails `bun run check:content` and `bun run build` on one
// that isn't. Titles are page titles, as in the page's frontmatter.
import { parseTitle } from "./titles.ts";

/** Who governs a project, as its article states and cites. */
export type Governance = "ASF" | "LF" | "SPEC";

export const GOVERNANCE: Record<Governance, string> = {
  ASF: "Apache Software Foundation",
  LF: "Linux Foundation",
  SPEC: "Open API or format specification",
};

/** A link to an article, with an optional shorter label. */
export interface HomeLink {
  title: string;
  label?: string;
}

export interface FeaturedTitle extends HomeLink {
  /** Set only where the article itself states and cites the governing body. */
  badge?: Governance;
}

export type LayerTone = "agents" | "pipelines" | "engines" | "catalogs" | "tables" | "files" | "storage";

export interface StackLayer {
  name: string;
  tone: LayerTone;
  /** The categories whose articles the layer counts, without duplicates. */
  categories: readonly string[];
  /** The category page the layer's row links to. */
  hub: string;
  featured: readonly FeaturedTitle[];
}

/** The open lakehouse stack, top to bottom. */
export const STACK: readonly StackLayer[] = [
  {
    name: "AI agents",
    tone: "agents",
    categories: ["AI agents"],
    hub: "AI agents",
    featured: [
      { title: "Model Context Protocol", badge: "LF" },
      { title: "Tool calling" },
      { title: "Text-to-SQL" },
      { title: "Semantic layer" },
    ],
  },
  {
    name: "Pipelines",
    tone: "pipelines",
    categories: ["Pipelines and orchestration"],
    hub: "Pipelines and orchestration",
    featured: [
      { title: "Spark Declarative Pipelines" },
      { title: "Structured Streaming" },
      { title: "Apache Airflow", label: "Airflow", badge: "ASF" },
      { title: "dbt" },
    ],
  },
  {
    name: "Engines",
    tone: "engines",
    categories: ["Apache Spark", "Query engines"],
    hub: "Query engines",
    featured: [
      { title: "Apache Spark", label: "Spark", badge: "ASF" },
      { title: "Trino" },
      { title: "DuckDB" },
      { title: "Apache Flink", label: "Flink", badge: "ASF" },
    ],
  },
  {
    name: "Catalogs",
    tone: "catalogs",
    categories: ["Catalogs"],
    hub: "Catalogs",
    featured: [
      { title: "Unity Catalog", badge: "LF" },
      { title: "Apache Polaris", label: "Polaris", badge: "ASF" },
      { title: "Iceberg REST catalog", badge: "SPEC" },
      { title: "Apache Gravitino", label: "Gravitino", badge: "ASF" },
    ],
  },
  {
    name: "Table formats",
    tone: "tables",
    categories: ["Table formats"],
    hub: "Table formats",
    featured: [
      { title: "Apache Iceberg", label: "Iceberg", badge: "ASF" },
      { title: "Delta Lake", badge: "LF" },
      { title: "Apache Hudi", label: "Hudi", badge: "ASF" },
      { title: "Apache Paimon", label: "Paimon", badge: "ASF" },
    ],
  },
  {
    name: "File formats",
    tone: "files",
    categories: ["File formats"],
    hub: "File formats",
    featured: [
      { title: "Apache Parquet", label: "Parquet", badge: "ASF" },
      { title: "Apache ORC", label: "ORC", badge: "ASF" },
      { title: "Apache Avro", label: "Avro", badge: "ASF" },
      { title: "Lance file format", label: "Lance" },
    ],
  },
  {
    name: "Storage",
    tone: "storage",
    categories: ["Object storage"],
    hub: "Object storage",
    featured: [
      { title: "Object storage" },
      { title: "Amazon S3 consistency model", label: "Amazon S3" },
      { title: "HDFS" },
      { title: "Ceph" },
    ],
  },
];

export type PathTone = "green" | "blue" | "yellow" | "navy";

export interface LearningPath {
  name: string;
  description: string;
  tone: PathTone;
  /** The articles to read, in order: 5 to 9. */
  steps: readonly string[];
}

export const PATHS: readonly LearningPath[] = [
  {
    name: "Upgrade to Spark 4",
    description: "ANSI by default, new config defaults, Spark Connect",
    tone: "green",
    steps: [
      "Spark 3 to Spark 4 migration",
      "Apache Spark 4.0",
      "Spark SQL ANSI mode",
      "Spark 4 configuration default changes",
      "Spark 4 deprecations and removals",
      "Java versions for Spark",
      "Python versions for PySpark",
      "Spark Connect vs classic Spark",
    ],
  },
  {
    name: "Pick a table format",
    description: "Iceberg, Delta and Hudi, and how they interoperate",
    tone: "blue",
    steps: [
      "Open table format",
      "File format vs table format",
      "Apache Iceberg",
      "Delta Lake",
      "Apache Hudi",
      "Copy-on-write and merge-on-read",
      "Table format interoperability",
    ],
  },
  {
    name: "Build a streaming pipeline",
    description: "Event time, state stores and checkpoints",
    tone: "yellow",
    steps: [
      "Stream processing",
      "Structured Streaming",
      "Event time and processing time",
      "Watermark",
      "Windowing (stream processing)",
      "Stateful stream processing",
      "State store",
      "Streaming checkpoint",
      "Exactly-once semantics",
    ],
  },
  {
    name: "Declarative pipelines",
    description: "Flows, AUTO CDC and the spark-pipelines CLI",
    tone: "navy",
    steps: [
      "Spark Declarative Pipelines",
      "Spark Declarative Pipelines quickstart",
      "Dataflow graph (Spark Declarative Pipelines)",
      "Flow (Spark Declarative Pipelines)",
      "Streaming table",
      "Materialized view (Spark Declarative Pipelines)",
      "AUTO CDC (Spark Declarative Pipelines)",
      "Spark-pipelines CLI",
    ],
  },
  {
    name: "Connect an AI agent",
    description: "MCP, tool calling and tool safety",
    tone: "green",
    steps: ["Agentic lakehouse", "Model Context Protocol", "MCP server", "Tool calling", "MCP tool safety", "Text-to-SQL"],
  },
  {
    name: "Spark on a laptop",
    description: "Local mode, Project Feather, Spark vs DuckDB",
    tone: "blue",
    steps: [
      "Spark on a laptop",
      "Spark local mode",
      "Single-node vs cluster Spark configuration",
      "Small-query overhead in Spark",
      "Project Feather (Apache Spark)",
      "Spark vs DuckDB for small data",
    ],
  },
];

export const COMPARISONS_CATEGORY = "Comparisons";

export const POPULAR_COMPARISONS: readonly HomeLink[] = [
  { title: "Iceberg v2 vs v3" },
  { title: "Spark vs DuckDB for small data" },
  { title: "Spark Connect vs classic Spark" },
  { title: "Spark Connect client", label: "Spark Connect clients" },
  { title: "Spark Declarative Pipelines vs dbt" },
  { title: "Lakehouse vs data warehouse" },
];

/** The hero's search box: its example question, and the chips under it. */
export const SEARCH_PLACEHOLDER = "Is GraphX deprecated? What changed in Spark 4.3?";

export const SEARCH_CHIPS: readonly HomeLink[] = [
  { title: "Iceberg format version 3", label: "Iceberg v3" },
  { title: "Apache Spark 4.3", label: "Spark 4.3" },
  { title: "Spark Connect" },
  { title: "AUTO CDC (Spark Declarative Pipelines)", label: "AUTO CDC" },
  { title: "Project Feather (Apache Spark)", label: "Project Feather" },
];

/** What a title is: an article, a redirect, or nothing. */
export type TitleKind = "page" | "redirect" | "missing";

const PATH_STEPS = { min: 5, max: 9 };

/**
 * Problems with the curated lists: titles that aren't pages (or are
 * redirects), paths too short or too long, a step listed twice. Run by the
 * content check and the build, which both fail on any.
 */
export function checkHome(kindOf: (key: string) => TitleKind): string[] {
  const problems: string[] = [];
  const title = (where: string, name: string) => {
    const kind = kindOf(parseTitle(name).key);
    if (kind !== "page") problems.push(`${where}: "${name}" ${kind === "redirect" ? "is a redirect" : "is not a page"}`);
  };
  const category = (where: string, name: string) => title(where, `Category:${name}`);
  for (const layer of STACK) {
    for (const name of layer.categories) {
      // A category needs members, not necessarily a page of its own; the hub must have a page.
      if (kindOf(parseTitle(`Category:${name}`).key) === "missing") problems.push(`stack "${layer.name}": no category "${name}"`);
    }
    category(`stack "${layer.name}" hub`, layer.hub);
    for (const item of layer.featured) title(`stack "${layer.name}"`, item.title);
  }
  for (const path of PATHS) {
    if (path.steps.length < PATH_STEPS.min || path.steps.length > PATH_STEPS.max) {
      problems.push(`path "${path.name}": ${path.steps.length} steps, expected ${PATH_STEPS.min} to ${PATH_STEPS.max}`);
    }
    const seen = new Set<string>();
    for (const step of path.steps) {
      title(`path "${path.name}"`, step);
      const key = parseTitle(step).key;
      if (seen.has(key)) problems.push(`path "${path.name}": "${step}" is listed twice`);
      seen.add(key);
    }
  }
  category("comparisons", COMPARISONS_CATEGORY);
  for (const item of POPULAR_COMPARISONS) title("popular comparisons", item.title);
  for (const item of SEARCH_CHIPS) title("search chips", item.title);
  if (SEARCH_CHIPS.length < 5 || SEARCH_CHIPS.length > 7) problems.push(`search chips: ${SEARCH_CHIPS.length}, expected 5 to 7`);
  return problems;
}
