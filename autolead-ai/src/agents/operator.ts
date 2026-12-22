import type { CampaignAd, ScoutRecommendation, SearchTermRecord } from "@/lib/types";

export async function runOperator(recommendations: ScoutRecommendation[], searchTerms: SearchTermRecord[] = [], notifyAdspirer = false, cycleKey?: string): Promise<CampaignAd[]> {
  const drafts = recommendations.map((item, index) => ({
    id: `ad-${Date.now()}-${index}`,
    campaign: item.campaign,
    platform: item.platform,
    headline: index === 0
      ? "Warehouse Floors Ready for San Antonio Workloads"
      : index === 1
        ? "Give Your San Antonio Garage a Hardworking Finish"
        : "Coastal Texas Commercial Floor Coatings",
    primaryText: item.angle,
    cta: index === 1 ? "Get a Free Estimate" : "Request a Site Visit",
    geo: item.geo,
    status: "Paused for Review" as const,
    createdAt: new Date().toISOString(),
    spend: 0,
    leads: 0,
    revenue: 0,
  }));

  const webhookUrl = notifyAdspirer ? process.env.ADSPIRER_WEBHOOK_URL : undefined;
  if (webhookUrl) {
    const negativeKeywordCandidates = searchTerms.filter((term) => term.status === "active" && term.conversions === 0 && term.spend >= 250);
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(cycleKey ? { "Idempotency-Key": cycleKey } : {}),
          ...(process.env.ADSPIRER_API_KEY ? { Authorization: `Bearer ${process.env.ADSPIRER_API_KEY}` } : {}),
        },
        body: JSON.stringify({ event: "ads.paused_for_review", ads: drafts, negativeKeywordCandidates }),
        signal: AbortSignal.timeout(6000),
      });
    } catch (error) {
      console.error("Adspirer webhook delivery failed:", error);
    }
  }

  return drafts;
}