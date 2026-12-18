# Pulse

[Open the live dashboard](https://service-pulse-s2eq.onrender.com/)

## Service overview

The October 1–30 overview flags rising search errors and notes the missing web-gateway data for October 19.

![All eight services with 44,229,319 recorded requests, 167,518 errors and a 0.38% error rate](docs/dashboard-overview.png)

## Investigating search errors

Select **Inspect service** and set the start date to October 17 to compare the final two weeks.

![Search error rate rising from 0.84% on October 17–23 to 2.70% on October 24–30](docs/service-investigation.png)

## Run locally

Run **node server.mjs** with Node.js 20+ and open http://localhost:3000.
No installs, credentials or build step. Run **node --test** for the data tests.

Start with the alert. Search rose from 0.84% errors on Oct 17–23 to 2.70% on Oct 24–30. Select Inspect service and switch the chart to Errors to assess impact. Check deployments and upstream failures around the increase before attributing a cause.

## How it works

The Node HTTP server reads the [supplied snapshot](https://hiring.id8devhub.com/datasets/service-usage.json) at startup. GET /api/usage returns the cleaned daily records. At this size the browser can filter them locally. Dates are inclusive. Search narrows just the table. Select a service name to filter everything.

Error rate is total errors divided by total requests. The alert shows the largest increase of at least 0.5 percentage points across the last two complete seven-day windows ending on the selected end date. Both weeks must fall within the selection and have full coverage for that service. This threshold is a triage heuristic. Mini charts use independent scales to show shape.

## Data decisions

- Removed the exact Oct 12 payments-api duplicate.
- Quarantined Oct 19 Payments-API. A canonical payments-api record already exists and web-gateway is missing. The mixed-case row may be mislabeled. Assigning its 588,035 requests to either service would be a guess. Totals cover 239 observed service days. The Oct 19 aggregate has a different traffic mix.
- Retained two null p95 values and the negative search cost (possibly a credit). Neither field enters the metrics. Daily percentiles alone cannot give a fleet p95.

With more time I would validate incoming snapshots against stable service IDs and surface unresolved records for review before aggregation.
