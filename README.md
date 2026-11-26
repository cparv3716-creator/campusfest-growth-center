# CampusFest Growth Center

**RISA Labs Growth APM assignment · Challenge A · Prem R**

CampusFest Growth Center connects attendee analysis to a practical growth plan. Reviewers can replay the supplied dataset, compare campaigns, edit a working copy, model a future festival, and turn an investigation into an owned task. The outcome is **unique external visitors with verified admission**, rather than registrations or repeated gate scans.

## Portable GitHub and Vercel edition

This repository is a standard **Next.js 16 App Router** application for Vercel, with **Neon Postgres** persistence and a signed shared-reviewer session. It is based on published source commit `f440e109c472645342f7ba94136d42f324407056`. The original Sites deployment and checkout are independent; this edition does not depend on Cloudflare D1, Vinext, ChatGPT sign-in headers, or Sites hosting.

**Local verification:** the automated suite covers deterministic analytics, PostgreSQL persistence, access controls and mocked Gemini requests; the Next.js production build and TypeScript checks pass. The original workbook, source JSON, analytics engine, query engine and deterministic assistant remain unchanged. The generative provider is now Google Gemini. A live Neon connection, deployed Vercel login/persistence round trip and credentialed Gemini response still require verification.

The local browser walkthrough also verified sign-in, the 2,050-visitor baseline, the 2,500/3,000 scenario cases, the 13 April versus 20 April spend totals, and an analyst task proposal that persisted after confirmation and reload. Responses in that walkthrough used the explicitly labelled calculated-data mode.

### Open a local review immediately

Use Node.js 22, then run:

```sh
npm ci
npm run dev:local
```

Open the printed local URL and choose **Open local demo**. That action creates a real signed reviewer session and is unavailable in production or when a remote database is selected. The explicitly local-only reviewer password is **`campusfest-local-only`**, unless you supplied `APP_PASSWORD`. This command stores local test state in `.local/campusfest`, signs local sessions with a fresh secret, and deliberately blanks the remote database and Gemini credential environment variables. Local saved edits survive refresh and restart; a restart can require signing in again. The local adapter is rejected in production and on Vercel. Never use this documented test password for a hosted deployment.

For the production setup, follow **[GitHub and Vercel deployment](docs/deployment.md)**. The GitHub repository is `cparv3716-creator/campusfest-growth-center`. It was created public; switch its visibility to private in GitHub settings if the submission should not be publicly visible.

## Submission and current status

The accompanying strategy PDF contains **exactly three slides**: (1) goal, city evidence and attendance math; (2) five ranked strategies, resources and contributions; (3) decision thresholds and the evidence-to-action workflow. An editable PowerPoint is supplied separately.

**Submission files:** [Strategy PDF](docs/submission/risa_growth_strategy.pdf) · [Editable PowerPoint](docs/submission/risa_growth_strategy.pptx). The deck was rebuilt using the supplied BlueStone presentation as a structural and visual reference. The PowerPoint includes full assumptions, source citations and calculation notes.

Read the [strategy notes](public/docs/strategy-notes.md) and [structured planning model](public/data/strategy-plan.json) for the complete rationale. Hosted copies use `/docs/strategy-notes.md` and `/data/strategy-plan.json`. The [original workbook](public/data/original-attendee-dataset.xlsx) and faithful JSON extraction (committed compressed as `public/data/source-data.json.gz`, then restored verbatim to `public/data/source-data.json` during `npm ci`) remain available.

**The chatbot UI, follow-up conversation, current-data queries and confirmed task creation are integrated. Google Gemini is implemented but not activated or live-verified in the current configuration.** Without a server-side `GEMINI_API_KEY`, the analyst uses the deterministic calculation and query assistant; responses say **Calculated from records**. A validated Gemini response is labelled **AI response**. A configured key is not proof that tools, follow-ups and provider responses have passed live verification.

## History and the proposed event

The workbook describes **fictional CampusFest on 12–13 April 2025**. Its synthetic history covers 15 January–20 April 2025 in `Asia/Kolkata`. The date selector replays that history; it does not move original records into the future.

The separate planning scenario proposes **13–14 February 2027 in Chennai**, with a **45-day campaign from 30 December 2026 to 12 February 2027** and a **₹300,000 marketing ceiling**. Dates, location, staffing, venue limits and performance improvements are assumptions. No venue or institutional partnership has been booked.

