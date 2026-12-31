// TradeSoftwareStack static site generator
// Usage: node build.mjs  → writes dist/
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL(".", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const DATA = JSON.parse(readFileSync(join(ROOT, "data", "vendors.json"), "utf8"));
const vendors = DATA.vendors.filter(v => !v.skip);
const trades = DATA.trades;
const GUIDES = existsSync(join(ROOT, "data", "guides.json"))
  ? JSON.parse(readFileSync(join(ROOT, "data", "guides.json"), "utf8")).guides
  : [];
const bySlug = Object.fromEntries(vendors.map(v => [v.slug, v]));
const tradeName = Object.fromEntries(trades.map(t => [t.slug, t.name]));
const SITE_CFG = existsSync(join(ROOT, "data", "site.json"))
  ? JSON.parse(readFileSync(join(ROOT, "data", "site.json"), "utf8")) : {};

const CUSTOM_DOMAIN = "tradesoftwarestack.com";
const SITE = "https://" + CUSTOM_DOMAIN;
const OUT = join(ROOT, "docs");

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
// static assets that must survive the docs/ wipe
for (const asset of ["og-image.png", "google983acc9b39358e4f.html", "favicon.svg", "favicon-32.png", "favicon-180.png"]) {
  if (existsSync(join(ROOT, asset))) copyFileSync(join(ROOT, asset), join(OUT, asset));
}
// IndexNow key file: root indexnow-key.txt holds the key; publish as docs/<key>.txt
if (existsSync(join(ROOT, "indexnow-key.txt"))) {
  const key = readFileSync(join(ROOT, "indexnow-key.txt"), "utf8").trim();
  writeFileSync(join(OUT, key + ".txt"), key);
}

// ---------- helpers ----------
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = n => n == null ? "Quote" : "$" + n;
const stars = r => "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r));

// Email capture box — renders nothing until data/site.json has an email.formId
function emailBox() {
  const c = SITE_CFG.email;
  if (!c || !c.formId) return "";
  const bd = c.provider === "buttondown";
  const action = bd
    ? `https://buttondown.com/api/emails/embed-subscribe/${esc(c.formId)}`
    : `https://app.kit.com/forms/${esc(c.formId)}/subscriptions`;
  const name = bd ? "email" : "email_address";
  return `<div style="margin:44px 0 0;padding:26px;border:1px solid var(--line);border-radius:14px;background:var(--soft)">
<h3 style="margin:0 0 6px">Field Service Software Price Watch</h3>
<p style="margin:0 0 14px">One email a month: price changes, new plans, and the deals trades owners actually use. No spam, unsubscribe anytime.</p>
<form action="${action}" method="post" style="display:flex;gap:10px;flex-wrap:wrap">
<input type="email" name="${name}" placeholder="you@yourbusiness.com" required style="flex:1;min-width:220px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;font-size:1rem">
<button type="submit" class="btn" style="border:0;cursor:pointer">Get Price Alerts</button>
</form></div>`;
}

function vendorsForTrade(slug) {
  return vendors.filter(v => v.trades.includes(slug)).sort((a, b) => b.rating - a.rating);
}

// ---------- shared chrome ----------
const CSS = `
:root{--ink:#16202e;--mut:#5b6b7f;--line:#e2e8f0;--bg:#fff;--soft:#f4f7fb;--acc:#0d5aa7;--acc2:#0a4577;--gold:#f0a32b;--ok:#178a4c;--navy:#0f1b2a;--navy2:#1c3550}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);background:var(--bg);line-height:1.65;-webkit-font-smoothing:antialiased}
a{color:var(--acc);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
header.site{border-bottom:1px solid var(--line);background:rgba(255,255,255,.94);backdrop-filter:blur(8px);position:sticky;top:0;z-index:10}
header.site .wrap{display:flex;align-items:center;justify-content:space-between;height:62px}
.logo{font-weight:800;font-size:1.15rem;color:var(--ink);letter-spacing:-.02em}.logo span{color:var(--acc)}
nav.main a{margin-left:18px;color:var(--mut);font-size:.92rem;font-weight:500}
nav.main a:hover{color:var(--acc);text-decoration:none}
.hero{background:linear-gradient(135deg,var(--navy) 0%,var(--navy2) 100%);color:#fff;padding:60px 0 46px}
.hero h1{font-size:2.35rem;line-height:1.15;letter-spacing:-.02em;color:#fff}
.hero p.sub{margin-top:14px;font-size:1.1rem;color:#c3d2e2;max-width:720px}
.hero .note{color:#8fa3b8}
.badge{display:inline-block;background:rgba(255,255,255,.1);color:#dce8f5;border:1px solid rgba(255,255,255,.22);border-radius:20px;padding:2px 12px;font-size:.8rem;font-weight:600;margin-bottom:14px}
section{padding:44px 0}
section h2{font-size:1.5rem;margin-bottom:6px;letter-spacing:-.01em}
section p.lede{color:var(--mut);margin-bottom:22px;max-width:760px}
.grid{display:grid;gap:16px}
.grid.c2{grid-template-columns:repeat(auto-fill,minmax(320px,1fr))}
.grid.c3{grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
.card{border:1px solid var(--line);border-radius:12px;padding:20px;background:#fff;transition:box-shadow .15s,transform .15s,border-color .15s}
.card:hover{box-shadow:0 8px 24px rgba(15,27,42,.1);transform:translateY(-2px);border-color:#c9d8e8}
.card h3{font-size:1.08rem;margin-bottom:4px}
.card .meta{font-size:.85rem;color:var(--mut);margin-bottom:10px}
.card p{font-size:.93rem}
.card .price{font-weight:700;color:var(--ok);font-size:.95rem}
.stars{color:var(--gold);letter-spacing:1px}
table.cmp{width:100%;border-collapse:collapse;font-size:.93rem;margin:18px 0;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(15,27,42,.06)}
table.cmp th,table.cmp td{border:1px solid var(--line);padding:11px 13px;text-align:left;vertical-align:top}
table.cmp th{background:var(--navy);color:#fff;font-weight:600;border-color:var(--navy)}
table.cmp tr:nth-child(even) td{background:#f8fafc}
.pill{display:inline-block;background:var(--soft);border:1px solid var(--line);border-radius:14px;padding:1px 10px;font-size:.78rem;margin:2px 3px 2px 0;color:var(--mut)}
.pill.on{background:#e8f1fa;color:var(--acc2);border-color:#c9dff2}
.btn{display:inline-block;background:var(--acc);color:#fff;border-radius:8px;padding:10px 20px;font-weight:600;font-size:.95rem;box-shadow:0 2px 6px rgba(13,90,167,.25)}
.btn:hover{background:var(--acc2);text-decoration:none}
.btn.ghost{background:#fff;color:var(--acc);border:1px solid var(--acc);box-shadow:none}
.verdict{background:#fdf8ee;border-left:4px solid var(--gold);border-radius:0 10px 10px 0;padding:16px 20px;margin:18px 0;font-size:.98rem}
.proscons{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:18px 0}
.proscons ul{list-style:none}
.proscons li{padding:5px 0 5px 24px;position:relative;font-size:.93rem}
.proscons .pros li:before{content:"✓";position:absolute;left:2px;color:var(--ok);font-weight:700}
.proscons .cons li:before{content:"✕";position:absolute;left:2px;color:#c0392b;font-weight:700}
.proscons h4{font-size:.9rem;text-transform:uppercase;letter-spacing:.05em;color:var(--mut);margin-bottom:6px}
.breadcrumb{font-size:.85rem;color:var(--mut);padding:14px 0 0}
.breadcrumb a{color:var(--mut)}
footer.site{background:var(--navy);color:#93a7bc;padding:40px 0;margin-top:40px;font-size:.9rem}
footer.site a{color:#c3d2e2}footer.site a:hover{color:#fff}
footer.site .cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:24px}
footer.site h4{color:#fff;margin-bottom:8px;font-size:.95rem}
footer.site li{list-style:none;padding:2px 0}
.calc{max-width:640px;margin:0 auto}
.calc .field{margin-bottom:18px}
.calc label{display:block;font-weight:600;margin-bottom:6px;font-size:.95rem}
.calc select,.calc input[type=number]{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:8px;font-size:1rem;background:#fff}
.calc .checks{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.calc .checks label{font-weight:400;display:flex;gap:8px;align-items:center;font-size:.93rem}
.calc .result{border:2px solid var(--acc);border-radius:12px;padding:22px;margin-top:24px;background:var(--soft);display:none}
.calc .result h3{margin-bottom:6px}
.calc .result .cost{font-size:1.6rem;font-weight:800;color:var(--ok)}
.note{font-size:.82rem;color:var(--mut);margin-top:10px}
@media(max-width:720px){.hero h1{font-size:1.7rem}.proscons{grid-template-columns:1fr}nav.main a{margin-left:12px;font-size:.85rem}}
`;

function page({ title, desc, crumbs, body, jsonld, path }) {
  const url = SITE + (path === "/index.html" ? "/" : path);
  const nav = [
    ["/", "Home"], ["/best/", "Best by Trade"], ["/guides/", "Guides"], ["/calculator.html", "Cost Calculator"], ["/vendors/", "All Software"]
  ].map(([h, t]) => `<a href="${SITE}${h}">${t}</a>`).join("");
  const bc = crumbs ? `<div class="wrap breadcrumb">${crumbs.map((c, i) => i === crumbs.length - 1 ? `<span>${esc(c.label)}</span>` : `<a href="${SITE}${c.href}">${esc(c.label)}</a>`).join(" › ")}</div>` : "";
  const ld = jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/favicon-180.png">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/og-image.png">
${ld}
<style>${CSS}</style>
</head>
<body>
<header class="site"><div class="wrap">
<a class="logo" href="${SITE}/">TradeSoftware<span>Stack</span></a>
<nav class="main">${nav}</nav>
</div></header>
${bc}
${body}
<div class="wrap">${emailBox()}</div>
<footer class="site"><div class="wrap">
<div class="cols">
<div><h4>TradeSoftwareStack</h4><p>Independent comparisons of field service software for trades. Pricing verified against vendor sites; some links are affiliate links (<a href="${SITE}/disclosure.html">disclosure</a>).</p></div>
<div><h4>Best by Trade</h4><ul>${trades.map(t => `<li><a href="${SITE}/best/${t.slug}.html">Best ${esc(t.name)} Software</a></li>`).join("")}</ul></div>
<div><h4>Guides</h4><ul>${GUIDES.slice(0, 5).map(g => `<li><a href="${SITE}/guides/${g.slug}.html">${esc(g.navTitle)}</a></li>`).join("")}${GUIDES.length ? `<li><a href="${SITE}/guides/">All guides →</a></li>` : ""}</ul></div>
<div><h4>Tools</h4><ul><li><a href="${SITE}/calculator.html">Cost Calculator</a></li><li><a href="${SITE}/vendors/">All Software</a></li><li><a href="${SITE}/about.html">About</a></li></ul></div>
</div>
<p style="margin-top:24px">© 2026 TradeSoftwareStack. Prices approximate — confirm on vendor sites.</p>
</div></footer>
</body>
</html>`;
}

function write(path, html) {
  const full = join(OUT, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, html);
  return path;
}

const sitemap = [];
function emit(path, html) {
  write(path, html);
  const p = path.startsWith("/") ? path : "/" + path;
  sitemap.push(SITE + (p === "/index.html" ? "/" : p));
}

// ---------- vendor card ----------
function vendorCard(v, { trade } = {}) {
  const note = trade && v.tradeNotes[trade] ? v.tradeNotes[trade] : v.tagline;
  return `<div class="card">
<h3><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)}</a></h3>
<div class="meta"><span class="stars">${stars(v.rating)}</span> ${v.rating} · ${esc(v.pricing.range)}</div>
<p>${esc(note)}</p>
<p style="margin-top:10px"><a class="btn" href="${SITE}/vendors/${v.slug}.html">Read Review</a></p>
</div>`;
}

// ---------- homepage ----------
{
  const top = [...vendors].sort((a, b) => b.rating - a.rating).slice(0, 6);
  const body = `
