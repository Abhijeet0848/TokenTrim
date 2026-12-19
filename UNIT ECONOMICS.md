# Unit Economics

> Fill this with real vendor quotes, measured usage, and explicit assumptions. The figures below are formulas and placeholders, not actual revenue, customer economics, or a forecast.

## Business model to validate

Describe the paying customer and chargeable value: `[WHO PAYS]`, `[WHAT THEY BUY: SOFTWARE, USAGE, OR SERVICE]`, `[PRICING METRIC]`, and `[BILLING FREQUENCY]`. TokenTrim is currently a free estimator; do not imply that paid conversion or recurring revenue exists until it has been observed. Separate the free calculator from any proposed Meterline committed-capacity or routing offer.

## ARR math

Use the following relationship and fill each variable from evidence:

```text
Target ARR = [TARGET ARR]
Annual revenue per account (ARPA) = [MONTHLY PRICE] * 12
Required paying accounts = Target ARR / ARPA
Monthly recurring revenue = [PAYING ACCOUNTS] * [MONTHLY PRICE]
```

Show at least one base case and a sensitivity case. Document whether prices are net of discounts, refunds, taxes, and annual prepayment. If the offer is usage-based, calculate expected revenue from `[BILLABLE UNITS / ACCOUNT / MONTH] * [PRICE PER UNIT]`; do not count customer API spend as TokenTrim revenue.

## Variable costs and gross margin

For one active account, estimate monthly cost from `[LLM INTAKE CALLS]`, `[TOKENS PER CALL]`, `[PROVIDER RATE]`, `[DATABASE/STORAGE]`, `[EMAIL]`, `[HOSTING]`, and `[SUPPORT TIME]`. Mark each value as measured, vendor-quoted, or assumed. Estimate:

```text
Gross profit = revenue - direct variable costs
Gross margin = gross profit / revenue
```

Include AI calls only for optional intake; report calculation is deterministic. Include failed/retried calls, free users, and any promotional usage when measuring blended costs.

## Acquisition, retention, and payback

For each channel, calculate CAC as `[CHANNEL CASH COST + ALLOCATED SALES / MARKETING LABOR] / [NEW PAYING CUSTOMERS]`. Estimate gross-profit LTV using a stated retention horizon and churn method; label it provisional until enough cohorts mature. Payback period is CAC divided by monthly gross profit per account. Enter actual cohort sizes, date range, conversion definitions, and confidence limits: `[COHORT / PERIOD / SOURCE]`.

## Decision thresholds

Set thresholds before running the experiment: minimum `[GROSS MARGIN]`, maximum `[CAC]`, maximum `[PAYBACK PERIOD]`, and evidence required to continue. Record the owner and review date. If there are no paying customers or invoice-level costs yet, write **Not measured** rather than substituting a made-up benchmark.