Chennai offers a concrete outreach starting point: the [district government directory][1] lists local colleges, while [IIT Madras][2] and an [official Saarang release][3] demonstrate a student festival and intercollege competition context. They do not establish access, audience size or endorsement of this project.

## Reviewer walkthrough

1. **Overview:** select 20 April 2025 and reconcile the baseline below. Change to 13 April: spend becomes ₹276,500 because later credits were not yet posted. A pre-event snapshot must not expose later outcomes.
2. **Campaigns:** compare observed results with separate future allocations. Edit a future budget or owner, save and refresh. The allocation changes; the original marketing ledger does not. Overspending the planning ceiling produces a warning.
3. **Scenario Lab:** change one conversion assumption and save. Inspect the attendance forecast and capacity warning. These are conditional calculations, not a fitted prediction model.
4. **Data Explorer:** edit a supported non-identifier field. Refresh Overview and ask the analyst again; both use the saved working copy. Export before resetting changes you want to retain.
5. **AI Analyst:** ask “Which campaign is most efficient?”, then “Where are we losing potential attendees?” Inspect evidence. Request an investigation task and use **Confirm and create task**. A conversational suggestion alone creates nothing.
6. **Tasks:** verify the owner, deadline and campaign, change status, and refresh. **Reset working copy** requires confirmation and restores initial planning settings, tasks and source overlays.

This is one shared festival workspace. Coordinate edits with other reviewers; a reset affects their working copy too.

## Baseline and calculation rules

These 20 April results are asserted in the [analytics tests](tests/analytics.test.mjs) against the supplied source:

| Historical measure | Result |
| --- | ---: |
| Identified external people, including eventual walk-ins | 3,625 |
| Campaign-attributed identified people | 3,500 |
| Distinct external registrants | 2,800 |
| Latest confirmed external registrants | 2,500 |
| Registered attendees | 1,925 |
| Unregistered walk-ins | 125 |
| Unique verified external visitors | **2,050** |
| Revised visitor target | 2,200 |
| Net marketing spend / revised budget | ₹274,000 / ₹300,000 |
| Registered attendance rate | 68.75% |

The [analytics engine](src/analytics.mjs) applies these rules:

- A selected date means **end of day in IST**. Naive Excel timestamps use the declared timezone. Only records and target versions effective by that cutoff contribute.
- Exact duplicate stable IDs count once. Conflicting copies are excluded and disclosed. People are distinguished by `person_id`, not their names.
- Registrations count distinct external people. Latest eligible history determines confirmation separately; status updates are not new registrations. Reconfirmation is supported.
- Attendance requires `admitted` and `verified`. Staff, internal and test records are excluded. Visits on both days count as one event-wide visitor. Walk-ins remain separate from registered attendance conversion.
- Spend is posted debits less credits on their posting dates. The ₹2,500 credited after event close cannot reduce 13 April spend.
- Attribution follows recorded source relationships; conversion uses matched cohorts and inconsistent attribution is disclosed. Attribution is not causal evidence.
- Missing tables, invalid amounts and undefined divisions produce unavailable measures, not invented zeros. An available empty table can legitimately produce zero.
- Summed platform reach, impressions, clicks and form starts have unknown overlap. They are not a globally unique person-level funnel.

Blended cost per visitor is ₹274,000 / 2,050 = **₹133.66**; cost per registered attendee is ₹274,000 / 1,925 = **₹142.34**. These historical averages do not establish the cost of acquiring additional visitors.

## Growth strategy and budget

The base seeks **2,500 unique external visitors**, approximately 22% above history. **3,000** is conditional stretch, approximately 46% above history. Neither is guaranteed.

| Rank / allocation | Base budget | Additional base attendees versus history |
| --- | ---: | ---: |
| 1. College partnerships | ₹75,000 | +365 |
| 2. Student referrals | ₹50,000 | +275 |
| 3. Campus ambassadors | ₹65,000 | +160 |
| 4. Registration completion | ₹20,000 | +70 |
| 5. Attendance activation | ₹40,000 | +120 |
| Organic search maintenance | ₹14,000 | Held at baseline |
| Community group maintenance | ₹16,000 | Held at baseline |
| Uncommitted reserve | ₹20,000 | Released after gates |
| **Total ceiling** | **₹300,000** | |

Rank uses additional attendees × judgmental confidence ÷ committed budget, with operational dependencies considered. This is a heuristic, not causal ROI. Historical partnerships, referrals and ambassadors merit investigation: observed cost per attendee was ₹80.52, ₹69.09 and ₹107.69. Paid social and creators used ₹152,000 for 515 attributed attendees; their future allocation starts at zero, subject to new evidence.

