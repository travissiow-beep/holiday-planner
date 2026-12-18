// Fails if anything that looks like an API key or the Anthropic SDK ends up in the browser bundle.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = ".next/static";
const bad = [/sk-ant-[A-Za-z0-9_-]{10,}/, /ANTHROPIC_API_KEY/, /api\.anthropic\.com/];
let hits = 0;
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith(".js")) {
      const s = readFileSync(p, "utf8");
      for (const re of bad) if (re.test(s)) { console.error(`Found ${re} in ${p}`); hits++; }
    }
  }
};
walk(root);
if (hits) process.exit(1);
console.log("OK: no API key or Anthropic SDK in the browser bundle.");