<div class="hero"><div class="wrap">
<span class="badge">${vendors.length} platforms compared · updated Dec 2026</span>
<h1>Field Service Software for Trades,<br>Compared Without the Sales Pitch</h1>
<p class="sub">Jobber vs Housecall Pro vs ServiceTitan vs everyone else. Real pricing, real trade-offs, and a cost calculator that tells you what you'll actually pay — for HVAC, plumbing, electrical, roofing, lawn care, cleaning, pest control, handyman, junk removal, pressure washing, restoration, and more.</p>
<p style="margin-top:22px"><a class="btn" href="${SITE}/calculator.html">Find Your Fit in 60 Seconds</a> &nbsp; <a class="btn ghost" href="${SITE}/best/">Browse by Trade</a></p>
</div></div>

<section><div class="wrap">
<h2>Top Picks by Trade</h2>
<p class="lede">Every trade buys different software. Here's where each category starts.</p>
<div class="grid c3">
${trades.map(t => {
    const best = vendorsForTrade(t.slug)[0];
    return `<div class="card"><h3><a href="${SITE}/best/${t.slug}.html">${esc(t.name)}</a></h3><p class="meta">Top pick: <strong>${esc(best.name)}</strong></p><p>${esc(t.blurb)}</p></div>`;
  }).join("")}
