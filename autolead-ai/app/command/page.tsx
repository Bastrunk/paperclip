"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, BadgeDollarSign, Bot, CircleDollarSign, MousePointer2, Play, Users, Workflow, Zap } from "lucide-react";
import { Metric, PageFrame, PageHeading, PanelHeading, Toast } from "@/components/app-shell";
import type { AgentSummary, CampaignAd } from "@/lib/types";

interface DashboardData {
  metrics: { spend: number; leads: number; qualifiedLeads: number; wonJobs: number; wonRevenue: number; cpl: number; roas: number; wastedSpendSaved: number };
  agents: AgentSummary[];
  campaigns: CampaignAd[];
  reporting: { source: string; importedAt: string; periodStart: string; periodEnd: string };
  leadTrend: { date: string; label: string; count: number }[];
  summary: string;
  lastCycleAt: string;
}

const demoAgents: AgentSummary[] = [
  { id: "scout", name: "Market Scout", specialty: "Search trends + competitor angles", status: "Ready", lastRun: "12 min ago", detail: "3 fresh keyword angles found" },
  { id: "operator", name: "Ad Operator", specialty: "Creative drafts + search hygiene", status: "Ready", lastRun: "12 min ago", detail: "3 ads waiting for approval" },
  { id: "qualifier", name: "Lead Qualifier", specialty: "Fit score + follow-up drafts", status: "Ready", lastRun: "3 min ago", detail: "5 leads scored today" },
  { id: "auditor", name: "Spend Auditor", specialty: "ROAS, CPL + waste detection", status: "Ready", lastRun: "13 min ago", detail: "$2,140 wasted spend prevented" },
];
const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

