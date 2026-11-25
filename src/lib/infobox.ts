// Infobox fields per type, in display order, with their labels: the rows the
// MediaWiki templates (Template:Infobox software, concept, person) printed.
// docs/mdx-content.md documents the keys for authors.

export type InfoboxType = "software" | "concept" | "person";

export const INFOBOX_FIELDS: Record<InfoboxType, ReadonlyArray<readonly [key: string, label: string]>> = {
  software: [
    ["logo", "Logo"],
    ["developer", "Developer"],
    ["initial_release", "Initial release"],
    ["latest_release", "Latest release"],
    ["latest_release_date", "Release date"],
    ["written_in", "Written in"],
    ["type_of", "Type"],
    ["license", "License"],
    ["website", "Website"],
    ["repo", "Repository"],
    ["related", "Related"],
  ],
  concept: [
    ["also_known_as", "Also known as"],
    ["field", "Field"],
    ["introduced", "Introduced"],
    ["key_parts", "Key parts"],
    ["implementations", "Open source implementations"],
    ["related", "Related"],
  ],
  person: [
    ["image", "Image"],
    ["caption", "Caption"],
    ["known_for", "Known for"],
    ["role", "Role"],
    ["affiliations", "Affiliations"],
    ["projects", "Projects"],
    ["nationality", "Nationality"],
    ["website", "Website"],
  ],
};

// Type aliases, not interfaces: Content Collections only accepts transform
// results it can see are serializable, and interfaces hide that.
export type InfoboxRow = {
  key: string;
  label: string;
  /** The value, rendered from inline Markdown. */
  html: string;
};

export type Infobox = {
  type: InfoboxType;
  name: string;
  rows: InfoboxRow[];
};
