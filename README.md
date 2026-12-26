# LifeBackup

[Open the live app](https://arijai2007.github.io/lifebackup/) · [View the presentation](https://arijai2007.github.io/lifebackup/presentation/) · [Run the facilitated pilot](https://arijai2007.github.io/lifebackup/pilot/)

LifeBackup helps first-time earners and their households understand what happens to their finances when work, responsibilities or life cover change. It starts with a profile of commitments and resources, lets users test a hypothetical change, and turns the results into a plan a trusted person can use.

LifeBackup is an independent student prototype for SBI Life IdeationX 3.0. The estimates are educational. Policy terms, claim eligibility and actual access to household funds need to be checked with the relevant organization.

## Try the demo

1. Choose **Try live demo** to load Aarav’s fictional profile. No account or API key is required.
2. Open **Life Switch** and test a job change. In the preset, Aarav’s monthly salary rises from ₹50,000 to ₹70,000. His estimated protection gap rises from ₹10 lakh to ₹20 lakh because the previous employer’s life cover ends without replacement.
3. Open **Cash Bridge** and select the confirmed profile or the active hypothetical scenario. On the confirmed profile, the default month-three payout assumption produces a peak near-term cash shortfall of ₹2.45 lakh. The long-term gap remains ₹10 lakh.
4. Take the estimate to **Family Drill**. Check what a trusted person can access, where documents are kept, and which dates or benefits still need verification. Download the handoff when ready.

## User flowchart

```mermaid
flowchart TD
    START["Open LifeBackup"] --> CHOICE{"How do you want to start?"}
    CHOICE -->|"Explore"| DEMO["Load a fictional profile"]
    CHOICE -->|"Use your own inputs"| PROFILE["Enter and confirm finances"]
    DEMO --> DASH["Dashboard and responsibility map"]
    PROFILE --> DASH
    DASH --> SWITCH["Life Switch: test a hypothetical change"]
    DASH --> BRIDGE["Cash Bridge: test cash access and payout timing"]
    SWITCH --> BRIDGE
    SWITCH --> APPLY{"Apply the scenario to your profile?"}
    APPLY -->|"Explicit confirmation"| DASH
    BRIDGE --> DRILL["Family Drill: check sources and rehearse first actions"]
    DRILL --> EXPORT["Download a private household handoff"]
    DASH --> POLICY["Policy Decoder: review a local PDF"]
    POLICY -->|"User verifies and replaces personal cover"| DASH
```

## What each tool does

| Tool | What you can do |
| --- | --- |
| **Dashboard and Responsibility Map** | Review obligations, family support, financial goals, accessible resources and estimated life cover. |
| **Life Switch** | Compare job changes and other hypothetical events. Adjust coverage dates and see whether a transition creates a period without cover. Scenarios stay separate until you explicitly apply them. |
| **Household Cash Bridge** | Test bill timing, access to savings and investments, and delayed, partial or absent payouts. Review the first shortfall, peak cash needed and a downloadable monthly schedule. |
| **Policy Decoder** | Read a policy PDF locally, inspect extracted text and manually verify the aggregate personal death benefit before updating the profile. |
| **Family Backup Card and Family Drill** | Prepare a private card, practice finding documents with a trusted person, and export verified checks and open actions. Include a labeled Cash Bridge estimate only if selected. |
| **Aira** | Get guided education about an estimate or scenario. Financial figures come from the calculation engine. |
| **Facilitated pilot** | Use fictional cases to assess comprehension and a participant’s ability to name a verification step. The facilitator can export anonymous totals from the current tab. See the [pilot protocol](PILOT.md). |

## How the estimates work

- **Long-term protection gap** equals the positive difference between estimated responsibilities and available protection. Responsibilities include entered support, net obligations and goals. Resources include accessible savings, eligible investments and entered life cover. Unknown employer cover is excluded and labeled provisional.
- **Advanced mode** applies entered inflation and discounts scheduled payments and goals to present value. The dashboard caps the displayed coverage bar at 100% while retaining the underlying coverage ratio.
- **Cash Bridge** works in payment-date rupees. It schedules expenses before receipts in the same month and reports the largest running cash shortfall. Payout dates and shares are assumptions. The schedule does not predict a claim outcome.
- **Employer overlap** uses the larger known benefit until combined eligibility is verified. Linked loan payments are excluded from ongoing support only when full repayment is reflected in the model.

## Technical workflow

The app uses Next.js App Router, React, strict TypeScript, Recharts and React Flow. Profile data and drill progress stay in the browser. Session storage is the default and persistent browser storage requires opt-in. PDF.js reads the policy locally and jsPDF creates downloadable cards. The guided assistant runs without external AI.

| Path | Responsibility |
| --- | --- |
| [`src/lib/finance.ts`](src/lib/finance.ts) | Profile validation, demo profiles, protection gap and payment schedules |
| [`src/lib/simulation.ts`](src/lib/simulation.ts) | Scenario isolation and employer cover transitions |
| [`src/lib/cash-bridge.ts`](src/lib/cash-bridge.ts) | Household cash flow and modeled liquidity shortfalls |
| [`src/lib/readiness.ts`](src/lib/readiness.ts) and [`src/lib/pilot.ts`](src/lib/pilot.ts) | Handoff checks, comprehension questions and aggregate pilot export |
| [`src/lib/policy.ts`](src/lib/policy.ts) and [`src/lib/agent.ts`](src/lib/agent.ts) | Local policy text extraction and guided educational responses |
| [`src/components`](src/components) and [`tests`](tests) | Browser UI, workspace state and automated tests |

## Development workflow

Use Node.js 24 to match CI and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Before pushing changes, run:

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm exec playwright install chromium
pnpm e2e
pnpm build
```

Vitest covers calculation and feature logic. Playwright exercises desktop and mobile journeys, including presentation mode without external AI. Use `pnpm start` after a standard build to preview the production server.

## Deployment workflow

The published app uses GitHub Pages. The [release workflow](.github/workflows/pages.yml) runs when code is pushed to `main` or when manually dispatched.

```mermaid
flowchart LR
    PUSH["Push to main or dispatch workflow"] --> INSTALL["Install pinned dependencies"]
    INSTALL --> TEST["Run Vitest"]
    TEST --> BUILD["Export Next.js with the repository base path"]
    BUILD --> ARTIFACT["Upload the out directory"]
    ARTIFACT --> PAGES["Deploy to GitHub Pages"]
```

For a local preview of the Pages export, set `STATIC_EXPORT=1` and `APP_BASE_PATH=/lifebackup`, then run `pnpm build`. The build writes the site to `out`. Serve that directory under the configured base path.

For a server deployment such as Vercel, use the default Next.js build without the static export variables. You can optionally set `OPENAI_API_KEY` and `OPENAI_MODEL` on the server. With consent, Aira sends only an educational topic category and uses the response to select an allowlisted note. The optional provider does not supply financial figures.

## Prototype limits

The prototype has no server-side accounts or database. Hindi coverage is partial, and scanned policies require manual entry. The pilot provides measurement tools, with participant outcomes still to be collected. Production use would require policy extraction testing, independently reviewed financial assumptions, and privacy and accessibility audits.
