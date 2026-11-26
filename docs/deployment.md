# Publish CampusFest to GitHub and Vercel

This guide applies to the portable Next.js edition. The original Sites deployment is independent and does not need to be changed.

## What is already implemented

- A standard Next.js App Router build, responsive workspace and shared reviewer login.
- Neon HTTP persistence for tasks, budgets, scenarios and source overlays, with atomic revision checks and an audit trail.
- An authenticated chatbot endpoint with current-data fallback, follow-up context, evidence and explicit task confirmation.
- A server-only Google Gemini integration using `gemini-3.5-flash-lite`, with read-only tools, validated structured answers and labelled fallback; key setup and live verification remain pending.
- GitHub Actions validation, `vercel.json`, `.env.example`, and a safe readiness endpoint.

Local PostgreSQL tests exercise the same SQL used by Neon, including actual database close/reopen persistence. They do not prove connectivity to a provisioned Neon database or a deployed Vercel function.

## 1. GitHub repository and source data

The user-created repository is **cparv3716-creator/campusfest-growth-center** on GitHub. At creation it was public; review that visibility before sharing any non-public files. Keep credentials and `.env.local` excluded. The original workbook is synthetic and included for reviewer verification.

The faithful `source-data.json` extraction is committed as `public/data/source-data.json.gz` to reduce source control transfer size. The standard `npm ci` postinstall script restores the identical JSON into `public/data/source-data.json` before a build or test. Do not change or deduplicate the original source records.

From an authenticated Git checkout, use the normal GitHub deployment workflow:

```sh
git remote add origin https://github.com/cparv3716-creator/campusfest-growth-center.git
git push -u origin HEAD:main
```

If `origin` already points to the correct repository, skip remote creation. Avoid force-pushing over changes made by others. The CI workflow installs from the lockfile, tests, builds and runs TypeScript checks.

## 2. Import into Vercel

Use the owner's **personal Hobby workspace** and import the GitHub repository as a new project. Vercel also calls personal workspaces "teams" in its account/API model. Authorizing the connected app to access that workspace does not select a paid plan. This personal assignment does not require Pro. Confirm the actual workspace and plan during import.

Use these project settings:

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Root directory | Repository root |
| Production branch | `main` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | Framework default |
| Node.js | 22.x |

Keep **Fluid Compute enabled** (the Vercel default). Its Hobby function limit supports the configured 120-second chat duration; without Fluid Compute, Hobby has a shorter limit. The adapter itself bounds model calls to 55 seconds in total. A successful build without runtime credentials does not mean the workspace is ready: the login page will show setup status, and `/api/health` will return 503.

## 3. Connect durable Postgres

Add the **Neon** integration from Vercel Marketplace to this project, or connect the owner's existing Neon project. Choose the intended database/branch and a region near the Vercel functions. Select an eligible free plan for this assignment and confirm its displayed limits before provisioning; do not activate a paid upgrade.

The integration supplies `DATABASE_URL`. Set it for the intended deployment environment. Use a separate branch/database for previews and development so testing resets cannot alter production state. No database file belongs in the repository or serverless filesystem.

The app creates its missing tables idempotently on first connection. To apply the same schema explicitly from a securely configured local environment:

```sh
npm ci
npm run db:migrate
```

The migration script reads an ignored `.env.local` if present. It creates `workspace_state`, `audit_events` and `request_limits`, preserves existing data, and never prints credentials. The initial festival document is inserted on the first authenticated workspace read. A production database user must have the required table permissions; first-time schema setup also needs CREATE permission.

## 4. Set private access variables

In Vercel project environment settings, configure:

| Variable | Requirement |
| --- | --- |
| `DATABASE_URL` | Valid Neon connection string for this environment |
| `APP_PASSWORD` | Private reviewer password, at least 12 characters |
| `SESSION_SECRET` | Random signing secret, at least 32 characters |
| `WORKSPACE_ID` | Optional; default `festival` |

Generate and store the access secrets using private tooling or a password manager. Never reuse the documented local preview password for hosting. All reviewers with the password share editing access. Rotating either access secret invalidates current sessions.

Do **not** set `CAMPUSFEST_LOCAL_PREVIEW` or `LOCAL_DATABASE_PATH` on Vercel. They are not production storage options and are deliberately rejected there.

Redeploy after runtime environment changes when Vercel requires it. No `NEXT_PUBLIC_*` secret is needed.

## 5. Verify deployment readiness

Open `https://YOUR-DEPLOYMENT/api/health`. Expected non-AI-ready application response:

