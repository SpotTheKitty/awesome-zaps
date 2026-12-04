import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ZAPS_DIR = new URL("../zaps/", import.meta.url).pathname;

// zapier.sh and `npx skills add` read each zap folder as is, and types, lint and fallow skip zap folders, so these
// checks stand in for them.
const zaps = readdirSync(ZAPS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== "node_modules")
  .map((entry) => entry.name);

const read = (zap: string, file: string) =>
  readFileSync(`${ZAPS_DIR}${zap}/${file}`, "utf8");

// SKILL.md frontmatter is flat `key: value` lines plus one level under `metadata:`.
const frontmatter = (skill: string): Record<string, string> => {
  const block = /^---\n([\s\S]*?)\n---\n/.exec(skill)?.[1] ?? "";
  const fields: Record<string, string> = {};
  let parent = "";
  for (const line of block.split("\n")) {
    const match = /^(\s*)([\w-]+):\s*(.*)$/.exec(line);
    if (!match) continue;
    const [, indent = "", key = "", value = ""] = match;
    if (!indent) parent = value ? "" : `${key}.`;
    if (value)
      fields[(indent ? parent : "") + key] = value.replace(/^"(.*)"$/, "$1");
  }
  return fields;
};

// Sample data uses the reserved example domains (example.com, example.org, example.net, .example).
const LEAKS = [
  /[\w.+-]+@(?![\w.-]*\bexample(?:\.(?:com|org|net))?\b)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/i,
  /hooks\.zapier\.com\/hooks\/catch\/\d/,
  /\b1[A-Za-z0-9_-]{40,}\b/,
  /\bC0(?!123456789\b)[A-Z0-9]{8,}\b/,
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/,
];

describe.each(zaps)("zap %s", (zap) => {
  const files = ["workflow.ts", "SKILL.md", "README.md"].filter((file) =>
    existsSync(`${ZAPS_DIR}${zap}/${file}`),
  );

  it("has a SKILL.md and a README.md next to workflow.ts", () => {
    expect(files).toEqual(["workflow.ts", "SKILL.md", "README.md"]);
  });

  it("uses its folder name as the SKILL.md name and the defineDurable name", () => {
    expect(frontmatter(read(zap, "SKILL.md")).name).toBe(zap);
    expect(read(zap, "workflow.ts")).toMatch(
      new RegExp(`defineDurable(<[^>]*>)?\\(\\s*"${zap}"`),
    );
  });

  // npx skills add installs a SKILL.md on its own, away from the repo's LICENSE.
  it("carries the repo's MIT license in its SKILL.md", () => {
    expect(frontmatter(read(zap, "SKILL.md")).license).toBe("MIT");
  });

  it("has the metadata.summary and metadata.apps that zapier.sh lists it by", () => {
    const fields = frontmatter(read(zap, "SKILL.md"));
    expect(fields["metadata.summary"]).toBeTruthy();
    expect(fields["metadata.apps"]).toBeTruthy();
  });

  // zapier.sh's search weighs metadata.keywords above the summary, so a keyword earns its place only by naming what
  // the zap is for in words its listing doesn't already use.
  it("has at most 5 metadata.keywords, none repeating a word from its title, summary, apps, category or job", () => {
    const skill = read(zap, "SKILL.md");
    const fields = frontmatter(skill);
    const words = (text: string) =>
      text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
    const listed = new Set(
      words(
        [
          /^# (.+)$/m.exec(skill)?.[1] ?? "",
          fields["metadata.summary"],
          fields["metadata.apps"],
          fields["metadata.category"],
          fields["metadata.job"],
        ].join(" "),
      ),
    );
    const keywords = (fields["metadata.keywords"] ?? "")
      .split(",")
      .map((keyword) => keyword.trim())
      .filter(Boolean);
    expect(keywords.length).toBeLessThanOrEqual(5);
    expect(
      keywords.filter((keyword) =>
        words(keyword).some((word) => listed.has(word)),
      ),
    ).toEqual([]);
  });

  it("names every connection alias in workflow.ts in SKILL.md", () => {
    const skill = read(zap, "SKILL.md");
    const aliases = [
      ...read(zap, "workflow.ts").matchAll(/connection: "([^"]+)"/g),
    ].map(([, alias]) => alias);
    expect(aliases.filter((alias) => !skill.includes(`\`${alias}\``))).toEqual(
      [],
    );
  });

  it("names apps by slug, never by a CLIAPI implementation key", () => {
    expect(files.filter((file) => read(zap, file).includes("CLIAPI"))).toEqual(
      [],
    );
  });

  it("holds no email address, webhook URL, Google file ID, Slack channel ID or UUID", () => {
    expect(
      files.flatMap((file) =>
        LEAKS.filter((leak) => leak.test(read(zap, file))).map(
          (leak) => `${file}: ${leak.source}`,
        ),
      ),
    ).toEqual([]);
  });
});