</div>
</div></section>

<section style="background:var(--soft)"><div class="wrap">
<h2>Most Compared Right Now</h2>
<p class="lede">Head-to-head breakdowns of the platforms trades owners ask about most.</p>
<div class="grid c2">
${top.slice(0, 4).map(v => `<div class="card"><h3><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)}</a></h3><div class="meta"><span class="stars">${stars(v.rating)}</span> ${v.rating} · ${esc(v.pricing.range)}</div><p>${esc(v.bestFor)}</p></div>`).join("")}
</div>
</div></section>

<section><div class="wrap">
<h2>How We Compare</h2>
<p class="lede">Four rules: pricing pulled from vendor sites (not sales calls), every platform tested against the workflow it claims to serve, trade-specific notes instead of generic feature lists, and affiliate disclosure on every page. <a href="${SITE}/about.html">More about the methodology →</a></p>
</div></section>`;
  emit("index.html", page({
    title: "TradeSoftwareStack — Field Service Software Compared for Trades",
    desc: `Independent comparisons of Jobber, Housecall Pro, ServiceTitan, Workiz and ${vendors.length - 4} more field service platforms. Real pricing, trade-by-trade picks, and a cost calculator.`,
    body, path: "/index.html",
    jsonld: { "@context": "https://schema.org", "@type": "WebSite", name: "TradeSoftwareStack", url: SITE, description: "Field service software comparisons for trades" }
  }));
}

// ---------- best-by-trade pages ----------
for (const t of trades) {
  const list = vendorsForTrade(t.slug);
  const body = `
