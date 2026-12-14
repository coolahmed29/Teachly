/** Every API route must call withAuth or declare public: true. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

function routes(dir: string, out: string[]) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return;
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) routes(full, out);
    else if (name === "route.ts") out.push(full);
  }
}

const files: string[] = [];
routes("src/app/api", files);
const missing = files.filter((file) => {
  const text = readFileSync(file, "utf8");
  return !text.includes("withAuth") && !text.includes("public: true");
});

if (missing.length) {
  console.error(missing.map((file) => `${file} missing withAuth or public: true`).join("\n"));
  process.exit(1);
}
console.log(`guard-coverage ok (${files.length} routes)`);