```json
{
  "status": "ready",
  "checks": {
    "databaseConfigured": true,
    "databaseReady": true,
    "accessConfigured": true,
    "aiConfigured": false
  },
  "storage": "neon",
  "analyst": "calculated_data",
  "version": "1.0.0"
}
```

This endpoint calls the database, never the model. A 503 response identifies failed checks without exposing a password, key, connection string or raw provider error. Configuration presence alone is not enough: `databaseReady` must also be true.

In a private browser window:

1. Confirm `/` shows sign-in and unauthenticated `/api/state` returns 401.
2. Sign in using the privately shared reviewer password. Confirm the final historical snapshot is **2,050 unique external visitors**, **2,800 registrations** and **₹274,000 net spend**.
3. Select an earlier date and confirm later admissions and target updates remain excluded.
4. Save a task and a future campaign budget. Refresh, sign out, sign in again, and confirm both values remain.
5. Edit a supported source value. Confirm the dashboard and calculated-data assistant reflect that saved working-copy edit; the original workbook remains unchanged.
6. Open two tabs, edit from both, and confirm a stale save requests a refresh instead of replacing newer changes.
7. Request an analyst task proposal. Confirm it is absent from Tasks until **Confirm and create task** is used.
8. Confirm export works. Use the reset control only when the shared workspace's current edits are no longer needed.

## 6. Activate Google Gemini on the free tier

The owner has selected Gemini. The integration is implemented, but no credentialed model response has been verified for this delivery.

1. Sign in to [Google AI Studio's API keys page](https://aistudio.google.com/apikey) with the owner's Google account. Create or select a project under that account and create its Gemini API key. New AI Studio users may receive a default project and key after accepting Google's terms; existing projects may need to be imported or verified.
2. Confirm that the chosen project is eligible for the **free tier** and leave Cloud Billing disabled. The default `gemini-3.5-flash-lite` model has free input/output usage within Google's limits, according to the current model/pricing documentation. Actual quotas appear in AI Studio and can vary by project.
3. Put the key in Vercel's private server environment as `GEMINI_API_KEY`. Set `GEMINI_MODEL=gemini-3.5-flash-lite` or leave the model variable absent to use that default. Never use a `NEXT_PUBLIC_*` variable, paste the key into chat, or commit it. Redeploy after changing runtime configuration when required.
4. Sign in to the deployed app and test a real **AI response**: ask for a campaign comparison, inspect evidence, ask a follow-up, select an earlier historical snapshot, and request a task. Verify that the task appears only after **Confirm and create task**.

The app uses native Gemini REST with only its own read-only data/calculation tools. Google Search/Maps grounding and automatic provider fallbacks are disabled. It allows at most two tool rounds and eight read-only calls, with a 20-second request limit and a 55-second total model-call budget. Failed credentials, quota limits, timeouts or invalid output produce a visible **Calculated from records** fallback rather than an AI-labelled answer. A Google quota error does not by itself establish the account's billing plan.

After deployment, `aiConfigured: true` means a key is present. It does not certify project eligibility, quota, model access or a successful live tool roundtrip. The mocked provider tests cover API request/response handling and error cases but do not prove a live connection. Until the deployed checks succeed, describe the delivered mode as the integrated **calculated-data assistant**, with Gemini activation pending.

Official Gemini references: [model and pricing](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite), [API key setup](https://aistudio.google.com/docs/api-key), [rate limits](https://aistudio.google.com/docs/rate-limits), [function calling](https://aistudio.google.com/docs/function-calling), [structured output](https://aistudio.google.com/docs/structured-output).

## Local review without external services

```sh
npm ci
npm run dev:local
```

Open the printed URL and choose **Open local demo**. It issues the same signed session cookie used by the workspace; the endpoint returns 404 on Vercel, in production, or with a remote database. The alternative local-only password is `campusfest-local-only`, unless you supplied `APP_PASSWORD`. The runner disables the remote database and Gemini credential for its child process. It uses a real local PGlite PostgreSQL database under `.local/campusfest`, excluded from Git. This is for development/test review, not a hosting fallback. Production and Vercel refuse the local adapter.

## Official implementation references

- [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying)
- [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- [Next.js Proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [Vercel personal accounts and workspaces](https://vercel.com/docs/accounts)
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- [Vercel function duration and Fluid Compute](https://vercel.com/docs/functions/configuring-functions/duration)
- [Vercel Marketplace storage](https://vercel.com/docs/marketplace-storage)
- [Neon integration](https://vercel.com/marketplace/neon)
- [Neon HTTP driver and transactions](https://neon.com/docs/serverless/serverless-driver)