<div class="hero"><div class="wrap">
<span class="badge">Best of ${list.length} platforms</span>
<h1>Best ${esc(t.name)} Software in 2026</h1>
<p class="sub">${esc(t.blurb)}</p>
</div></div>
<section><div class="wrap">
<table class="cmp">
<tr><th>#</th><th>Platform</th><th>Rating</th><th>Pricing</th><th>Best For</th></tr>
${list.map((v, i) => `<tr><td>${i + 1}</td><td><strong><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)}</a></strong></td><td><span class="stars">${stars(v.rating)}</span> ${v.rating}</td><td>${esc(v.pricing.range)}</td><td>${esc(v.bestFor)}</td></tr>`).join("")}
</table>
<h2 style="margin-top:30px">The Picks, Explained</h2>
<div class="grid c2" style="margin-top:18px">
${list.map(v => `<div class="card"><h3><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)}</a></h3><div class="meta"><span class="stars">${stars(v.rating)}</span> ${v.rating} · ${esc(v.pricing.range)}</div><p>${esc(v.tradeNotes[t.slug] || v.tagline)}</p><p style="margin-top:10px"><a class="btn" href="${SITE}/vendors/${v.slug}.html">Full Review</a></p></div>`).join("")}
</div>
<div class="verdict"><strong>Not sure?</strong> Run your team size and must-have features through the <a href="${SITE}/calculator.html">cost calculator</a> — it ranks every platform against your actual needs.</div>
</div></section>`;
  emit(`best/${t.slug}.html`, page({
    title: `Best ${t.name} Software in 2026 (Ranked + Real Pricing)`,
    desc: `The best field service software for ${t.name.toLowerCase()} contractors: ${list.slice(0, 3).map(v => v.name).join(", ")} and more, ranked with real pricing and trade-specific notes.`,
    crumbs: [{ label: "Home", href: "/" }, { label: `Best ${t.name} Software` }],
    body, path: `/best/${t.slug}.html`,
    jsonld: { "@context": "https://schema.org", "@type": "ItemList", name: `Best ${t.name} Software`, itemListElement: list.map((v, i) => ({ "@type": "ListItem", position: i + 1, name: v.name, url: `${SITE}/vendors/${v.slug}.html` })) }
  }));
}

// ---------- vendor profile pages ----------
for (const v of vendors) {
  const tPills = v.trades.map(ts => `<span class="pill${ts === v.trades[0] ? " on" : ""}">${esc(tradeName[ts] || ts)}</span>`).join("");
  const fPills = v.features.map(f => `<span class="pill">${esc(f)}</span>`).join("");
  const tradeBlocks = Object.entries(v.tradeNotes).map(([ts, note]) =>
    `<h3 style="margin-top:18px">${esc(tradeName[ts] || ts)} contractors</h3><p>${esc(note)}</p>`).join("");
  const outUrl = v.affiliate_url || v.website;
  const visitBtn = outUrl ? `<a class="btn" href="${outUrl}" target="_blank" rel="sponsored noopener">Visit ${esc(v.name)} →</a>` : "";
  const affNote = v.affiliate_url ? `<p class="note">Affiliate link — we may earn a commission at no extra cost to you (<a href="${SITE}/disclosure.html">disclosure</a>).</p>` : "";
  const rel = GUIDES.filter(g => (g.vendors || []).includes(v.slug));
  const relHtml = rel.length ? `<h2 style="margin-top:30px">Guides Mentioning ${esc(v.name)}</h2><div class="grid c2">${rel.map(g => `<div class="card"><h3><a href="${SITE}/guides/${g.slug}.html">${esc(g.navTitle || g.title)}</a></h3><p>${esc(g.desc || "")}</p></div>`).join("")}</div>` : "";
  const body = `
