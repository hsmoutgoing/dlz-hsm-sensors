// Generates src/redirects.data.json from the product content modules.
//
// next.config.ts cannot import the product modules directly: they use the
// `@/` path alias, which exists in the TypeScript/bundler resolver but not
// in the Node loader that reads the config. So the mapping is materialised
// as plain JSON once, and regenerated whenever the catalogue changes.
//
// Run: node scripts/build-redirects.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { productRedirects } from "./product-redirects.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const MODULES = [
  "flow",
  "level",
  "pressure",
  "temperature",
  "ultrasonic",
  "gas",
  "displacement",
  "analytical",
  "iot",
  "motion",
];

const legacy = MODULES.flatMap(name => productRedirects(name,
  readFileSync(join(root, "src/lib/products", `${name}.ts`), "utf8"),
));

const out = join(root, "src/redirects.data.json");
writeFileSync(out, JSON.stringify(legacy, null, 2) + "\n", "utf8");

console.log(`Wrote ${legacy.length} legacy redirects to src/redirects.data.json`);
