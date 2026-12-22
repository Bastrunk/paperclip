import { withStoreLock, updateState } from "@/lib/store";
import type { CampaignPerformance, Platform, ReportingMetadata } from "@/lib/types";

export const dynamic = "force-dynamic";

const platforms: Platform[] = ["Google Search", "Meta", "Local Services"];
interface ReportPayload {
  source: "google_ads" | "meta";
  periodStart: string;
  periodEnd: string;
  campaigns: CampaignPerformance[];
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isReportPayload(value: unknown): value is ReportPayload {
  if (!value || typeof value !== "object") return false;
  const report = value as Partial<ReportPayload>;
  return (report.source === "google_ads" || report.source === "meta")
    && validDate(report.periodStart)
    && validDate(report.periodEnd)
    && report.periodStart <= report.periodEnd
    && Array.isArray(report.campaigns)
    && report.campaigns.length > 0
    && report.campaigns.length <= 200
    && report.campaigns.every((item) => item && typeof item.externalId === "string" && item.externalId.length > 0 && item.externalId.length <= 200
      && typeof item.campaign === "string" && item.campaign.trim().length > 0 && item.campaign.length <= 300
      && platforms.includes(item.platform)
      && (report.source === "meta" ? item.platform === "Meta" : item.platform !== "Meta")
      && typeof item.geo === "string" && item.geo.length <= 200
      && [item.spend, item.leads, item.revenue].every((number) => typeof number === "number" && Number.isFinite(number) && number >= 0));
}

export async function POST(request: Request) {
  const secret = process.env.REPORTING_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "REPORTING_WEBHOOK_SECRET is not configured." }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized reporting import." }, { status: 401 });
  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey || !/^[a-zA-Z0-9:_-]{1,150}$/.test(idempotencyKey)) return Response.json({ error: "A valid Idempotency-Key header is required." }, { status: 400 });
  if (Number(request.headers.get("content-length") ?? 0) > 250000) return Response.json({ error: "Reporting import is too large." }, { status: 413 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!isReportPayload(payload)) return Response.json({ error: "Reporting payload is invalid or exceeds supported limits." }, { status: 400 });

  try {
    const result = await withStoreLock("reporting-sync", async () => updateState((state) => {
      if (state.reporting.completedImportKeys.includes(idempotencyKey)) return { imported: false, duplicate: true, count: state.performance.length };
      const nextReporting: ReportingMetadata = {
        source: payload.source,
        importedAt: new Date().toISOString(),
        periodStart: payload.periodStart,
        periodEnd: payload.periodEnd,
        completedImportKeys: [...state.reporting.completedImportKeys, idempotencyKey].slice(-100),
      };
      state.performance = payload.campaigns.map((campaign) => ({ ...campaign, campaign: campaign.campaign.trim(), geo: campaign.geo.trim() }));
      state.reporting = nextReporting;
      const audit = state;
      return { imported: true, duplicate: false, count: payload.campaigns.length, periodStart: audit.reporting.periodStart, periodEnd: audit.reporting.periodEnd };
    }));
    return Response.json(result);
  } catch (error) {
    console.error("Reporting sync failed:", error);
    return Response.json({ error: "Reporting import could not be saved." }, { status: 503 });
  }
}