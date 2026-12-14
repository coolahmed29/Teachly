/** Fail on raw colors, stray font families, and clickable divs outside the design file. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const roots = ["src", "tests"];
const allowedFamilies = new Set([
  "var(--app-font-sans)",
  "var(--app-font-serif)",
  "var(--app-font-mono)",
  "Bricolage Grotesque Variable",
  "Fraunces Variable",
  "JetBrains Mono Variable",
  "ui-sans-serif",
  "Georgia",
  "monospace",
  "sans-serif",
  "serif",
]);

function filesIn(dir: string, out: string[]) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return;
  for (const name of readdirSync(dir)) {
    if (name === "generated" || name === "node_modules") continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) filesIn(full, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(full);
  }
}

function lineOf(text: string, index: number) {
  return text.slice(0, index).split(/\r?\n/).length;
}

const problems: string[] = [];
const files: string[] = [];
for (const root of roots) filesIn(root, files);

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const rel = file.split(path.sep).join("/");
  const designFile = rel.endsWith("src/app/globals.css");
  if (!designFile) {
    for (const match of text.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g)) {
      problems.push(`${rel}:${lineOf(text, match.index ?? 0)} raw hex ${match[0]}`);
    }
    for (const match of text.matchAll(/\brgba?\(/g)) {
      problems.push(`${rel}:${lineOf(text, match.index ?? 0)} raw rgb()`);
    }
  }
  for (const match of text.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    const families = match[1]!.split(",").map((part) => part.trim().replace(/^['"]|['"]$/g, ""));
    for (const family of families) {
      if (!allowedFamilies.has(family)) problems.push(`${rel}:${lineOf(text, match.index ?? 0)} font-family ${family}`);
    }
  }
  for (const match of text.matchAll(/fontFamily\s*:\s*["'`]([^"'`]+)["'`]/g)) {
    const families = match[1]!.split(",").map((part) => part.trim().replace(/^['"]|['"]$/g, ""));
    for (const family of families) {
      if (!allowedFamilies.has(family)) problems.push(`${rel}:${lineOf(text, match.index ?? 0)} fontFamily ${family}`);
    }
  }
  for (const match of text.matchAll(/<div\b[^>]*\bonClick\b/g)) {
    problems.push(`${rel}:${lineOf(text, match.index ?? 0)} div onClick`);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`lint-design ok (${files.length} files)`);