The contribution bridge accounts for that loss:

**2,050 + 365 + 275 + 160 + 70 + 120 − 515 − 25 = 2,500.**

The last subtraction reduces walk-ins from 125 to 100. Each person has one acquisition owner. Completion adds incremental registrations within those sources; activation adds attendance among existing registrants. These interventions are credited separately, then included once in final channel totals. The headline registration and attendance rates already include them; adding their contributions again would double-count visitors.

Base math: **4,000 identified prospects × 80% registration × 75% attendance + 100 walk-ins = 2,500**. The detailed ledger has 3,100 initial registrations plus 100 recovered; 2,210 direct attendees plus 70 from recovery and 120 from activation. Stretch: **4,500 × 80% × 80% + 120 = 3,000**, releasing ₹10,000 of reserve each to partnerships and referrals after their gates pass.

Assumed resources are 20 campus clusters, 20 ambassadors at three hours weekly, and five core organizers sharing 40 hours weekly. Estimated unique reach of 16,000–18,000 is unvalidated. The planning ceilings are 3,200 unique external visitors across the event and 2,200 unique external visitors per day. These describe actual attendance, not a cumulative issued-pass cap or a count of repeated gate scans. They require venue validation. Date-specific confirmations, waitlists and admission controls must enforce the approved limits; a registration does not guarantee entry. Venue, production and security costs are outside this marketing budget.

After removing Paid Social and Creator Partners, the retained channels account for 2,050 historical identified prospects. The base requires 4,000, or **95.1% growth in that retained prospect base**. Campus access and throughput must support that increase.

### Five tests: scale, change or stop

Pilot amounts are spending caps. One hundred valid registrations is the minimum review sample, not a delivery target. Projected CPA equals cash spent plus unpaid commitments plus expected unpaid reward liability, counting each cost once, divided by valid unique registrations times assumed attendance. Using the full pilot caps requires at least **182 partnership, 127 referral and 210 ambassador registrations** to meet the respective scale gates.

**1. Partnerships — college lead, D−45 to D−7.** Pilot cap ₹15,000 with eight clubs across four campuses. Review after 14 days and at least 100 valid registrations; scale only if four clubs each deliver 20 registrations, confirmation is at least 80%, and projected direct CPA is at most ₹110. If fewer than half the clubs activate, revise the captain-led programme. Stop incentives for clubs below five registrations in 14 days; freeze expansion above ₹150 CPA.

**2. Referrals — referral lead, D−35 to D−1.** Pilot cap ₹10,000 with 300 eligible referrers; assess after seven days and at least 100 valid registrations. Scale with at least 75% completion, under 2% duplicate/fraud rate and projected CPA at most ₹105. Revise the invite or form below 60% completion. Stop a source above 5% fraud or expansion above ₹140 CPA. Reward only verified, eligible new attendance.

**3. Ambassadors — campus lead, D−45 to D−3.** Pilot cap ₹15,000 with ten representatives; review after 14 days and at least 100 valid registrations. Scale when 80% are active, median productivity reaches ten registrations per active representative weekly, and projected CPA is at most ₹130. Coach inactive representatives before adding headcount. Stop after two zero-output weeks or freeze expansion above ₹170 CPA.

**4. Completion — conversion lead, D−30 to D−5.** Pilot cap ₹5,000 with random assignment and a 20% holdout. Require at least 100 control and 400 treatment observations. Scale with at least ten percentage points of completion lift, an uncertainty interval excluding zero, projected incremental registrations supporting +100 base or +150 stretch, and cost per incremental registration at most ₹200. The three targeted channels leave residual pools of 810/960 before contact-eligibility checks; treating 80% requires at least **15.43/19.53 percentage points** of lift to support those contributions. A rolling experiment must instead document its eligible pool at enrollment. Fix the failing form step if starts rise without completions. Stop for a five-point decline or any opt-out contact violation.

**5. Activation — attendance lead, D−14 through event close.** Pilot cap ₹10,000; retain a 20% control receiving essential information. At least 200 control and 800 treatment observations, with a ten-point arrival-plan improvement, permit controlled expansion. Arrival plans remain a proxy. The +120/+160 attendance assumptions require **4.6875/5.5556 percentage points** of treatment lift if all 3,200/3,600 registrants are eligible; exclusions require a larger lift. Keep the holdout through verified attendance. Revise timing/travel guidance if plans lag; redirect bookings at 90% of the daily unique-visitor ceiling. Stop extra reminders above 3% opt-outs or pause admissions for a capacity breach.

