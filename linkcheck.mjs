import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import { join } from "path";

const ROOT = "docs";
const files = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith(".html")) files.push(p);
  }
})(ROOT);

let broken = 0;
for (const f of files) {
  const t = readFileSync(f, "utf8");
  for (const m of t.matchAll(/href="https:\/\/tradesoftwarestack\.com(\/[^"#?]*)/g)) {
    let target = m[1];
    let p = join(ROOT, target);
    if (target.endsWith("/")) p = join(p, "index.html");
    else if (!existsSync(p) && existsSync(p + ".html")) p += ".html";
    else if (!existsSync(p) && existsSync(join(p, "index.html"))) p = join(p, "index.html");
    if (!existsSync(p)) { broken++; console.log(f, "->", target); }
  }
}
console.log("pages:", files.length, "| broken internal links:", broken);
