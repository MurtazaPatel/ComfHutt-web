import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

/** The local tool, which no visitor can open. */
const LOCAL = [join("src", "preview"), join("src", "app", "preview-map")];
/** The word itself, in English, Gujarati and Hindi. Part of an address or a code name ("/preview-paused", "?preview=") does not count. */
const WORD = /(?<![\w/?&-])previews?(?![\w=/-])|પ્રિવ્ય|પ્રીવ્ય|પૂર્વાવલોકન|प्रिव्य|प्रीव्य|पूर्वावलोकन/i;

const files = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  const path = join(folder, entry.name);
  if (entry.isDirectory()) return LOCAL.includes(path) ? [] : files(path);
  return /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path) ? [path] : [];
});

/** What the code can put in front of someone: its strings and the text between tags, not its names or comments. */
function shown(path: string, source: string): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if ((ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) && WORD.test(node.text)) found.push(`${relative("src", path)}: ${node.text.trim()}`);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(path, source, ts.ScriptTarget.Latest, false, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  return found;
}

it("finds the word in text, and not in names, addresses or comments", () => {
  expect(shown("a.tsx", 'const a = <p title="CRUX PREVIEW">Free Preview</p>; const b = `${a} — CRUX Preview`; const c = "આ પ્રિવ્યૂ";')).toHaveLength(4);
  expect(shown("a.tsx", 'import { preview } from "@/preview/x"; /* Preview */ const a = { preview: "/preview-paused" }; const b = `?preview=${a}`;')).toEqual([]);
});

it("no words, legal page, metadata or link picture call CRUX a Preview", () => {
  const all = files("src");
  for (const part of ["lib/ask/words/gu.ts", "content/legal/privacy.ts", "app/layout.tsx", "app/p/[id]/opengraph-image.tsx"]) expect(all).toContain(join("src", part));
  expect(all.flatMap((path) => shown(path, readFileSync(path, "utf8")))).toEqual([]);
});
