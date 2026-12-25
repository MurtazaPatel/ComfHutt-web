// Draws the pictures: node docs/next/share-picture/render.mjs <folder with Inter-500.ttf and Inter-800.ttf>
import { createRequire } from "node:module"; import { readFileSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), app = createRequire(join(here, "../../../apps/crux/package.json"));
const ts = app("typescript"), { ImageResponse } = app("next/og"), React = app("react");
const js = ts.transpileModule(readFileSync(join(here, "versions.tsx"), "utf8"), { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const made = {}; new Function("exports", "require", js)(made, app);
const fonts = [500, 800].map((weight) => ({ name: "Inter", weight, style: "normal", data: readFileSync(join(process.argv[2], `Inter-${weight}.ttf`)) }));
for (const [file, Picture] of [["1-night", made.Night], ["2-day", made.Day], ["3-emerald", made.Emerald]]) {
  const png = Buffer.from(await new ImageResponse(React.createElement(Picture), { width: 1200, height: 630, fonts }).arrayBuffer());
  writeFileSync(join(here, `${file}.png`), png); console.log(file, Math.round(png.length / 1024), "KB");
}
