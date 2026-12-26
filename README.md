# LifeBackup

LifeBackup is an independent student competition prototype for SBI Life IdeationX 3.0. It helps first-time earners map financial commitments and explore changes in their financial safety net.

## Run locally

Use Node.js 22+ and pnpm 11. Run `pnpm install`, then `pnpm dev`. Open http://localhost:3000. Select **Try live demo** or visit **Presentation mode** for a twelve-scene walkthrough. The fictional Aarav profile starts with a ₹10 lakh estimated gap. An illustrative 40% raise combined with loss of employer life cover increases it to ₹20 lakh.

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm exec playwright install chromium
pnpm e2e
pnpm build
pnpm start
```

## Structure

- `src/lib/finance.ts` owns validation, demo data, funding gaps and scheduled cash flows.
- `src/lib/simulation.ts` creates isolated job scenarios and comparisons.
- `src/lib/cash-bridge.ts` estimates household cash shortfalls under assumed delays, partial payouts and optional investment access.
- `src/lib/agent.ts` handles guided Aira, and `src/app/api/aira` handles optional AI wording.
- `src/lib/policy.ts` extracts labeled policy text with page citations.
- `src/components` contains the client application and browser-backed workspace.
- `tests` contains Vitest and Playwright suites.

The frontend uses Next.js App Router, strict TypeScript, React, CSS, Lucide, Recharts, and React Flow. PDF.js reads local files and jsPDF creates downloads. Profile data stays in the browser unless a user explicitly exports or shares it.

## Calculation methodology

The simple model adds monthly commitments multiplied by their entered durations, net immediate liabilities after loan-cover offsets, and entered goals. Available protection combines accessible cash and investments with entered life cover. The gap is the positive remainder; any surplus is shown separately. The chart caps coverage at 100%, while the underlying ratio is uncapped. Unknown employer cover is excluded and labeled provisional.

The advanced model grows monthly commitments by inflation and discounts each scheduled value by the assumed return. Goals are inflated only if entered in today’s rupees and discounted at the goal date. The support timeline reserves immediate liabilities and then deducts each month’s commitments and scheduled goals in present-value terms. Cash-shortfall disclosure excludes pending insurance payouts. Entries that are already included in a loan or covered by a separate policy should not be entered twice.

## Household Cash Bridge

Open **Cash Bridge** from the dashboard. Enter savings your household could access immediately, pick a payout delay and share, and review the first shortfall and the largest amount needed before receipts. The figures estimate cash timing under selected assumptions. They are separate from the long-term protection gap. Cash receipts are modeled at month end, after payments. The downloadable CSV contains the selected payment and receipt schedule.

## Family readiness and pilot study

The Family Readiness Drill turns a profile into source-verification and household practice steps. Self-reported progress follows the profile in browser storage and resets when the profile changes. The private handoff omits names, contacts and policy identifiers. Users can explicitly attach a captured, labeled Cash Bridge scenario.

The facilitated pilot uses fictional scenarios and an opt-in before/after comprehension exercise. It records only anonymous counts in the open tab after a facilitator explicitly adds a completed session. Leaving or reloading the page clears the counts. See [the pilot protocol](PILOT.md) for suggested observation and reporting criteria.

## Deployment

Import the repository in Vercel, select Next.js and deploy. No environment variables are required for the guided demo. Set `OPENAI_API_KEY` and optionally `OPENAI_MODEL` for server-side AI. The opt-in request sends only an educational topic category. Financial numbers come from deterministic calculations. The guided assistant continues working when no provider is configured. Entered policy facts and the insurer’s actual contract determine which employer benefits apply. An overlap scenario uses only the larger known benefit until combined eligibility is verified.

For a static deployment, set `STATIC_EXPORT=1` and run `pnpm build`. Set `APP_BASE_PATH` to the site’s subdirectory if needed. Publish the `out` directory. Static hosting uses the guided assistant.

## Prototype limits

No authentication or database is configured. Hindi covers navigation and selected headings. Policy extraction is based on labeled text, requires review and does not include OCR. The optional AI integration selects an allowlisted educational follow-up. It cannot write financial figures or recommendation text. Production use would require broader localization, policy extraction validation, privacy and accessibility audits, and independently reviewed financial assumptions.
