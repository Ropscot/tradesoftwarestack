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
// data stores affiliate info as { program, commission, cookie, url }; normalize to affiliate_url
for (const v of vendors) if (!v.affiliate_url && v.affiliate && v.affiliate.url) v.affiliate_url = v.affiliate.url;
// quote-based vendors have null pricing fields; normalize so templates never print "null"
for (const v of vendors) {
  v.pricing = v.pricing || {};
  if (!v.pricing.starting) v.pricing.starting = "Quote-based";
  if (!v.pricing.range) v.pricing.range = "Quote-based";
  if (!v.pricing.model) v.pricing.model = "Quote-based";
  if (!v.pricing.note) v.pricing.note = "Pricing is quote-based — request a demo for a number.";
}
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
.crumbs{font-size:.85rem;color:#8fa3b8;margin-bottom:14px}.crumbs a{color:#8fa3b8;text-decoration:none}.crumbs a:hover{color:#fff;text-decoration:underline}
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
<meta name="p:domain_verify" content="e8085bebb571b102895b036494b73ad8"/>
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
<div><h4>Tools</h4><ul><li><a href="${SITE}/calculator.html">Cost Calculator</a></li><li><a href="${SITE}/vendors/">All Software</a></li><li><a href="${SITE}/alternatives/">Alternatives</a></li><li><a href="${SITE}/pricing/">Pricing Guides</a></li><li><a href="${SITE}/integrations/">Integrations</a></li><li><a href="${SITE}/about.html">About</a></li></ul></div>
</div>
<p style="margin-top:24px">© 2026 TradeSoftwareStack. Prices approximate — confirm on vendor sites.</p>
<p style="margin-top:12px"><a href="https://indielaunch.dev/?ref=badge" target="_blank" rel="noopener"><img src="https://indielaunch.dev/badges/indielaunch-light.svg" alt="Featured on IndieLaunch" width="200" height="54" /></a></p>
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
  const affNote = (v.affiliate_url && v.affiliate_url !== v.website) ? `<p class="note">Affiliate link — we may earn a commission at no extra cost to you (<a href="${SITE}/disclosure.html">disclosure</a>).</p>` : "";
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
<p class="note" style="margin-top:14px">More on ${esc(v.name)}: <a href="${SITE}/pricing/${v.slug}.html">pricing breakdown</a> · <a href="${SITE}/alternatives/${v.slug}.html">alternatives</a> · <a href="${SITE}/integrations/${v.slug}-quickbooks.html">QuickBooks sync</a></p>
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

// ============================================================ PROGRAMMATIC PAGES
// Alternatives, pricing breakdowns, trade×vendor "for" pages, QuickBooks integration pages.
const altIndex = [];
const priceIndex = [];
const intIndex = [];
const forIndex = [];
// vs pages only exist for top-3 rival pairs; link only when the page is real
const vsLink = (sa, sb, label) => {
  const key = [sa, sb].sort().join("-vs-");
  return pairs.has(key) ? `<a href="${SITE}/vs/${key}.html">${label}</a>` : label;
};

// ---------- Alternatives pages: /alternatives/{slug}.html ----------
for (const v of vendors) {
  const rivals = vendors.filter(o => o.slug !== v.slug && o.trades.some(t => v.trades.includes(t)))
    .sort((a, b) => b.rating - a.rating).slice(0, 6);
  const rows = rivals.map((o, i) => `<tr><td>${i + 1}</td><td><a href="${SITE}/vendors/${o.slug}.html">${esc(o.name)}</a></td><td>${o.rating.toFixed(1)}</td><td>${esc(o.pricing.starting)}</td><td>${esc(o.bestFor)}</td></tr>`).join("\n");
  const cards = rivals.map(o => vendorCard(o)).join("\n");
  const body = `
<div class="hero"><div class="wrap">
<p class="crumbs"><a href="${SITE}/">Home</a> › <a href="${SITE}/alternatives/">Alternatives</a> › ${esc(v.name)}</p>
<h1>${esc(v.name)} Alternatives — ${rivals.length} Tools Worth Comparing</h1>
<p class="sub">Looking for a ${esc(v.name)} alternative? These ${rivals.length} tools cover the same trades${v.trades.length ? ` (${v.trades.map(t => tradeName[t]).join(", ")})` : ""} — ranked by rating, with real starting prices.</p>
</div></div>
<section><div class="wrap">
<table class="cmp"><thead><tr><th>#</th><th>Tool</th><th>Rating</th><th>Starting price</th><th>Best for</th></tr></thead>
<tbody>
<tr><td>1</td><td><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)} (for reference)</a></td><td>${v.rating.toFixed(1)}</td><td>${esc(v.pricing.starting)}</td><td>${esc(v.bestFor)}</td></tr>
${rows}
</tbody></table>
<p class="note">Prices are published starting points, not quotes. Full breakdowns: <a href="${SITE}/pricing/${v.slug}.html">${esc(v.name)} pricing</a>.</p>
</div></section>
<section><div class="wrap">
<h2>The alternatives, in detail</h2>
${cards}
<p class="note">Not sure which trade you're shopping for? Browse <a href="${SITE}/best/">best software by trade</a> instead.</p>
</div></section>`;
  emit(`alternatives/${v.slug}.html`, page({
    title: `${v.name} Alternatives: ${rivals.length} Tools Compared (2026 Prices)`,
    desc: `Looking for ${v.name} alternatives? ${rivals.length} field service tools that cover the same trades, ranked by rating with real starting prices — no fluff.`,
    path: `/alternatives/${v.slug}.html`, body,
  }));
  altIndex.push({ slug: v.slug, name: v.name, count: rivals.length });
}

// ---------- Pricing pages: /pricing/{slug}.html ----------
for (const v of vendors) {
  const rivals = vendors.filter(o => o.slug !== v.slug && o.pricing.starting && v.pricing.starting)
    .sort((a, b) => String(a.pricing.starting).replace(/[^0-9.]/g, "").length - String(b.pricing.starting).replace(/[^0-9.]/g, "").length)
    .slice(0, 5);
  const body = `
<div class="hero"><div class="wrap">
<p class="crumbs"><a href="${SITE}/">Home</a> › <a href="${SITE}/pricing/">Pricing</a> › ${esc(v.name)}</p>
<h1>${esc(v.name)} Pricing — What You'll Actually Pay</h1>
<p class="sub">Published starting price: <strong>${esc(v.pricing.starting)}</strong>. Model: ${esc(v.pricing.model)}. Here's what that means for a real crew, and where the surprises hide.</p>
</div></div>
<section><div class="wrap" style="max-width:820px">
<h2>The headline numbers</h2>
<table class="cmp"><thead><tr><th>Item</th><th>Detail</th></tr></thead><tbody>
<tr><td>Starting price</td><td><strong>${esc(v.pricing.starting)}</strong></td></tr>
<tr><td>Typical range</td><td>${esc(v.pricing.range)}</td></tr>
<tr><td>Pricing model</td><td>${esc(v.pricing.model)}</td></tr>
<tr><td>Free trial</td><td>${/trial/i.test(v.pricing.note) ? "Yes — see note below" : "Check the vendor site; most offer 14–30 days"}</td></tr>
</tbody></table>
<p>${esc(v.pricing.note)}</p>
<h2>Where the cost grows</h2>
<p>Per-user pricing scales with your crew, not your revenue — a 10-tech shop pays 10× a solo. Watch for: add-on modules (marketing, payments, AI answering), onboarding fees on annual plans, and per-location charges if you run multiple branches. Run your own numbers with the <a href="${SITE}/calculator.html">cost calculator</a>.</p>
<h2>How it compares on price</h2>
<table class="cmp"><thead><tr><th>Tool</th><th>Starting price</th><th></th></tr></thead><tbody>
<tr><td><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)}</a></td><td><strong>${esc(v.pricing.starting)}</strong></td><td>—</td></tr>
${rivals.map(o => `<tr><td><a href="${SITE}/vendors/${o.slug}.html">${esc(o.name)}</a></td><td>${esc(o.pricing.starting)}</td><td>${vsLink(v.slug, o.slug, `${esc(v.name)} vs ${esc(o.name)}`)}</td></tr>`).join("\n")}
</tbody></table>
<p class="note">Prices verified from public sources at build time; vendors change tiers, so confirm before you buy. <a href="${SITE}/guides/field-service-software-cost.html">Full cost guide →</a></p>
</div></section>`;
  emit(`pricing/${v.slug}.html`, page({
    title: `${v.name} Pricing: What You'll Actually Pay (2026)`,
    desc: `${v.name} pricing breakdown: starts at ${v.pricing.starting}, typical range ${v.pricing.range}. Where the cost grows, and how it compares to rivals.`,
    path: `/pricing/${v.slug}.html`, body,
  }));
  priceIndex.push({ slug: v.slug, name: v.name, starting: v.pricing.starting });
}

// ---------- Trade × vendor pages: /for/{trade}/{slug}.html ----------
for (const t of trades) {
  for (const v of vendors) {
    if (!v.trades.includes(t.slug)) continue;
    const rivals = vendors.filter(o => o.slug !== v.slug && o.trades.includes(t.slug)).sort((a, b) => b.rating - a.rating).slice(0, 4);
    const body = `
<div class="hero"><div class="wrap">
<p class="crumbs"><a href="${SITE}/">Home</a> › <a href="${SITE}/for/">For Trades</a> › ${tradeName[t.slug]} › ${esc(v.name)}</p>
<h1>${esc(v.name)} for ${tradeName[t.slug]} Contractors</h1>
<p class="sub">Does ${esc(v.name)} fit a ${tradeName[t.slug].toLowerCase()} operation? What it does well for ${tradeName[t.slug].toLowerCase()} work, what to watch, and who else covers the trade.</p>
</div></div>
<section><div class="wrap" style="max-width:820px">
<h2>Why ${tradeName[t.slug].toLowerCase()} contractors pick it</h2>
<p>${esc(v.bestFor)} Starting price: <strong>${esc(v.pricing.starting)}</strong> (${esc(v.pricing.model)}).</p>
<h2>Strengths for this trade</h2>
<ul>${v.pros.map(p => `<li>${esc(p)}</li>`).join("\n")}</ul>
<h2>What to watch</h2>
<ul>${v.cons.map(c => `<li>${esc(c)}</li>`).join("\n")}</ul>
<h2>Other ${tradeName[t.slug].toLowerCase()} options</h2>
<table class="cmp"><thead><tr><th>Tool</th><th>Rating</th><th>Starting price</th><th></th></tr></thead><tbody>
${rivals.map(o => `<tr><td><a href="${SITE}/vendors/${o.slug}.html">${esc(o.name)}</a></td><td>${o.rating.toFixed(1)}</td><td>${esc(o.pricing.starting)}</td><td>${vsLink(v.slug, o.slug, `vs ${esc(v.name)}`)}</td></tr>`).join("\n")}
</tbody></table>
<p class="note">Full review: <a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)} review</a> · Trade roundup: <a href="${SITE}/best/${t.slug}.html">best software for ${tradeName[t.slug].toLowerCase()}</a> · <a href="${SITE}/calculator.html">Estimate your cost →</a></p>
</div></section>`;
    emit(`for/${t.slug}/${v.slug}.html`, page({
      title: `${v.name} for ${tradeName[t.slug]} Contractors — Fit, Pricing, Alternatives`,
      desc: `${v.name} for ${tradeName[t.slug].toLowerCase()} contractors: strengths, watch-outs, pricing from ${v.pricing.starting}, and the other tools that cover ${tradeName[t.slug].toLowerCase()} work.`,
      path: `/for/${t.slug}/${v.slug}.html`, body,
    }));
    forIndex.push({ trade: t.slug, tradeName: tradeName[t.slug], slug: v.slug, name: v.name });
  }
}

// ---------- QuickBooks integration pages: /integrations/{slug}-quickbooks.html ----------
for (const v of vendors) {
  const qbFeature = (v.features || []).find(f => /quickbooks/i.test(f));
  const native = !!qbFeature;
  const rivals = vendors.filter(o => o.slug !== v.slug && o.trades.some(t => v.trades.includes(t)) && (o.features || []).some(f => /quickbooks/i.test(f))).slice(0, 4);
  const body = `
<div class="hero"><div class="wrap">
<p class="crumbs"><a href="${SITE}/">Home</a> › <a href="${SITE}/integrations/">Integrations</a> › ${esc(v.name)} + QuickBooks</p>
<h1>${esc(v.name)} + QuickBooks: How the Sync Works</h1>
<p class="sub">${native ? `Yes — ${esc(v.name)} syncs with QuickBooks. Here's what transfers, what doesn't, and how to set it up without double-entry.` : `${esc(v.name)} doesn't advertise a native QuickBooks sync. Here's what that means in practice and how shops bridge the gap.`}</p>
</div></div>
<section><div class="wrap" style="max-width:820px">
${native ? `
<h2>What syncs</h2>
<p>${esc(qbFeature)}. In practice that means invoices, payments, and customers flow between ${esc(v.name)} and QuickBooks (Online or Desktop, depending on the vendor's current support) so your bookkeeper isn't re-keying jobs.</p>
<h2>Setup, roughly</h2>
<ol><li>Connect QuickBooks from ${esc(v.name)}'s settings/integrations screen and authorize with your Intuit login.</li><li>Map your chart of accounts once (income, discounts, taxes, payment accounts).</li><li>Run one test job end-to-end — quote, invoice, payment — before going live.</li></ol>
<h2>Watch-outs</h2>
<ul><li>Sync direction: most are two-way for customers/invoices but one-way for payments — confirm before you flip it on.</li><li>Duplicate customers are the #1 sync mess; dedupe before connecting.</li><li>QuickBooks Desktop usually needs a middleman (or the vendor's own connector) — check current support.</li></ul>` : `
<h2>What this means</h2>
<p>${esc(v.name)} lists no native QuickBooks integration in its public feature set. Shops in this spot usually do one of three things:</p>
<ul><li><strong>Export and import:</strong> push invoices/estimates out as CSV or PDF and enter them in QuickBooks manually — fine at low volume, painful past ~20 invoices a month.</li><li><strong>Zapier/Make bridge:</strong> automate new jobs → QuickBooks invoices. Works, but adds a third subscription and a failure point.</li><li><strong>Accept the gap:</strong> some trades bill through QuickBooks only and treat the field tool as scheduling/CRM — viable if invoicing is simple.</li></ul>
<h2>Tools that do sync natively</h2>
<p>If QuickBooks sync is a hard requirement, these cover similar trades with native sync:</p>
<table class="cmp"><thead><tr><th>Tool</th><th>Starting price</th><th></th></tr></thead><tbody>
${rivals.map(o => `<tr><td><a href="${SITE}/vendors/${o.slug}.html">${esc(o.name)}</a></td><td>${esc(o.pricing.starting)}</td><td><a href="${SITE}/integrations/${o.slug}-quickbooks.html">sync details</a></td></tr>`).join("\n") || `<tr><td colspan="3">See the <a href="${SITE}/integrations/">integration index</a>.</td></tr>`}
</tbody></table>`}
<h2>Related</h2>
<p><a href="${SITE}/vendors/${v.slug}.html">${esc(v.name)} full review</a> · <a href="${SITE}/pricing/${v.slug}.html">${esc(v.name)} pricing</a> · <a href="${SITE}/guides/field-service-software-cost.html">Software cost guide</a></p>
</div></section>`;
  emit(`integrations/${v.slug}-quickbooks.html`, page({
    title: `${v.name} + QuickBooks: ${native ? "Sync Guide" : "Does It Sync?"} (2026)`,
    desc: native ? `${v.name} QuickBooks sync: what transfers, setup steps, and watch-outs for ${v.trades.slice(0, 3).map(t => tradeName[t]).join(", ")} shops.` : `Does ${v.name} sync with QuickBooks? What the gap means and how shops bridge it — plus tools that do sync natively.`,
    path: `/integrations/${v.slug}-quickbooks.html`, body,
  }));
  intIndex.push({ slug: v.slug, name: v.name, native });
}

// ---------- Index pages for the four new sections ----------
emit("alternatives/index.html", page({
  title: "Field Service Software Alternatives — Every Tool Compared",
  desc: "Alternatives to Jobber, ServiceTitan, Housecall Pro and 16 more field service tools — ranked by rating with real starting prices.",
  path: `/alternatives/`, body: `
<div class="hero"><div class="wrap"><h1>Software Alternatives</h1><p class="sub">Every tool on the site, with the rivals worth comparing side by side.</p></div></div>
<section><div class="wrap"><div class="grid c3">
${altIndex.map(a => `<a class="card" href="${SITE}/alternatives/${a.slug}.html"><h3>${esc(a.name)} Alternatives</h3><p>${a.count} tools compared →</p></a>`).join("\n")}
</div></div></section>`,
}));
emit("pricing/index.html", page({
  title: "Field Service Software Pricing — What Each Tool Costs",
  desc: "Starting prices and real cost ranges for 19 field service software tools — Jobber, Housecall Pro, ServiceTitan and more.",
  path: `/pricing/`, body: `
<div class="hero"><div class="wrap"><h1>Pricing Guides</h1><p class="sub">Published starting prices, typical ranges, and where the cost grows.</p></div></div>
<section><div class="wrap"><table class="cmp"><thead><tr><th>Tool</th><th>Starting price</th><th></th></tr></thead><tbody>
${priceIndex.map(p => `<tr><td><a href="${SITE}/pricing/${p.slug}.html">${esc(p.name)}</a></td><td>${esc(p.starting)}</td><td><a href="${SITE}/vendors/${p.slug}.html">review</a></td></tr>`).join("\n")}
</tbody></table></div></section>`,
}));
emit("integrations/index.html", page({
  title: "QuickBooks Integrations for Field Service Software",
  desc: "Which field service tools sync with QuickBooks natively — and how to bridge the ones that don't.",
  path: `/integrations/`, body: `
<div class="hero"><div class="wrap"><h1>QuickBooks Integrations</h1><p class="sub">Native sync, what transfers, and how shops bridge the gap when it doesn't.</p></div></div>
<section><div class="wrap"><div class="grid c3">
${intIndex.map(i => `<a class="card" href="${SITE}/integrations/${i.slug}-quickbooks.html"><h3>${esc(i.name)} + QuickBooks</h3><p>${i.native ? "Native sync — guide →" : "No native sync — options →"}</p></a>`).join("\n")}
</div></div></section>`,
}));
emit("for/index.html", page({
  title: "Field Service Software by Trade — Tool by Tool",
  desc: "Every tool reviewed, broken down by trade: HVAC, plumbing, electrical, roofing, landscaping and 12 more.",
  path: `/for/`, body: `
<div class="hero"><div class="wrap"><h1>Software for Your Trade, Tool by Tool</h1><p class="sub">Pick your trade, then the tool you're considering — fit, pricing, and watch-outs.</p></div></div>
<section><div class="wrap">
${trades.map(t => {
  const vs = forIndex.filter(f => f.trade === t.slug);
  if (!vs.length) return "";
  return `<h2 style="margin-top:26px">${esc(t.name)}</h2>\n<p>${vs.map(f => `<a href="${SITE}/for/${t.slug}/${f.slug}.html">${esc(f.name)}</a>`).join(" · ")}</p>`;
}).join("\n")}
</div></section>`,
}));

// ---------- sitemap + robots ----------
writeFileSync(join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  sitemap.map(u => `  <url><loc>${u}</loc></url>`).join("\n") + "\n</urlset>\n");
writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(join(OUT, ".nojekyll"), "");
if (CUSTOM_DOMAIN) writeFileSync(join(OUT, "CNAME"), CUSTOM_DOMAIN + "\n");

console.log(`Built ${sitemap.length} pages → docs/`);
