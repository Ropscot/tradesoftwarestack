import { readFileSync } from "fs";
for (const f of ["build.mjs", "data/vendors.json", "data/guides.json"]) {
  const t = readFileSync(f, "utf8");
  const counts = new Map();
  for (const m of t.matchAll(/[^\x00-\x7F]+/g)) {
    const s = m[0];
    const cps = [...s].map(c => "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")).join(" ");
    counts.set(cps, (counts.get(cps) || 0) + 1);
  }
  console.log("== " + f);
  for (const [k, v] of [...counts].sort((a, b) => b[1] - a[1])) console.log("  " + v + "x  " + k);
}
