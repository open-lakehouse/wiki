// bun test: the JSON-LD an article's <head> carries (json-ld.ts).
import { describe, expect, test } from "bun:test";

import { articleJsonLd, jsonLdScript, serializeJsonLd } from "./json-ld.ts";

const page = {
  ns: "main",
  title: "Spark Declarative Pipelines with Apache Iceberg",
  description: "Apache Spark Declarative Pipelines (SDP) can write Iceberg tables.",
  url: "https://wiki.openlakehouse.io/wiki/Spark_Declarative_Pipelines_with_Apache_Iceberg",
  updated: "2026-12-18",
  faq: [],
};

type Graph = { "@context": string; "@graph": Array<Record<string, unknown>> };

describe("articleJsonLd", () => {
  test("a page with an FAQ gets a TechArticle and a valid FAQPage", () => {
    const doc = articleJsonLd({
      ...page,
      faq: [
        { question: "Does SDP work with Iceberg?", answer: "Yes. Use Spark 4.1." },
        { question: "Which catalogs work?", answer: "REST, Hive, Glue, JDBC and Nessie." },
      ],
    });
    // What a crawler reads: the serialized JSON, parsed back.
    const parsed = JSON.parse(serializeJsonLd(doc)) as Graph;
    expect(parsed["@context"]).toBe("https://schema.org");
    const [article, faq] = parsed["@graph"];
    expect(parsed["@graph"]).toHaveLength(2);
    expect(article).toMatchObject({
      "@type": "TechArticle",
      headline: page.title,
      description: page.description,
      url: page.url,
      mainEntityOfPage: page.url,
      dateModified: "2026-12-18",
    });
    expect(faq).toEqual({
      "@type": "FAQPage",
      "@id": `${page.url}#faq`,
      url: page.url,
      mainEntity: [
        {
          "@type": "Question",
          name: "Does SDP work with Iceberg?",
          acceptedAnswer: { "@type": "Answer", text: "Yes. Use Spark 4.1." },
        },
        {
          "@type": "Question",
          name: "Which catalogs work?",
          acceptedAnswer: { "@type": "Answer", text: "REST, Hive, Glue, JDBC and Nessie." },
        },
      ],
    });
  });

  test("a page without an FAQ gets no FAQPage", () => {
    const parsed = JSON.parse(serializeJsonLd(articleJsonLd(page))) as Graph;
    expect(parsed["@graph"].map((node) => node["@type"])).toEqual(["TechArticle"]);
    expect(serializeJsonLd(articleJsonLd(page))).not.toContain("FAQPage");
  });

  test("project pages are Articles, and verified.date stands in for a missing change date", () => {
    const doc = articleJsonLd({ ...page, ns: "project", updated: undefined, verifiedDate: "2026-11-01" }) as Graph;
    expect(doc["@graph"][0]).toMatchObject({ "@type": "Article", dateModified: "2026-11-01" });
  });
});

describe("serializeJsonLd", () => {
  const hostile = 'Why does </script><script>alert(1)</script> stop the page? <!-- & "quotes"';

  test("a question containing </script> stays escaped and round-trips", () => {
    const json = serializeJsonLd(articleJsonLd({ ...page, faq: [{ question: hostile, answer: "a < b && c > d" }] }));
    // Nothing the HTML parser reads as markup: no "<" at all, so no "</script" or "<!--".
    expect(json).not.toContain("<");
    expect(json).not.toContain(">");
    expect(json).not.toContain("&");
    expect(json).toContain("\\u003c/script\\u003e");
    const parsed = JSON.parse(json) as Graph;
    const question = (parsed["@graph"][1]!.mainEntity as Array<{ name: string; acceptedAnswer: { text: string } }>)[0]!;
    expect(question.name).toBe(hostile);
    expect(question.acceptedAnswer.text).toBe("a < b && c > d");
  });

  test("line and paragraph separators are escaped", () => {
    const text = `a${String.fromCharCode(0x2028)}b${String.fromCharCode(0x2029)}c`;
    const json = serializeJsonLd({ text });
    expect(json).toBe('{"text":"a\\u2028b\\u2029c"}');
    expect((JSON.parse(json) as { text: string }).text).toBe(text);
  });

  test("a value with no JSON form is an error, not an empty script", () => {
    expect(() => serializeJsonLd(undefined)).toThrow("no JSON form");
  });

  test("jsonLdScript is a data script for the head", () => {
    expect(jsonLdScript({ a: "<" })).toEqual({ type: "application/ld+json", children: '{"a":"\\u003c"}' });
  });
});