<div class="hero"><div class="wrap">
<span class="badge"><span class="stars">${stars(v.rating)}</span> ${v.rating}/5 · ${esc(v.pricing.model)}</span>
<h1>${esc(v.name)} Review: Pricing, Features &amp; Verdict</h1>
<p class="sub">${esc(v.tagline)}. Founded ${v.founded} · ${esc(v.hq)}.</p>
<p style="margin-top:18px"><span class="pill on" style="font-size:.95rem">${esc(v.pricing.range)}</span> ${visitBtn}</p>
</div></div>
<section><div class="wrap">
<div class="verdict"><strong>Verdict:</strong> ${esc(v.verdict)}</div>
<h2>Who It's For</h2>
<p class="lede">${esc(v.bestFor)}.</p>
<div>${tPills}</div>
<h2 style="margin-top:30px">Pricing</h2>
<p class="lede">${esc(v.pricing.note)}</p>
<h2 style="margin-top:24px">Features</h2>
<div>${fPills}</div>
<div class="proscons">
<div class="pros"><h4>Pros</h4><ul>${v.pros.map(p => `<li>${esc(p)}</li>`).join("")}</ul></div>
<div class="cons"><h4>Cons</h4><ul>${v.cons.map(p => `<li>${esc(p)}</li>`).join("")}</ul></div>
</div>
<h2>${esc(v.name)} by Trade</h2>
${tradeBlocks}
${relHtml}
<div class="verdict" style="margin-top:26px"><strong>Bottom line:</strong> ${esc(v.verdict)} <a href="${SITE}/calculator.html">See what it would cost your team →</a> ${visitBtn}</div>
${affNote}
</div></section>`;
  emit(`vendors/${v.slug}.html`, page({
    title: `${v.name} Review (2026): Pricing, Features, Pros & Cons`,
    desc: `${v.name} review for trades: ${v.pricing.range} pricing, feature breakdown, pros and cons, and which ${v.trades.slice(0, 3).map(t => tradeName[t]).join(", ")} contractors it fits best.`,
    crumbs: [{ label: "Home", href: "/" }, { label: "All Software", href: "/vendors/" }, { label: v.name }],
    body, path: `/vendors/${v.slug}.html`,
    jsonld: {
      "@context": "https://schema.org", "@type": "SoftwareApplication", name: v.name,
      applicationCategory: "BusinessApplication", description: v.tagline,
      aggregateRating: { "@type": "AggregateRating", ratingValue: v.rating, bestRating: 5, ratingCount: 1 },
      offers: { "@type": "Offer", price: v.pricing.starting ?? 0, priceCurrency: "USD" }
    }
  }));
}

// ---------- vendors index ----------
{
  const body = `
<div class="hero"><div class="wrap">
<h1>All Field Service Software, Ranked</h1>
<p class="sub">Every platform we track, with pricing and the trades it serves.</p>
</div></div>
<section><div class="wrap">
<div class="grid c2">
${[...vendors].sort((a, b) => b.rating - a.rating).map(v => vendorCard(v)).join("")}
</div>
</div></section>`;
  emit("vendors/index.html", page({
    title: `All Field Service Software for Trades (${vendors.length} Compared)`,
    desc: "Every field service management platform we compare, ranked by rating with real pricing: Jobber, Housecall Pro, ServiceTitan, Workiz, and more.",
    crumbs: [{ label: "Home", href: "/" }, { label: "All Software" }],
    body, path: "/vendors/index.html"
  }));
}

// ---------- vs pages ----------
function sharedTrades(a, b) { return a.trades.filter(t => b.trades.includes(t)); }
const tryBtn = v => { const u = v.affiliate_url || v.website; return u ? `<a class="btn" href="${u}" target="_blank" rel="sponsored noopener">Try ${esc(v.name)} →</a>` : ""; };
const pairs = new Set();
for (const a of vendors) {
  const rivals = vendors.filter(b => b.slug !== a.slug && sharedTrades(a, b).length > 0)
    .sort((x, y) => sharedTrades(a, y).length - sharedTrades(a, x).length || y.rating - x.rating)
    .slice(0, 3);
  for (const b of rivals) pairs.add([a.slug, b.slug].sort().join("-vs-"));
}
for (const key of pairs) {
  const [sa, sb] = key.split("-vs-");
  const a = bySlug[sa], b = bySlug[sb];
  const st = sharedTrades(a, b);
  const stNames = st.map(t => tradeName[t]).join(", ");
  const winner = a.rating >= b.rating ? a : b;
  const body = `
