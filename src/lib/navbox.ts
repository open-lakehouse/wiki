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
      "Apache Paimon",
      "Apache Parquet",
      "Apache XTable",
      "Delta UniForm",
      "Table format interoperability",
    ],
  },
  {
    group: "Apache Iceberg in depth",
    links: [
      ["Iceberg table spec versions", "Iceberg spec versions"],
      "Iceberg format version 3",
      "Iceberg manifest file",
      "Iceberg snapshot",
      "Iceberg branching and tagging",
      "Iceberg schema evolution",
      "Iceberg metadata tables",
      "Iceberg maintenance procedures",
      "Iceberg view spec",
      "Puffin file format",
      "Iceberg statistics files (Puffin)",
      "PyIceberg",
      ["Iceberg-rust", "iceberg-rust"],
      "Iceberg Go",
    ],
  },
  {
    group: "Delta Lake in depth",
    links: [
      ["Delta Lake transaction log", "Transaction log"],
      ["Delta Lake checkpoint", "Checkpoint"],
      ["Delta table features", "Table features"],
      ["Delta column mapping", "Column mapping"],
      "Delta Kernel",
      ["Delta-rs", "delta-rs"],
      "Delta Sharing",
      ["Delta Lake vacuum", "Vacuum"],
      ["Delta Lake MERGE", "MERGE"],
      ["Delta generated columns", "Generated columns"],
      ["Delta constraints", "Constraints"],
    ],
  },
  {
    group: "Apache Hudi in depth",
    links: [
      ["Hudi timeline", "Timeline"],
      ["Hudi table types", "Table types"],
      ["Hudi record key and precombine field", "Record key and precombine field"],
      ["Hudi indexing", "Indexing"],
      ["Hudi clustering and compaction", "Clustering and compaction"],
      ["Hudi metadata table", "Metadata table"],
    ],
  },
  {
    group: "Catalogs",
    links: [
      "Unity Catalog",
      "Apache Polaris",
      "Iceberg REST catalog",
      "Hive Metastore",
      "Project Nessie",
      "AWS Glue Data Catalog",
      "Lakekeeper",
      "Apache Gravitino",
      "Catalog federation",
      "Three-level namespace",
      "Multi-engine access",
    ],
  },
  {
    group: "Governance and security",
    links: [
      "Credential vending",
      "Remote signing",
      "Fine-grained access control",
      "Row-level security",
    ],
  },
  {
    group: "Engines",
    links: [
      "Apache Spark",
      "Spark Connect",
      "Apache Flink",
      "DuckDB",
      "Trino",
      "Apache Hive",
    ],
  },
  {
    group: "How engines work",
    links: [
      "Executor",
      "Shuffle",
      "Partition",
      "Predicate pushdown",
    ],
  },
  {
    group: "Pipelines",
    links: [
      "Spark Declarative Pipelines",
      "Structured Streaming",
    ],
  },
  {
    group: "Orchestration",
    links: [
      "Apache Airflow",
    ],
  },
  {
    group: "Agents",
    links: [
      "Agentic lakehouse",
      "Model Context Protocol",
    ],
  },
  {
    group: "Schemas and types",
    links: [
      "Schema evolution",
      "Schema enforcement",
      "Type promotion",
      "Default column values",
      "Decimal type",
      "Nanosecond timestamps",
      "Geospatial types",
    ],
  },
  {
    group: "Transactions and commits",
    links: [
      "Optimistic concurrency control",
      "Commit conflict",
      "Atomic rename and object storage",
      "S3 conditional writes",
    ],
  },
  {
    group: "Table maintenance",
    links: [
      "Table maintenance",
      "Compaction",
      "Snapshot expiration",
      "Orphan files",
      "Data skipping",
      "Zone map",
    ],
  },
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
      "Hive-style partitioning",
      "Liquid clustering",
      "Z-ordering",
      "Iceberg File Format API",
      "INT96 timestamp",
    ],
  },
  {
    group: "Data modeling",
    links: [
      "Slowly changing dimension",
    ],
  },
  {
    group: "Streaming",
    links: [
      "Stream processing",
      "Streaming lakehouse",
      "Stream table duality",
      "Message queue vs event log",
      "Watermark",
      "Late data",
      "Backpressure",
      "Exactly-once semantics",
      ["Trigger (Structured Streaming)", "Trigger"],
      ["TransformWithState", "transformWithState"],
      ["MapGroupsWithState and flatMapGroupsWithState", "mapGroupsWithState"],
      ["Flink checkpoint and savepoint", "Flink checkpoints and savepoints"],
      "Incremental processing",
      "Change data capture",
      "Debezium",
      "Change data feed",
      "Materialized view",
      "Streaming table",
      ["AUTO CDC (Spark Declarative Pipelines)", "AUTO CDC"],
      "Lambda architecture",
      "Kappa architecture",
    ],
  },
  {
    group: "Streaming platforms",
    links: [
      "Apache Kafka",
      "Kafka Connect",
      "Kafka consumer group",
      "Schema registry",
      "Apache Pulsar",
      "Redpanda",
      "Apache Fluss",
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
  {
    group: "Storage",
    links: [
      "MinIO",
    ],
  },
  {
    group: "Open source and licensing",
    links: [
      "Business Source License",
    ],
  },
  { group: "People", links: [["Category:People", "People"]] },
  {
    group: "Reference",
    links: [
      ["Open Lakehouse Wiki:Glossary", "Glossary"],
      ["Category:Glossary terms", "All concept pages"],
    ],
  },
];
