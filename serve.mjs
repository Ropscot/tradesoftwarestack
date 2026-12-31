import { createServer } from "http";
import { readFileSync, existsSync, statSync } from "fs";
import { join } from "path";
const ROOT = "C:\\Users\\rhamm\\Documents\\Strata\\Workspace\\tradesoftwarestack\\docs";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".xml": "application/xml", ".txt": "text/plain", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  let f = join(ROOT, p);
  if (!existsSync(f) && existsSync(f + ".html")) f += ".html";
  if (existsSync(f) && statSync(f).isFile()) {
    res.writeHead(200, { "content-type": types[Object.keys(types).find(k => f.endsWith(k))] || "application/octet-stream" });
    res.end(readFileSync(f));
  } else { res.writeHead(404); res.end("404"); }
}).listen(8791, () => console.log("up"));