Review every 48 hours. Require 1,600 registrations at D−21 and 2,800 at D−7, otherwise lower the forecast and revisit allocations. At the historical 68.75% show-up rate, the base falls to **2,300** visitors. The [full strategy](public/docs/strategy-notes.md) includes the experiment math, eligibility limits, dynamic reforecast formulas and complete source-level ledger.

## Architecture and persistence

| Layer | Responsibility |
| --- | --- |
| `app/page.tsx`, `app/globals.css` | Responsive analytics workspace, editing forms, scenarios and analyst |
| `app/login/`, `proxy.ts`, `src/access.mjs` | Shared reviewer sign-in, signed expiring cookies and fail-closed access |
| `src/analytics.mjs`, `src/queries.mjs` | Unchanged date-aware calculations, validated queries and exact arithmetic |
| `src/data-assistant.mjs` | Unchanged deterministic answers and task proposals |
| `app/api/` | Validated state, campaign, record, scenario, task, export and reset operations |
| `src/persistence.mjs` | Parameterized PostgreSQL schema, compare-and-swap updates and atomic audit writes |
| `lib/server/database.ts` | Neon HTTP adapter; explicitly isolated local PostgreSQL test adapter |
| `src/gemini-assistant.mjs` | Native Gemini REST adapter, bounded read-only tools, validated answers and explicit fallback |
| `src/gemini-config.mjs`, `lib/server/runtime-env.ts` | Safe provider metadata and server-only credentials; local QA disables live model calls |

Neon stores the shared `workspace_state` document as JSONB with a revision and update timestamp. Record changes remain overlays keyed to stable source IDs. Campaign settings, initiatives, tasks and scenarios persist in the same document. The original JSON and workbook remain unchanged.

Each write must present the revision it reviewed. An atomic PostgreSQL statement updates only that revision and inserts its audit event; a conflicting writer receives **409**, and an audit insertion failure rolls back the edit. Reloading or deploying a new function instance reads the durable database rather than a process cache. Export returns current effective records and planning state; a confirmed reset restores the initial working state without modifying the original source.

The schema is idempotently initialized on first connection. For an explicit setup step, run `npm run db:migrate` with `DATABASE_URL` configured privately. This creates missing tables and never resets existing workspace data. Production has **no filesystem or in-memory storage fallback**. PGlite is a development/test adapter only and cannot be selected by a Vercel or production runtime.

This remains one shared assignment-sized workspace. The password admits a reviewer to shared read/write access; it is not per-person authorization, a multi-tenant system, or an independent audit identity for every reviewer. Keep the repository private and share the hosted password only with the intended audience. Preview deployments should use a separate Neon branch or database.

## Analyst implementation and activation

The authenticated server route calls the **Google Gemini API** when `GEMINI_API_KEY` is present. `GEMINI_MODEL` defaults to **`gemini-3.5-flash-lite`**, a stable model with function calling, structured output and a free tier in Google's documentation checked on 26 November 2026. Read-only tools provide current snapshots, campaign detail, validated record queries and exact arithmetic. A request cannot query later than its selected historical date. Structured answers contain content, evidence and an optional task proposal; the model cannot directly write records or tasks.

The **Confirm and create task** control calls the authenticated, revision-checked task API. Follow-ups receive the conversation context and current saved data. Changing the historical snapshot clears the conversation. Model failures return a visible fallback notice or an error; they must not appear as successful AI reasoning. Chat history remains browser-session state.

The native REST adapter preserves Gemini tool-call signatures and validates the final JSON before returning an AI-labelled answer. It allows at most two tool rounds and eight read-only tool calls, with a 20-second request limit and a 55-second total model-call budget. Quota errors, rejected credentials, timeouts and invalid replies return the labelled calculated-data assistant with a visible explanation. There is no automatic switch to another AI provider. No Google Search, Maps or paid grounding tool is enabled.

**Current activation state:** the owner selected Gemini's free tier; account key creation and a live model test remain pending. Create the key in [Google AI Studio](https://aistudio.google.com/apikey), confirm the chosen project is on its free tier, and leave Cloud Billing disabled for this setup. Store `GEMINI_API_KEY` only in private server configuration. Never use `NEXT_PUBLIC_*`, source code, chat or browser storage for credentials. After configuration, verify an actual AI-labelled answer, evidence, date limits, a follow-up and a task proposal that saves only after confirmation. Free usage is subject to Google's project eligibility and quota limits; consult the project's AI Studio usage page for its allowance.

