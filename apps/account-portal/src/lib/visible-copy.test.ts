import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Generated code and API names keep the spelling their schemas use.
const notCopy = /^(abi|gql)\/|\.gen\.ts$|\.test\.tsx?$|^types\/ark\.ts$|^lib\/snapshot\/getProposals\.ts$/;

const british =
  /\b(?:colour|favour|behaviour|honour|neighbour|flavour|centre|licence|defence|grey|whilst|cancelled|cancelling|labelled|travelling|modelling|organis|recognis|authoris|customis|summaris|initialis|normalis|analyse|spelt|learnt|judgement)/gi;
const lowercaseRealm = /\b(?:the|your|a|an|this|that|each|every|one|no|all|top|\d+) realms?\b/g;

function listCopySources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listCopySources(path);
    return /\.(?:ts|tsx|mdx)$/.test(path) && !notCopy.test(relative(srcDir, path)) ? [path] : [];
  });
}

function findInCopy(pattern: RegExp): string[] {
  return listCopySources(srcDir).flatMap((file) => {
    const copy = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|(?<![:"'`])\/\/.*$/gm, "");
    return (copy.match(pattern) ?? []).map((hit) => `${relative(srcDir, file)}: ${hit}`);
  });
}

/**
 * A string that is a slug, a key or a path rather than a label: all lowercase, so a label that
 * only starts lowercase ("veLords") is still copy.
 */
export const isIdentifierLike = (literal: string) =>
  /^["'`]@?[a-z][a-z0-9_./-]*["'`]$|^["'`][^\s"'`]*\/[^\s"'`]*["'`]$/.test(literal);

/** Only what a person can read: quoted strings and JSX text, wrapped lines included, so identifiers keep their names. */
function findInStrings(pattern: RegExp): string[] {
  const text = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|>[^<>{}]+</g;
  return listCopySources(srcDir).flatMap((file) => {
    const copy = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|(?<![:"'`])\/\/.*$/gm, "");
    return (copy.match(text) ?? [])
      .filter((literal) => !isIdentifierLike(literal) && pattern.test(literal))
      .map((literal) => `${relative(srcDir, file)}: ${literal}`);
  });
}

/** Every wrong way to write veLORDS. `_` counts as a letter here, so constants such as VELORDS_BURNER pass. */
const misspelledVeLords = /\b(?:veLords|VeLords|Velords|VeLORDS|VELORDS)\b/;

describe("visible copy", () => {
  it("uses American spelling", () => {
    expect(findInCopy(british)).toEqual([]);
  });

  it("capitalizes Realm", () => {
    expect(findInCopy(lowercaseRealm)).toEqual([]);
  });

  it("writes veLORDS, not veLords, VeLords or VELORDS", () => {
    expect(findInStrings(misspelledVeLords)).toEqual([]);
  });

  it("calls X by its name", () => {
    expect(findInStrings(/\bTwitter\b/)).toEqual([]);
  });

  it("spells GitHub with a capital H", () => {
    expect(findInStrings(/\bGithub\b/)).toEqual([]);
  });

  it("names the site Realms.World", () => {
    expect(findInStrings(/\bRealms World\b|\bRW \|/)).toEqual([]);
  });
});

describe("the copy guard's exclusions", () => {
  it("skip slugs, keys and paths", () => {
    for (const literal of ['"velords"', '"@/lib/velords-pool"', "'velords-pool'", '"/velords"', '"./velords-pool.server"']) {
      expect(isIdentifierLike(literal), literal).toBe(true);
    }
  });

  it("do not skip a standalone label that only starts lowercase, so veLords and Github fail the guard", () => {
    for (const literal of ['"veLORDS"', '"veLords"', '"Github"', '"VeLords"']) {
      expect(isIdentifierLike(literal), literal).toBe(false);
    }
  });

  it("tell a misspelled veLORDS from the right name and from constant names", () => {
    for (const literal of ['"veLords"', '"VeLords"', '"Velords"', '"VeLORDS"', '"VELORDS"', ">Stake VELORDS<"]) {
      expect(misspelledVeLords.test(literal), literal).toBe(true);
    }
    for (const literal of ['"veLORDS"', '"VELORDS_BURNER"']) {
      expect(misspelledVeLords.test(literal), literal).toBe(false);
    }
  });
});
