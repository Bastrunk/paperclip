import { qualifyLead, type IncomingLead } from "@/agents/qualifier";
import { consumeRateLimit, getState, updateState } from "@/lib/store";

function isIncomingLead(value: unknown): value is IncomingLead {
  if (!value || typeof value !== "object") return false;
  const lead = value as Partial<IncomingLead>;
  const textFields: (keyof IncomingLead)[] = ["name", "email", "phone", "projectType", "location", "source", "clickId", "gbraid", "wbraid", "utmSource", "utmMedium", "utmCampaign"];
  const validText = textFields.every((field) => lead[field] === undefined || (typeof lead[field] === "string" && lead[field]!.length <= 300));
  return validText
    && typeof lead.name === "string" && lead.name.trim().length > 0
    && typeof lead.projectType === "string" && lead.projectType.trim().length > 0
    && typeof lead.location === "string" && lead.location.trim().length > 0
    && typeof lead.squareFootage === "number" && Number.isFinite(lead.squareFootage) && lead.squareFootage > 0
    && (lead.clickSource === undefined || lead.clickSource === "google" || lead.clickSource === "meta")
    && Boolean(lead.email?.trim() || lead.phone?.trim());
}

export async function POST(request: Request) {
  const secret = process.env.LEAD_WEBHOOK_SECRET;
  const authorizedWebhook = Boolean(secret && (request.headers.get("authorization") === `Bearer ${secret}` || request.headers.get("x-webhook-secret") === secret));
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  let sameOrigin = false;
  try {
    sameOrigin = Boolean(origin && host && new URL(origin).host === host);
  } catch {
    sameOrigin = false;
  }
  if ((process.env.NODE_ENV === "production" || secret) && !authorizedWebhook && !sameOrigin) {
    return Response.json({ error: "Unauthorized webhook." }, { status: 401 });
  }
  if (Number(request.headers.get("content-length") ?? 0) > 16000) return Response.json({ error: "Lead request is too large." }, { status: 413 });
  const clientAddress = request.headers.get("x-real-ip")?.trim()
    ?? request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
    ?? "local";
  let payload: unknown;
  try {
    if (!await consumeRateLimit(`lead:${clientAddress}`, 5, 600)) return Response.json({ error: "Too many estimate requests. Please try again later." }, { status: 429 });
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (payload && typeof payload === "object" && typeof (payload as { website?: unknown }).website === "string" && (payload as { website: string }).website.trim()) {
    return Response.json({ accepted: true }, { status: 202 });
  }
  if (!isIncomingLead(payload)) return Response.json({ error: "Provide name, projectType, positive squareFootage, and location." }, { status: 400 });

  try {
    const state = await getState();
    const lead = qualifyLead(payload, state.settings.businessName);
    await updateState((state) => { state.leads.unshift(lead); });
    const followupUrl = process.env.FOLLOWUP_WEBHOOK_URL;
    if (followupUrl) {
      try {
        await fetch(followupUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "lead.followup_draft", lead }),
          signal: AbortSignal.timeout(6000),
        });
      } catch (error) {
        console.error("Follow-up draft webhook failed:", error);
      }
    }
    return Response.json({ lead }, { status: 201 });
  } catch (error) {
    console.error("Lead ingest failed:", error);
    return Response.json({ error: "Lead could not be saved." }, { status: 503 });
  }
}