## Required runtime configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes on Vercel | Neon Postgres connection string, supplied by the connected storage integration |
| `APP_PASSWORD` | Yes | Private reviewer password, at least 12 characters; never use the documented local preview password |
| `SESSION_SECRET` | Yes | Random signing secret of at least 32 characters; rotating it or the reviewer password revokes existing sessions |
| `WORKSPACE_ID` | Optional | Defaults to `festival`; use separate databases/branches for deployment isolation |
| `GEMINI_API_KEY` | Optional, for generative AI | Server-side Google AI Studio credential; absent means the explicit calculated-data mode remains available |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite`; validate model and free-tier access when activating AI |

`.env.example` contains variable names and empty credential fields. Real local values belong only in the ignored `.env.local`; hosted values belong in Vercel's private environment settings. No public environment variables are needed.

### Readiness without exposing credentials

`GET /api/health` is public and returns only configuration/readiness booleans, storage mode and an analyst-mode label. It never returns secret values, connection strings or raw connection errors, and it never calls Gemini. It returns **200** when database and access checks pass, otherwise **503**. AI is optional for application readiness; `aiConfigured: true` means presence, not a verified provider response.

Before sharing a hosted URL, verify:

- Database is configured and ready; access is configured.
- Unauthenticated workspace API calls return 401 and the dashboard redirects to sign-in.
- A valid sign-in sets an HttpOnly session; HTTPS deployments use Secure cookies.
- A saved task, campaign budget and record edit remain after refresh and a new browser session.
- Stale writes receive 409; cross-origin browser writes are rejected.
- The original source download still reconciles to the expected history.
- Chatbot mode reflects actual activation, and only confirmed proposals create tasks.

## Commands and verification

```sh
npm ci
npm test
npm run build
npm run typecheck
```

`npm run check` runs all three checks. CI runs the same validation on Node.js 22 without service credentials. The tests include historical reconciliation, deduplication, IST cutoffs, target/status changes, unknown ratios, query limits, fallback/task-confirmation semantics, real PostgreSQL CAS and audit rollback, database close/reopen persistence, session expiry, secret rotation and local-storage rejection in production. Mocked Gemini tests cover tool roundtrips, historical cutoffs, rejected writes, structured replies, quota/access failures, malformed output, timeouts and the requirement for task confirmation. They make no live model calls.

For an existing privately configured Neon database:

```sh
npm run db:migrate
npm run dev
```

For a production Node.js process, run `npm run build` followed by `npm start`. On Vercel, the framework preset and `vercel.json` provide the normal build and function setup; a custom server and generated Worker are not required. Builds do not need a database or API key. With missing runtime configuration, the app remains closed and shows setup status.

No live Neon integration, hosted cookie/origin behavior, Vercel deployment, or credentialed Gemini response is claimed solely from local tests. Confirm these in the target environment after setup.

The data cannot establish reasons for nonattendance, channel incrementality, city-wide demand, ticket revenue or profit. No recorded opt-out is not proof of permission to contact; real outreach needs independent eligibility and suppression. Forecast lift and venue limits require pilots. The app executes no outreach, payments or bookings.

### Implementation references

- [Gemini model and free-tier pricing](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite)
- [Google AI Studio key setup](https://aistudio.google.com/docs/api-key)
- [Gemini function calling](https://aistudio.google.com/docs/function-calling)
- [Gemini structured output](https://aistudio.google.com/docs/structured-output)
- [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying)
- [Next.js server environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- [Vercel Marketplace storage](https://vercel.com/docs/marketplace-storage)
- [Neon serverless HTTP driver](https://neon.com/docs/serverless/serverless-driver)

### Research sources

[1]: https://chennai.nic.in/public-utility-category/colleges/
[2]: https://www.iitm.ac.in/campus-life/campus-festivals
[3]: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2211817&lang=1&reg=6

- [Chennai District: Colleges/Universities][1] — institutional starting list.
- [IIT Madras: Campus Festivals][2] — student festival context.
- [PIB: Saarang 2026 announcement][3] — intercollege participation context.

Sources accessed 26 November 2026. Published festival footfall is not used as this project's unique audience or achievable attendance.

