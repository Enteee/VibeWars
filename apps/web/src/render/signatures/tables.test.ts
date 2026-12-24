import { describe, expect, it } from "vitest";

import { SKILL_SIGNATURES, type SignatureTable } from "../skill-signatures.js";

/** Every `<MODULE>_SIGNATURES` table an art module exports, by the table's name. */
async function moduleTables(): Promise<ReadonlyMap<string, SignatureTable>> {
  const sources = import.meta.glob<string>(
    ["../*.ts", "!../*.test.ts", "!../skill-signatures.ts"],
    {
      query: "?raw",
      import: "default",
      eager: true,
    },
  );
  const modules = import.meta.glob<Record<string, SignatureTable>>([
    "../*.ts",
    "!../*.test.ts",
    "!../skill-signatures.ts",
  ]);
  const tables = new Map<string, SignatureTable>();
  for (const [path, source] of Object.entries(sources)) {
    const name = /^export const ([A-Z0-9_]+_SIGNATURES)\b/m.exec(source)?.[1];
    if (name === undefined) continue;
    const table = (await modules[path]?.())?.[name];
    if (table === undefined) throw new Error(`${path} exports no ${name}`);
    tables.set(name, table);
  }
  return tables;
}

describe("the module tables (#5775)", () => {
  // A profession file spreads its tables, so a key in two of them would drop one without a word.
  it("give each skill its look in one table only", async () => {
    const owners = new Map<string, string[]>();
    for (const [name, table] of await moduleTables()) {
      for (const id of Object.keys(table)) owners.set(id, [...(owners.get(id) ?? []), name]);
    }
    expect(owners.size).toBeGreaterThan(0);
    expect([...owners].filter(([, names]) => names.length > 1)).toEqual([]);
  });

  it("all reach the registry", async () => {
    for (const [name, table] of await moduleTables()) {
      for (const [id, signature] of Object.entries(table)) {
        expect(SKILL_SIGNATURES[id], `${name}: ${id}`).toBe(signature);
      }
    }
  });
});