export default function CommandPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState("");
  const cycleKey = useRef<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/dashboard", { cache: "no-store" });
    if (response.ok) setData(await response.json() as DashboardData);
  }

  useEffect(() => { void refresh(); }, []);

  async function runCycle() {
    setRunning(true);
    setToast("");
    try {
      cycleKey.current ??= `manual:${crypto.randomUUID()}`;
      const response = await fetch("/api/cycle", { method: "POST", headers: { "Idempotency-Key": cycleKey.current } });
      const result = await response.json() as { error?: string; createdAds?: number; deduplicated?: boolean };
      if (!response.ok) throw new Error(result.error ?? "Could not run the agent cycle.");
      cycleKey.current = null;
      await refresh();
      setToast(result.deduplicated ? "This cycle was already processed; no duplicate ads were created." : `Cycle complete. ${result.createdAds ?? 0} new ads are paused for review.`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Cycle failed.");
    } finally {
      setRunning(false);
    }
  }

  const metrics = data?.metrics ?? { spend: 18420, leads: 42, qualifiedLeads: 2, wonJobs: 1, wonRevenue: 7600, cpl: 9210, roas: 0.4, wastedSpendSaved: 2140 };
  const agents = data?.agents ?? demoAgents;
  const summary = data?.summary ?? "Commercial intent is leading the week: warehouse and service-bay inquiries account for 29 of 42 leads. Google Search is delivering a $422 CPL, while Meta garage campaigns are building residential volume. Keep the three new ads paused until the team confirms local claims and service-area coverage.";
  const campaignRows = data?.campaigns.slice(0, 3) ?? [];
  const leadTrend = data?.leadTrend ?? [];
  const chartPeak = Math.max(1, ...leadTrend.map((day) => day.count));
  const recentLeadCount = leadTrend.reduce((total, day) => total + day.count, 0);
  const firstDay = leadTrend[0]?.date;
  const lastDay = leadTrend.at(-1)?.date;
  const dateRange = firstDay && lastDay ? `${firstDay.slice(5).replace("-", "/")} — ${lastDay.slice(5).replace("-", "/")}` : "LAST 14 DAYS";

  return <PageFrame><div className="page-content">
    <PageHeading eyebrow="South Texas · acquisition & pipeline" title="Growth, under control." subtitle="Your local acquisition engine is working. Here's what needs your attention." action={<button className="button button-primary cycle-button" onClick={runCycle} disabled={running}><Play size={14} fill="currentColor" />{running ? "Running agents…" : "Run autonomous cycle"}</button>} />
    <section className="metric-grid" aria-label="Campaign performance">
      <Metric label="Ad spend · reporting period" value={money(metrics.spend)} foot={`${data?.reporting.source === "demo" || !data ? "Demo data" : data.reporting.source} · imported campaign spend`} icon={<CircleDollarSign size={16} />} />
      <Metric label="Qualified leads · CRM" value={String(metrics.qualifiedLeads)} foot={`${metrics.wonJobs} won · status-marked outcomes`} icon={<Users size={16} />} />
      <Metric label="Cost per qualified lead" value={money(metrics.cpl)} foot="Ad spend ÷ qualified and won" icon={<MousePointer2 size={16} />} />
      <Metric label="Closed-won ROAS" value={`${metrics.roas.toFixed(1)}x`} foot={`${money(metrics.wonRevenue)} · recorded won-job revenue`} icon={<BadgeDollarSign size={16} />} />
      <Metric label="Waste prevented" value={money(metrics.wastedSpendSaved)} foot="Excluded terms · zero conversions" icon={<Zap size={16} />} saved />
    </section>
    <section className="dashboard-grid">
      <div className="panel">
        <PanelHeading title="Lead pipeline activity" caption="New CRM inquiries received · last 14 days" trailing={<span className="range-label">{dateRange}</span>} />
        <div className="chart-area"><div className="chart-summary"><span className="chart-total">{recentLeadCount} inquiries</span><span className="chart-change">From tracked lead records</span></div>
          <div className="chart" role="img" aria-label={`Daily inbound CRM inquiries for the last 14 days, ${recentLeadCount} total`}>
            {leadTrend.map((day, index) => <div className="chart-column" key={day.date}><div className={`chart-bar${index >= leadTrend.length - 3 ? " active" : ""}`} style={{ height: `${Math.max(7, day.count / chartPeak * 100)}%`, animationDelay: `${index * 20}ms` }} /><span className="chart-day" title={day.date}>{day.label}</span></div>)}
          </div>
          <div className="chart-legend"><span className="legend-mark"><span className="legend-square" />Inbound inquiries</span><span>Peak day · {chartPeak} leads</span></div>
        </div>
      </div>
      <div className="panel">
        <PanelHeading title="Agent fleet" caption="4 agents · operating within guardrails" trailing={<Workflow size={15} color="var(--quiet)" />} />
        <div className="fleet-list">{agents.map((agent) => {
          const Icon = agent.id === "auditor" ? CircleDollarSign : agent.id === "qualifier" ? Users : agent.id === "operator" ? Bot : ArrowUpRight;
          return <div className="fleet-row" key={agent.id}><span className={`agent-icon ${agent.id}`}><Icon size={15} /></span><span><span className="agent-name">{agent.name}</span><span className="agent-detail">{agent.detail}</span></span><span className={`status${agent.status === "Running" ? " running" : agent.status === "Needs attention" ? " attention" : ""}`}>{agent.status}</span></div>;
        })}</div>
      </div>
    </section>
    <section className="panel summary-panel"><div className="summary-icon"><Zap size={16} /></div><div><div className="summary-title">Daily executive readout</div><p className="summary-copy">{summary}</p><div className="summary-footer"><span>Generated by Spend Auditor</span><span>Last updated {data ? new Date(data.lastCycleAt).toLocaleString("en-US", { hour: "numeric", minute: "2-digit" }) : "8:00 AM"}</span><span>ROAS target · 4.0x</span></div></div></section>
    <div className="section-row"><div className="section-heading">Ads in review</div><a className="button button-subtle" href="/campaigns">Open ad queue <ArrowDownRight size={14} /></a></div>
    <div className="panel table-wrap"><table className="data-table"><thead><tr><th>Campaign / creative</th><th>Channel</th><th>Service area</th><th>Status</th><th>Spend · 30d</th></tr></thead><tbody>
      {(campaignRows.length ? campaignRows : []).map((campaign) => <tr key={campaign.id}><td><div className="campaign-name">{campaign.campaign}</div><div className="campaign-sub">{campaign.headline}</div></td><td><span className="platform-chip"><span className={`platform-dot${campaign.platform === "Meta" ? " meta" : campaign.platform === "Local Services" ? " local" : ""}`} />{campaign.platform}</span></td><td>{campaign.geo}</td><td><span className="review-pill">{campaign.status}</span></td><td>{money(campaign.spend)}</td></tr>)}
    </tbody></table>{campaignRows.length === 0 && <div className="empty-state">Campaign data is loading…</div>}</div>
  </div>{toast && <Toast message={toast} />}</PageFrame>;
}