import { runAuditor } from "@/agents/auditor";
import { getState } from "@/lib/store";
import type { AgentSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getState();
    const audit = runAuditor(state);
    const agents: AgentSummary[] = [
      { id: "scout", name: "Market Scout", specialty: "Search trends + competitor angles", status: "Ready", lastRun: state.lastCycleAt, detail: "3 fresh keyword angles found" },
      { id: "operator", name: "Ad Operator", specialty: "Creative drafts + search hygiene", status: "Ready", lastRun: state.lastCycleAt, detail: `${state.campaigns.filter((ad) => ad.status === "Paused for Review").length} ads waiting for approval` },
      { id: "qualifier", name: "Lead Qualifier", specialty: "Fit score + follow-up drafts", status: "Ready", lastRun: state.lastCycleAt, detail: `${state.leads.filter((lead) => lead.score >= 70).length} high-fit leads in pipeline` },
      { id: "auditor", name: "Spend Auditor", specialty: "ROAS, CPL + waste detection", status: "Ready", lastRun: state.lastCycleAt, detail: `$${audit.metrics.wastedSpendSaved.toLocaleString("en-US")} wasted spend prevented` },
    ];
    const campaigns = state.campaigns.map((ad) => {
      const report = state.performance.find((item) => item.externalId === ad.id || (item.campaign === ad.campaign && item.platform === ad.platform));
      return report ? { ...ad, spend: report.spend, leads: report.leads, revenue: report.revenue } : ad;
    });
    const today = new Date();
    const leadTrend = Array.from({ length: 14 }, (_, index) => {
      const day = new Date(today.getTime() - (13 - index) * 24 * 60 * 60 * 1000);
      const date = day.toISOString().slice(0, 10);
      return { date, label: new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(day).slice(0, 1), count: state.leads.filter((lead) => lead.createdAt.slice(0, 10) === date).length };
    });
    return Response.json({ metrics: audit.metrics, agents, campaigns, reporting: state.reporting, leadTrend, summary: state.executiveSummary, lastCycleAt: state.lastCycleAt });
  } catch (error) {
    console.error("Dashboard load failed:", error);
    return Response.json({ error: "Dashboard data is unavailable." }, { status: 503 });
  }
}