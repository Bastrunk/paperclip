import type { AutoLeadState } from "@/lib/types";

export function runAuditor(state: AutoLeadState): { summary: string; metrics: { spend: number; leads: number; qualifiedLeads: number; wonJobs: number; wonRevenue: number; cpl: number; roas: number; wastedSpendSaved: number } } {
  const performance = state.performance;
  const spend = performance.reduce((total, campaign) => total + campaign.spend, 0);
  const leads = performance.reduce((total, campaign) => total + campaign.leads, 0);
  const qualifiedLeads = state.leads.filter((lead) => lead.status === "Qualified" || lead.status === "Won").length;
  const wonJobs = state.leads.filter((lead) => lead.status === "Won").length;
  const wonRevenue = state.leads.reduce((total, lead) => total + (lead.status === "Won" ? lead.wonValue ?? 0 : 0), 0);
  const cpl = qualifiedLeads ? spend / qualifiedLeads : 0;
  const roas = spend ? wonRevenue / spend : 0;
  const wastedSpendSaved = state.searchTerms.filter((term) => term.status === "excluded" && term.conversions === 0).reduce((total, term) => total + term.spend, 0);
  const flaggedTerms = state.searchTerms.filter((term) => term.status === "active" && term.conversions === 0 && term.spend >= 250).length;
  const summary = `Paid campaigns recorded ${leads} inquiries; ${qualifiedLeads} are marked qualified and ${wonJobs} job${wonJobs === 1 ? " is" : "s are"} closed for $${wonRevenue.toLocaleString("en-US")} in recorded revenue. Spend is $${spend.toLocaleString("en-US")} at $${Math.round(cpl)} per qualified lead and ${roas.toFixed(1)}x closed-won ROAS. Excluded zero-conversion terms have prevented $${wastedSpendSaved.toLocaleString("en-US")} in waste; ${flaggedTerms} high-spend search term${flaggedTerms === 1 ? " is" : "s are"} flagged for exclusion review. New ad variations remain paused for review.`;
  return { summary, metrics: { spend, leads, qualifiedLeads, wonJobs, wonRevenue, cpl, roas, wastedSpendSaved } };
}