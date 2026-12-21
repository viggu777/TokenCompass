# Unit economics

All figures below are stated assumptions for planning, shown so the math can be challenged and replaced with real data. "Rough numbers beat no numbers" — these are mine.

## What a converted customer is worth

Assume a converted customer arrives with a workload spending **$2,000/month at list prices** (the mid-range of TokenCompass's target band). Meterline sells committed capacity at the brief's flat 20% discount, so Meterline revenue is **$1,600/month**, or $19,200/year — one such customer is roughly $19k of ARR before routing upsells.

Assume Meterline's gross margin on that revenue is **25%** after paying upstream providers (a planning assumption, not a claim about the fictional company's real costs). Gross profit is therefore $400/month. Assume an average customer lifetime of **18 months** before churn or major downsizing. Lifetime gross profit per customer is:

$400 × 18 = **$7,200 LTV (gross profit)**

At $1,000/month list spend LTV halves to $3,600; at $5,000/month it rises to $18,000 — which is why Meterline is surfaced prominently only above $1,000/month of savings.

## Cost per report and per customer, by channel

Marginal cost to serve one calculation is tiny: serverless compute plus an occasional extraction call capped by the $5/day budget. Planning estimates for acquiring one **saved report** (the unit that can become a lead):

- **Show HN / community launch (organic):** ~$2 per saved report — mostly time, almost no cash cost; reports come from people with intent.
- **Founder teardowns (direct outreach):** ~$15 per saved report, dominated by the cost of 30 outreaches yielding a handful of reports, but with far higher intent.
- **Content / SEO comparison pages:** ~$5 per saved report once pages rank; near-zero marginal cost after the writing time is sunk.
- **Product Hunt launch spike:** ~$3 per saved report.

Blended planning figure: **$10 per saved report**.

## Conversion rates needed to break even

Define the funnel: saved report → call booked → paying customer. Planning conversion assumptions: **5%** of saved reports book a call (they arrive with a priced problem already quantified), and **20%** of calls close. Combined: 1% of saved reports become customers.

- Reports needed per customer: 1 / (0.05 × 0.20) = **100 saved reports**
- Acquisition cost per customer at $10/report: 100 × $10 = **$1,000 CAC**
- LTV gross profit per customer: **$7,200**
- **LTV : CAC = 7.2 : 1** — profitable with large headroom

Break-even check: CAC could rise to $7,200 — i.e. $72 per saved report at these conversion rates — before the channel loses money on gross profit. Even under pessimistic conversions (2% report→call, 10% call→close = 0.2%, 500 reports per customer), CAC would be $5,000 against $7,200 LTV: still positive. The model only breaks if both conversions collapse *and* reports are expensive, which is why distribution effort goes into high-intent moments (bill shock, launch days) rather than raw traffic.

## What would have to be true for $1M ARR in 18 months

At $19,200 ARR per average customer, $1M ARR needs **52 customers** (52 × $19,200 = $998,400). Working backwards through the funnel:

- 52 customers ÷ 20% close rate = **260 calls booked**
- 260 calls ÷ 5% report→call = **5,200 saved reports**
- At a 25% calculation→save rate = **20,800 completed calculations**
- Over 18 months: ~1,156 calculations/month, ~38/day, ~29 saved reports/day

That is a modest daily number for a free utility with a shareable loop — each public report carries an Open Graph image with the savings figure, so saved reports themselves distribute the tool. What must be true: (1) average converted workload really is ~$2,000/month list spend — if the true average is $500/month, the same $1M needs 208 customers and 4× the funnel; (2) the 5%/20% conversions hold when sales receives a pre-quantified report; and (3) at least ~30% of traffic is self-serve organic rather than founder-outreach-led, or the team becomes the bottleneck. The cheapest lever if those fail is raising average contract size (routing gateway attach), not buying more traffic.

## Bottom line

At planning assumptions: ~$1,000 to acquire a customer worth ~$7,200 in gross profit, break-even at $72 per saved report. Validate first: average spend of converting customers and the report→call rate.
