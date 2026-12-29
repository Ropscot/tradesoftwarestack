# Content Calendar — tradesoftwarestack.com

**Goal:** constant, genuinely useful content that ranks for trades-software buying questions and converts via affiliate links.
**Cadence:** 1–2 guides/week. Publish Tue/Wed. Never publish filler — see editorial bar below.

---

## Editorial bar (every post must clear ALL of these)

1. **Answers a real question** a contractor actually asks ("what does this cost", "is X worth it", "what do I do first"). If you can't name the question in one sentence, it doesn't get written.
2. **Real numbers with dates.** Pricing verified against vendor sites, "Checked Dec 2026" style. No "starting at $X" hand-waving.
3. **Honest downsides.** Every review/guide includes what to skip, who it's wrong for, or the hidden costs. No brochure voice.
4. **No duplicate intent.** Guides are informational (pricing, checklists, migrations). Best-by-trade pages cover "best software for [trade]". Don't cross the streams.
5. **Internal links.** Every guide links 2–3 vendor pages + the calculator. Every vendor page links back.
6. **Disclosure on every page** with affiliate links. Commissions never change rankings.
7. **1,200+ words**, tables wherever numbers matter, a "bottom line" verdict.
8. **90-day rule:** if a guide has ~0 impressions in GSC after 90 days, it gets rewritten or merged — not left to rot.

---

## Shipped (Week 1 — Dec 29, 2026)

| Guide | URL | Target question |
|---|---|---|
| What Field Service Software Really Costs | /guides/field-service-software-cost.html | "what does this cost by crew size" |
| Software for Solo Operators | /guides/solo-tradesperson-software.html | "what do I actually need as one guy" |
| Jobber Pricing Explained | /guides/jobber-pricing-explained.html | "what will Jobber really cost me" |
| Moving Off Spreadsheets | /guides/spreadsheets-to-software.html | "how do I switch without losing jobs" |

---

## 12-week schedule

### Week 2 — Jan 5 (launch week, Product Hunt)
- **ServiceTitan Pricing Explained** — quote-only transparency: implementation fees, per-user math, real ranges. High volume, nobody publishes honest numbers.
- **Housecall Pro Pricing Explained** — mirror of the Jobber guide; #2 brand search.

### Week 3 — Jan 12
- **Workiz Pricing Explained** — the AI-answering premium, when it's worth it.
- **How to Choose Field Service Software: 10 Questions** — decision framework; links everything.

### Week 4 — Jan 19
- **QuickBooks Sync Compared** — which platforms sync cleanly, which fake it.
- **Payment Processing Fees Compared** — Jobber Payments vs HCP vs Workiz; the 2.9% trap.

### Week 5 — Jan 26
- **Free Plans & Free Trials: What's Actually Free** — honest trial map.
- **ServiceTitan Alternatives** — cheaper options that cover 90% of what shops need.

### Week 6 — Feb 2
- **FieldPulse Pricing Explained** — the Jobber upgrade path.
- **When to Upgrade from Jobber** — the 5→20 tech cliff; decision triggers.

### Week 7 — Feb 9
- **Online Booking for Trades** — what works, what customers actually use.
- **No-Shows & Late Payments** — pain-point guide; software as the fix.

### Week 8 — Feb 16
- **Estimating Software for Trades** — adjacent category, big keyword space.
- **How We Rank & Review** — methodology/trust page; feeds E-E-A-T.

### Week 9 — Feb 23
- **Spring Prep: Software Checklist for the Busy Season** — seasonal, links booking/reminder features.
- **CRM & Marketing Tools for Trades** — follow-up, reviews, recall campaigns.

### Week 10 — Mar 2
- **Service Fusion Pricing Explained** + **FieldEdge Pricing Explained** — the mid-market pair.

### Week 11 — Mar 9
- **Missed Calls Cost You Jobs** — pain-point cluster piece; missed-call text-back angle.
- **Follow-Up Systems That Win Jobs** — quote follow-up cadence + software.

### Week 12 — Mar 16
- **Refresh pass:** update the 4 Week-1 guides with any pricing changes, internal-link audit, GSC review — pick Week 13–16 topics from actual impression data.

---

## Ongoing rhythm (after week 12)

- **1 guide/week**, Tue/Wed publish, alternating pricing-explainer / pain-point / checklist.
- **Monthly:** pricing verification pass on all linked vendors (15 min, update "Checked" dates).
- **Quarterly:** refresh top-traffic guides; re-verify every price on the site.
- **After 90 days of GSC data:** topics come from real impressions, not guesses. Query with impressions but no clicks → title/meta rewrite. Queries you rank 5–15 for → dedicated guide.

## Pipeline backlog (pull forward as needed)

- Simpro / BuildOps / Zuper / AccuLynx / JobNimbus / ServiceTrade pricing explainers (vertical-specific, lower volume but zero competition)
- "Jobber vs Housecall Pro" long-form decision guide (auto vs-page exists; human version targets "which should I pick")
- Cleaning-company software guide (memberships/recurring angle)
- Pest control & fire protection software guides (thin verticals, easy wins)
- "Best field service software for [trade]" refreshes as vendors change pricing

## Publish checklist (per post)

1. Write in `data/guides.json` (blocks: h2/p/ul/table/verdict)
2. `node build.mjs` → verify docs/guides/ output
3. Commit + push → GitHub Pages (~60s)
4. Verify live URL returns 200
5. Submit URL in GSC (Inspect URL → Request indexing)
6. Add row to the "Shipped" table above