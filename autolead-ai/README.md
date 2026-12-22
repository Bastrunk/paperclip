# AutoLead AI

An independently deployable Next.js site and command center for local-service advertising and lead operations. When importing this repository into Vercel, set **Root Directory** to `autolead-ai` and **Install Command** to `npm install`; the parent Paperclip pnpm workspace intentionally excludes this app.

Public website and offer pages:

- `/`
- `/services/commercial-floor-coatings`
- `/services/garage-floor-coatings`
- `/privacy`

Internal command center: `/command` (protected with deployment-level HTTP Basic Auth in production).

## Publish a Vercel preview

Push the branch containing `autolead-ai` to GitHub, then import that repository in Vercel. Set **Root Directory** to `autolead-ai`; Vercel will detect Next.js. Add the required production variables below before deploying, especially the dedicated Upstash KV URL/token and dashboard Basic Auth credentials. Vercel assigns a `*.vercel.app` preview URL; the marketing homepage is `/`, and the protected command center is `/command`. `VERCEL_URL` is used automatically for preview sitemap/robots URLs. Set `NEXT_PUBLIC_SITE_URL` to your custom HTTPS domain after connecting one.

Use the reference images as placeholders only. Replace them with the contractor's own licensed project photos before advertising. No ad spend is enabled by deployment.

## Local development

From the Paperclip repository root, enter the AutoLead app directory (do not run npm from the Paperclip root). Node.js 24 LTS and npm must be installed and available in your terminal:

```sh
cd autolead-ai
npm --version
npm install
npm run dev
```

The app runs at **http://localhost:3105**. The `dev` and `start` scripts both use port 3105 to match this URL. On Windows, if using the user-local Node runtime installed for this workspace, run this from the Paperclip repository root; it adds Node to the current PowerShell session and enters the app directory:

```powershell
$nodeDir = Join-Path $env:LOCALAPPDATA 'AutoLeadTools\node-v24.24.0-win-x64'
$env:Path = "$nodeDir;$env:Path"
Set-Location .\autolead-ai
npm install
npm run dev
```

If Node.js was installed system-wide, open a new terminal after installation and run the standard commands above. Keep the terminal running while using the local app; press `Ctrl+C` to stop it.

Without provider credentials, local development uses seeded RynTek Epoxy sample records and in-memory state. They are illustrative, not live business performance. Build with `npm run build`.

## Production setup

Configure these before deploying:

- `AUTOLEAD_WORKSPACE_ID`: unique, simple identifier for this single-business deployment.
- `KV_REST_API_URL` and `KV_REST_API_TOKEN`: dedicated Upstash KV credentials. Production fails closed without durable storage.
- `APP_AUTH_USERNAME` and `APP_AUTH_PASSWORD`: protect the internal dashboard and private APIs.
- `CRON_SECRET`: authenticate the daily Vercel cron.
- `LEAD_WEBHOOK_SECRET`: authenticate cross-origin lead webhook submissions.
- `BUSINESS_PHONE`: real business number in E.164 form; header/hero call links are omitted if it is unset.
- `BUSINESS_GOOGLE_REVIEW_URL`: optional HTTPS Google Business Profile/review link; the site shows it without inventing reviews.
- `NEXT_PUBLIC_SITE_URL`: canonical production base URL for sitemap and robots metadata.

Use a separate Vercel project and separate KV database/credentials for each client. The settings dropdown changes the sample business profile; it is **not** multi-tenant isolation or a production account switcher. This starter has no individual-user authentication, roles, or audit trail, so Basic Auth protects the entire internal workspace as one shared business account.

The scheduled `/api/cron/run-agents` runs daily at 13:00 UTC. Manual and daily runs use idempotency keys and a distributed Upstash lock; duplicate keys are ignored and overlapping runs return `409`. Ads stay paused, and approval does not publish or enable spend. State changes to `Qualified` or `Won` calculate outcomes from CRM records; enter the actual job revenue for a won lead to update closed-won ROAS.

## Lead capture and measurement

The estimate forms submit to `/api/leads/ingest` and retain `gclid`, `gbraid`, `wbraid`, `fbclid`, and UTM attribution with the lead. They include a honeypot and rate limit. The public pages offer `tel:` and `sms:` links to RynTek at **(210) 842-2071**; texting opens the visitor's messaging app and does not automatically send a text. The Instagram profile is [@ryntekepoxy](https://www.instagram.com/ryntekepoxy/). Configure `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GOOGLE_ADS_LEAD_SEND_TO`, `NEXT_PUBLIC_GOOGLE_ADS_CALL_CLICK_SEND_TO`, and/or `NEXT_PUBLIC_META_PIXEL_ID` to enable browser tags. Tags load only after analytics consent; visitors can reopen privacy choices on service pages. Form submissions, phone-link clicks, and text-link clicks emit separate events. A click is not proof of an answered or qualified call/text; true outcomes require a call-tracking provider or CRM. Confirm the phone number and correct Google Ads conversion destinations in Vercel settings before running ads.

To accept qualified/won outcomes in a CRM or conversion gateway, configure `CONVERSION_WEBHOOK_URL` and `CONVERSION_WEBHOOK_SECRET`. Status events include an idempotency key and stored ad-click identifiers. Failed deliveries are reported distinctly and can be retried from the lead pipeline. Without the conversion webhook, CRM statuses and won revenue are still recorded in AutoLead, but are not sent to Google or Meta.

## Ad reporting bridge

The app intentionally does not request Google/Meta OAuth scopes or directly access ad accounts. An authorized reporting job can normalize read-only campaign results and send them to `/api/reporting/sync`. Configure `REPORTING_WEBHOOK_SECRET`; requests require a bearer token and an `Idempotency-Key`.

```json
{
	"source": "google_ads",
	"periodStart": "2026-11-22",
	"periodEnd": "2026-12-21",
	"campaigns": [
		{
			"externalId": "campaign-123",
			"campaign": "Commercial Floor Systems | San Antonio",
			"platform": "Google Search",
			"geo": "San Antonio, TX",
			"spend": 840.25,
			"leads": 4,
			"revenue": 0
		}
	]
}
```

Allowed platforms are `Google Search` or `Local Services` for `google_ads`, and `Meta` for `meta`. An import replaces the current reporting snapshot; it does not create, publish, approve, or change budgets on campaigns. The dashboard's qualified CPL and closed-won ROAS come from CRM outcome statuses and entered won-job revenue, not the import's raw lead count.

## Remaining integration boundaries

Scout recommendations are sample signals, not live keyword research. Google/Meta account OAuth, LSA account import, ad publishing, negative-keyword application, Twilio SMS delivery, and Resend email delivery are not implemented. Follow-up text/email remains a draft. Confirm service claims, consent language, account permissions, retention policy, and reporting reconciliation before using this starter with real customers or ad spend.