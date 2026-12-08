// The open lakehouse navigation box at the bottom of articles (frontmatter
// `navbox: true`), formerly Template:Navbox open lakehouse. Add new articles
// here when they're written. A link is a title, or [title, label].

export type NavLink = string | readonly [title: string, label: string];

export const NAVBOX_TITLE = "Open lakehouse";

export const NAVBOX: ReadonlyArray<{ group: string; links: readonly NavLink[] }> = [
  {
    group: "Concepts",
    links: [
      "Open lakehouse",
      "Agentic lakehouse",
      "Open table format",
      "Data catalog",
      "Medallion architecture",
      "Write-audit-publish",
    ],
  },
  {
    group: "Table formats",
    links: [
      "Apache Iceberg",
      "Delta Lake",
      "Apache Hudi",
      "Apache Parquet",
      ["Iceberg table spec versions", "Iceberg spec versions"],
      "Iceberg format version 3",
      "Iceberg manifest file",
      "Iceberg snapshot",
      "Iceberg branching and tagging",
      "Iceberg schema evolution",
      "Iceberg metadata tables",
      "Iceberg maintenance procedures",
    ],
  },
  {
    group: "Catalogs",
    links: ["Unity Catalog", "Apache Polaris", "Iceberg REST catalog", "Hive Metastore", "Project Nessie"],
  },
  { group: "Engines", links: ["Apache Spark", "Spark Connect", "DuckDB", "Trino", "Apache Hive"] },
  {
    group: "Pipelines and orchestration",
    links: ["Spark Declarative Pipelines", "Structured Streaming", "Apache Airflow"],
  },
  { group: "Agents", links: ["Agentic lakehouse", "Model Context Protocol"] },
  { group: "How engines work", links: ["Executor", "Shuffle", "Partition", "Predicate pushdown"] },
  {
    group: "Data layout",
    links: [
      "Logical type",
      "Variant type",
      "Deletion vector",
      "Copy-on-write and merge-on-read",
      "Iceberg position delete",
      "Iceberg equality delete",
      "Iceberg hidden partitioning",
      "Iceberg partition evolution",
      "Iceberg sort order",
      "Iceberg row lineage",
      "Field ID",
      "Small files problem",
      "Iceberg File Format API",
      "INT96 timestamp",
    ],
  },
  {
    group: "Streaming",
    links: [
      "Stream processing",
      "Streaming lakehouse",
      "Watermark",
      "Exactly-once semantics",
      ["Trigger (Structured Streaming)", "Trigger"],
      ["TransformWithState", "transformWithState"],
      ["MapGroupsWithState and flatMapGroupsWithState", "mapGroupsWithState"],
    ],
  },
  {
    group: "Spark APIs and legacy",
    links: [
      "RDD",
      "MLlib",
      ["Spark.mllib (RDD-based API)", "spark.mllib"],
      "SparkR",
      "Project Tungsten",
      "GraphFrames",
      "GraphX",
      "Spark Streaming (DStreams)",
      "Hive on Spark",
      ["Apache Mesos support in Spark", "Mesos support"],
      "Spark 3 to Spark 4 migration",
      "Scala 2.12 and 2.13 in Spark",
      ["Category:Deprecated", "All deprecated"],
    ],
  },
  { group: "Storage and licensing", links: ["MinIO", "Business Source License"] },
  { group: "People", links: [["Category:People", "People"]] },
  {
    group: "Reference",
    links: [
      ["Open Lakehouse Wiki:Glossary", "Glossary"],
      ["Category:Glossary terms", "All concept pages"],
    ],
  },
];
