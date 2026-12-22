import { getState, updateState } from "@/lib/store";
import type { TenantSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getState();
    return Response.json({
      settings: state.settings,
      integrations: {
        adspirer: Boolean(process.env.ADSPIRER_WEBHOOK_URL),
        ai: Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
        twilio: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER),
        resend: Boolean(process.env.RESEND_API_KEY),
        upstash: Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN),
        reporting: Boolean(process.env.REPORTING_WEBHOOK_SECRET),
        conversions: Boolean(process.env.CONVERSION_WEBHOOK_URL && process.env.CONVERSION_WEBHOOK_SECRET),
      },
    });
  } catch (error) {
    console.error("Settings load failed:", error);
    return Response.json({ error: "Settings are unavailable." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const payload = await request.json() as Partial<TenantSettings>;
  const allowed: (keyof TenantSettings)[] = ["businessName", "industry", "serviceArea", "webhookUrl", "monthlyAdBudget", "leadNotificationEmail"];
  if (payload.monthlyAdBudget !== undefined && (!Number.isFinite(payload.monthlyAdBudget) || payload.monthlyAdBudget < 0)) {
    return Response.json({ error: "Monthly budget must be a non-negative number." }, { status: 400 });
  }
  try {
    const settings = await updateState((state) => {
      for (const key of allowed) {
        const value = payload[key];
        if (value !== undefined) Object.assign(state.settings, { [key]: typeof value === "string" ? value.trim() : value });
      }
      return state.settings;
    });
    return Response.json({ settings });
  } catch (error) {
    console.error("Settings save failed:", error);
    return Response.json({ error: "Settings could not be saved." }, { status: 503 });
  }
}