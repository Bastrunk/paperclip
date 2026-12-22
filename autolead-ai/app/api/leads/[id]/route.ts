import { runAuditor } from "@/agents/auditor";
import { getState, isStoreLockError, updateState, withStoreLock } from "@/lib/store";
import type { LeadStatus } from "@/lib/types";

const statuses: LeadStatus[] = ["New", "Contacted", "Qualified", "Won", "Lost"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  let body: { status?: LeadStatus; wonValue?: number };
  try {
    body = await request.json() as { status?: LeadStatus; wonValue?: number };
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (body.status && !statuses.includes(body.status)) return Response.json({ error: "Choose a valid lead status." }, { status: 400 });
  if (body.wonValue !== undefined && (!Number.isFinite(body.wonValue) || body.wonValue < 0)) return Response.json({ error: "Won revenue must be a non-negative number." }, { status: 400 });
  if (!body.status && body.wonValue === undefined) return Response.json({ error: "Provide a status or won revenue update." }, { status: 400 });
  try {
    const lead = await updateState((state) => {
      const item = state.leads.find((candidate) => candidate.id === id);
      if (item && body.status) item.status = body.status;
      if (item && body.wonValue !== undefined) item.wonValue = body.wonValue;
      state.executiveSummary = runAuditor(state).summary;
      return item ?? null;
    });
    if (!lead) return Response.json({ error: "Lead not found." }, { status: 404 });
    let conversionDelivery: "sent" | "already_sent" | "not_configured" | "not_applicable" | "waiting_for_won_value" | "in_progress" | "failed" = "not_applicable";
    let conversionError: string | undefined;
    const conversionStatus = lead.status === "Qualified" || lead.status === "Won" && (lead.wonValue ?? 0) > 0 ? lead.status : null;
    if (lead.status === "Won" && (lead.wonValue ?? 0) <= 0) conversionDelivery = "waiting_for_won_value";
    if (conversionStatus) {
      const conversionUrl = process.env.CONVERSION_WEBHOOK_URL;
      const conversionSecret = process.env.CONVERSION_WEBHOOK_SECRET;
      if (conversionUrl && conversionSecret) {
        const conversionId = `${lead.id}:${conversionStatus.toLowerCase()}`;
        try {
          const delivered = await withStoreLock(`conversion-${lead.id}-${conversionStatus.toLowerCase()}`, async () => {
            const current = (await getState()).leads.find((candidate) => candidate.id === id);
            if (!current) return false;
            if (current.conversionEvents?.[conversionStatus]) return false;
            const response = await fetch(conversionUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${conversionSecret}`, "Idempotency-Key": conversionId },
              body: JSON.stringify({ event: conversionStatus === "Won" ? "lead.won" : "lead.qualified", conversionId, lead: current }),
              signal: AbortSignal.timeout(6000),
            });
            if (!response.ok) throw new Error(`Conversion webhook returned ${response.status}`);
            await updateState((state) => {
              const item = state.leads.find((candidate) => candidate.id === id);
              if (item) item.conversionEvents = { ...item.conversionEvents, [conversionStatus]: conversionId };
            });
            return true;
          });
          conversionDelivery = delivered ? "sent" : "already_sent";
        } catch (error) {
          if (isStoreLockError(error)) {
            conversionDelivery = "in_progress";
          } else {
            console.error("Lead conversion webhook failed:", error);
            conversionDelivery = "failed";
            conversionError = "Lead status was saved, but conversion delivery failed. Retry the conversion from lead details.";
          }
        }
      } else {
        conversionDelivery = "not_configured";
      }
    }
    const updated = (await getState()).leads.find((candidate) => candidate.id === id) ?? lead;
    return Response.json({ lead: updated, conversionDelivery, ...(conversionError ? { conversionError } : {}) });
  } catch (error) {
    console.error("Lead update failed:", error);
    return Response.json({ error: "Lead update failed." }, { status: 503 });
  }
}