<div class="hero"><div class="wrap">
<span class="badge">Head-to-head</span>
<h1>${esc(a.name)} vs ${esc(b.name)}: Which Fits Your Crew?</h1>
<p class="sub">Both serve ${esc(stNames)} contractors. Here's where they actually differ — pricing, features, and the cases where each one wins.</p>
</div></div>
<section><div class="wrap">
<table class="cmp">
<tr><th></th><th>${esc(a.name)}</th><th>${esc(b.name)}</th></tr>
<tr><th>Rating</th><td><span class="stars">${stars(a.rating)}</span> ${a.rating}</td><td><span class="stars">${stars(b.rating)}</span> ${b.rating}</td></tr>
<tr><th>Pricing</th><td>${esc(a.pricing.range)}</td><td>${esc(b.pricing.range)}</td></tr>
<tr><th>Pricing model</th><td>${esc(a.pricing.model)}</td><td>${esc(b.pricing.model)}</td></tr>
<tr><th>Best for</th><td>${esc(a.bestFor)}</td><td>${esc(b.bestFor)}</td></tr>
<tr><th>Founded</th><td>${a.founded}</td><td>${b.founded}</td></tr>
</table>
<h2 style="margin-top:26px">Where ${esc(a.name)} Wins</h2>
<ul style="margin:10px 0 20px 20px">${a.pros.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
<h2>Where ${esc(b.name)} Wins</h2>
<ul style="margin:10px 0 20px 20px">${b.pros.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
<div class="verdict"><strong>Our call:</strong> ${esc(winner.name)} edges it on overall rating (${winner.rating} vs ${winner === a ? b.rating : a.rating}), but the real answer depends on your workflow. ${esc(a.name)} fits best when: ${esc(a.bestFor.toLowerCase())}. ${esc(b.name)} fits best when: ${esc(b.bestFor.toLowerCase())}.</div>
<p style="margin-top:16px">${tryBtn(a)} ${tryBtn(b)}</p>
<h2 style="margin-top:26px">Full Reviews</h2>
<div class="grid c2" style="margin-top:14px">
<div class="card"><h3><a href="${SITE}/vendors/${a.slug}.html">${esc(a.name)} Review</a></h3><p>${esc(a.tagline)}</p></div>
<div class="card"><h3><a href="${SITE}/vendors/${b.slug}.html">${esc(b.name)} Review</a></h3><p>${esc(b.tagline)}</p></div>
</div>
</div></section>`;
  emit(`vs/${key}.html`, page({
    title: `${a.name} vs ${b.name}: Honest Comparison for Trades (2026)`,
    desc: `${a.name} vs ${b.name} compared on pricing (${a.pricing.range} vs ${b.pricing.range}), features, and fit for ${stNames.toLowerCase()} contractors.`,
    crumbs: [{ label: "Home", href: "/" }, { label: `${a.name} vs ${b.name}` }],
    body, path: `/vs/${key}.html`,
    jsonld: { "@context": "https://schema.org", "@type": "Article", headline: `${a.name} vs ${b.name}`, description: `Comparison of ${a.name} and ${b.name} for trades contractors.` }
  }));
}

// ---------- calculator ----------
{
  const vendorOpts = vendors.map(v => `<option value="${v.slug}">${esc(v.name)}</option>`).join("");
  const tradeOpts = trades.map(t => `<option value="${t.slug}">${esc(t.name)}</option>`).join("");
  const body = `
<div class="hero"><div class="wrap">
<h1>Field Service Software Cost Calculator</h1>
<p class="sub">Tell us your team size, trade, and must-haves. We'll rank every platform against your needs and estimate your monthly spend.</p>
</div></div>
<section><div class="wrap calc">
<div class="field"><label for="c-team">How many people will use it?</label>
<input type="number" id="c-team" min="1" max="200" value="5"></div>
<div class="field"><label for="c-trade">Your trade</label>
<select id="c-trade">${tradeOpts}</select></div>
<div class="field"><label>Must-haves</label>
<div class="checks">
<label><input type="checkbox" id="f-online" value="online booking"> Online booking</label>
<label><input type="checkbox" id="f-dispatch" value="dispatch"> Dispatch board</label>
<label><input type="checkbox" id="f-inventory" value="inventory"> Inventory / POs</label>
<label><input type="checkbox" id="f-phone" value="phone"> AI phone answering</label>
<label><input type="checkbox" id="f-route" value="route"> Route planning</label>
<label><input type="checkbox" id="f-estimate" value="estimate"> Estimating / job costing</label>
<label><input type="checkbox" id="f-membership" value="membership"> Memberships / recurring</label>
<label><input type="checkbox" id="f-report" value="report"> Deep reporting</label>
</div></div>
<div class="field"><label for="c-budget">Monthly budget</label>
<select id="c-budget"><option value="100">Under $100</option><option value="300" selected>Under $300</option><option value="600">Under $600</option><option value="99999">No limit</option></select></div>
<p style="text-align:center"><button class="btn" id="c-go" style="border:0;cursor:pointer;font-size:1rem">Rank My Options</button></p>
<div class="result" id="c-result"></div>
<p class="note">Estimates use published pricing where available; quote-based platforms show typical ranges. Affiliate disclosure: some review links earn a commission — it never changes your price.</p>
</div></section>
<script>
const V = ${JSON.stringify(vendors.map(v => ({ slug: v.slug, name: v.name, rating: v.rating, trades: v.trades, start: v.pricing.starting, range: v.pricing.range, model: v.pricing.model, bestFor: v.bestFor, features: v.features.map(f => f.toLowerCase()), pros: v.pros.join(" ").toLowerCase() })))};
const FEATURE_MAP = {
  "online booking": ["online booking", "booking"],
  "dispatch": ["dispatch"],
  "inventory": ["inventory", "purchase orders", "po"],
  "phone": ["ai phone", "answering", "phone"],
  "route": ["route"],
  "estimate": ["estimating", "job costing", "takeoff"],
  "membership": ["membership", "recurring"],
  "report": ["reporting", "report"]
};
function score(v, team, trade, wants, budget) {
  let s = v.rating * 10;
  if (v.trades.includes(trade)) s += 25;
  for (const w of wants) {
    const keys = FEATURE_MAP[w] || [w];
    if (v.features.some(f => keys.some(k => f.includes(k))) || v.pros.includes(w)) s += 12; else s -= 6;
  }
  const cost = v.start == null ? 350 : v.start;
  if (cost <= budget) s += 10; else if (cost <= budget * 2) s += 2; else s -= 15;
  if (team <= 3 && v.start != null && v.start <= 60) s += 8;
  if (team >= 20 && v.model === "quote only") s += 5;
  return s;
}
document.getElementById("c-go").onclick = () => {
  const team = +document.getElementById("c-team").value || 1;
  const trade = document.getElementById("c-trade").value;
  const budget = +document.getElementById("c-budget").value;
  const wants = [...document.querySelectorAll(".checks input:checked")].map(i => i.value);
  const ranked = V.map(v => ({ v, s: score(v, team, trade, wants, budget) })).sort((a, b) => b.s - a.s);
  const top = ranked[0];
  const el = document.getElementById("c-result");
  el.style.display = "block";
  el.innerHTML = '<h3>🏆 Top match: ' + top.v.name + '</h3>' +
    '<div class="cost">' + top.v.range + '</div>' +
    '<p style="margin:8px 0">' + top.v.bestFor + '</p>' +
    '<p style="font-size:.9rem;color:#5a6a7e">Runners-up: ' + ranked.slice(1, 4).map(r => r.v.name).join(" · ") + '</p>' +
    '<p style="margin-top:12px"><a class="btn" href="' + location.origin + location.pathname.replace(/calculator\\.html.*$/, '') + 'vendors/' + top.v.slug + '.html">Read the ' + top.v.name + ' review</a></p>';
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
};
</script>`;
  emit("calculator.html", page({
    title: "Field Service Software Cost Calculator — What You'll Actually Pay",
    desc: "Enter team size, trade, and must-have features. Get ranked software picks and a monthly cost estimate for Jobber, Housecall Pro, ServiceTitan, and 10 more platforms.",
    crumbs: [{ label: "Home", href: "/" }, { label: "Cost Calculator" }],
    body, path: "/calculator.html"
  }));
}

// ---------- about + disclosure ----------
{
  const aboutBody = `
<div class="hero"><div class="wrap"><h1>About TradeSoftwareStack</h1>
<p class="sub">Why we built it, and how to read what's here.</p></div></div>
<section><div class="wrap" style="max-width:760px">
<h2>The problem</h2>
<p class="lede">Field service software comparison pages are written by one of three people: the vendor's own marketing team, an affiliate chasing a commission, or an AI summarizing all of the above. Trades owners can't tell which is which, and the differences between Jobber ($29/mo) and ServiceTitan (quote-only, five figures a year) matter more than most purchase decisions a contractor makes.</p>
<h2 style="margin-top:24px">Our rules</h2>
<ul style="margin:10px 0 20px 20px">
<li>Pricing comes from vendor pricing pages, checked monthly. Quote-only platforms show typical ranges from real deals, labeled as estimates.</li>
<li>Every review answers one question first: <em>which business is this for?</em> Feature lists come second.</li>
<li>Trade-specific notes, because HVAC software and lawn care software are not the same product.</li>
<li>Affiliate links are disclosed on every page. Commissions never change rankings — ratings are set before any affiliate program is joined.</li>
</ul>
<h2 style="margin-top:24px">Corrections</h2>
<p class="lede">Prices drift, tiers change. Spot something stale? The data lives in one file and gets updated on a schedule. <a href="${SITE}/disclosure.html">Affiliate disclosure →</a></p>
</div></section>`;
  emit("about.html", page({
    title: "About TradeSoftwareStack — Methodology & Rules",
    desc: "How TradeSoftwareStack compares field service software: pricing sources, rating rules, and affiliate disclosure policy.",
    crumbs: [{ label: "Home", href: "/" }, { label: "About" }],
    body: aboutBody, path: "/about.html"
  }));

  const discBody = `
<div class="hero"><div class="wrap"><h1>Affiliate Disclosure</h1></div></div>
<section><div class="wrap" style="max-width:760px">
<p class="lede">TradeSoftwareStack participates in affiliate programs run by some of the software vendors we review (Jobber, Housecall Pro, Workiz, and others). When you click a link marked as an affiliate link and subscribe, we may earn a commission at no extra cost to you.</p>
<p class="lede" style="margin-top:16px">What that does and doesn't change:</p>
<ul style="margin:10px 0 20px 20px">
<li><strong>Doesn't change:</strong> ratings, rankings, or which platforms appear. Those are set from pricing pages and workflow fit.</li>
<li><strong>Does change:</strong> nothing you pay. Affiliate commissions come out of the vendor's margin, not your invoice.</li>
<li><strong>What we watch:</strong> if a program ever looks like it's influencing coverage, it gets noted here.</li>
</ul>
<p class="lede">Last updated: December 2026.</p>
</div></section>`;
  emit("disclosure.html", page({
    title: "Affiliate Disclosure — TradeSoftwareStack",
    desc: "How TradeSoftwareStack makes money: affiliate disclosure policy in plain language.",
    crumbs: [{ label: "Home", href: "/" }, { label: "Disclosure" }],
    body: discBody, path: "/disclosure.html"
  }));
}

// ---------- best index ----------
{
  const body = `
<div class="hero"><div class="wrap"><h1>Best Field Service Software by Trade</h1>
<p class="sub">${trades.length} trades, ${trades.length} rankings. Pick yours.</p></div></div>
<section><div class="wrap">
<div class="grid c3">
${trades.map(t => `<div class="card"><h3><a href="${SITE}/best/${t.slug}.html">Best ${esc(t.name)} Software</a></h3><p>${esc(t.blurb)}</p></div>`).join("")}
</div>
</div></section>`;
  emit("best/index.html", page({
    title: "Best Field Service Software by Trade (2026)",
    desc: `Ranked field service software picks for ${trades.map(t => t.name.toLowerCase()).join(", ")} contractors.`,
    crumbs: [{ label: "Home", href: "/" }, { label: "Best by Trade" }],
    body, path: "/best/index.html"
  }));
}

// ---------- guides ----------
{
  const renderBlocks = blocks => blocks.map(b => {
    if (b.t === "h2") return `<h2 style="margin-top:30px">${esc(b.x)}</h2>`;
    if (b.t === "p") return `<p style="margin:12px 0">${b.x}</p>`;
    if (b.t === "ul") return `<ul style="margin:12px 0 12px 22px">${b.x.map(i => `<li style="margin:7px 0">${i}</li>`).join("")}</ul>`;
    if (b.t === "table") return `<table class="cmp"><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${b.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
    if (b.t === "verdict") return `<div class="verdict"><strong>Bottom line:</strong> ${b.x}</div>`;
    if (b.t === "faq") return `<h2 style="margin-top:30px">${esc(b.h || "FAQ")}</h2>` +
      b.x.map(f => `<details style="border:1px solid var(--line);border-radius:10px;padding:12px 16px;margin:10px 0;background:#fff"><summary style="cursor:pointer;font-weight:600">${esc(f.q)}</summary><p style="margin:10px 0 2px">${f.a}</p></details>`).join("");
    return "";
  }).join("\n");

  for (const g of GUIDES) {
    const related = (g.vendors || []).map(s => bySlug[s]).filter(Boolean);
    const body = `
<div class="hero"><div class="wrap">
<span class="badge">${esc(g.kicker)}</span>
<h1>${esc(g.title)}</h1>
<p class="sub">${esc(g.desc)}</p>
<p class="note" style="margin-top:12px">${esc(g.date)} · ${esc(g.read)}</p>
</div></div>
<section><div class="wrap" style="max-width:780px">
${renderBlocks(g.blocks)}
${related.length ? `<h2 style="margin-top:34px">Related reviews</h2>
<div class="grid c2" style="margin-top:14px">
${related.map(v => `<div class="card"><h3><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)} Review</a></h3><p>${esc(v.tagline)}</p><p class="price" style="margin-top:6px">${esc(v.pricing.range)}</p></div>`).join("")}
</div>` : ""}
<p class="note" style="margin-top:26px">Some links are affiliate links — see our <a href="${SITE}/disclosure.html">disclosure</a>. Commissions never change rankings.</p>
</div></section>`;
    emit(`guides/${g.slug}.html`, page({
      title: g.title, desc: g.desc,
      crumbs: [{ label: "Home", href: "/" }, { label: "Guides", href: "/guides/" }, { label: g.navTitle }],
      body, path: `/guides/${g.slug}.html`,
      jsonld: (() => {
        const article = { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.desc, datePublished: g.date };
        const faqs = g.blocks.filter(b => b.t === "faq").flatMap(b => b.x);
        if (!faqs.length) return article;
        return { "@context": "https://schema.org", "@graph": [article, {
          "@type": "FAQPage", mainEntity: faqs.map(f => ({
            "@type": "Question", name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a.replace(/<[^>]+>/g, "") }
          }))
        }] };
      })()
    }));
  }

  if (GUIDES.length) {
    const idxBody = `
<div class="hero"><div class="wrap">
<h1>Guides &amp; Buying Advice</h1>
<p class="sub">Cost breakdowns, migration checklists, and honest buying advice for trades software. Real numbers, no vendor brochures.</p>
</div></div>
<section><div class="wrap">
<div class="grid c2">
${GUIDES.map(g => `<div class="card"><h3><a href="${SITE}/guides/${g.slug}.html">${esc(g.navTitle)}</a></h3><p class="meta">${esc(g.kicker)} · ${esc(g.read)} · ${esc(g.date)}</p><p>${esc(g.desc)}</p></div>`).join("")}
</div>
</div></section>`;
    emit("guides/index.html", page({
      title: "Field Service Software Guides & Buying Advice (2026)",
      desc: "Cost guides, migration checklists, and buying advice for field service software — written for trades contractors, not software vendors.",
      crumbs: [{ label: "Home", href: "/" }, { label: "Guides" }],
      body: idxBody, path: "/guides/index.html"
    }));
  }
}

// ---------- sitemap + robots ----------
writeFileSync(join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  sitemap.map(u => `  <url><loc>${u}</loc></url>`).join("\n") + "\n</urlset>\n");
writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(join(OUT, ".nojekyll"), "");
if (CUSTOM_DOMAIN) writeFileSync(join(OUT, "CNAME"), CUSTOM_DOMAIN + "\n");

console.log(`Built ${sitemap.length} pages → docs/`);
