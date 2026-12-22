import { randomUUID } from "node:crypto";
import { runAuditor } from "@/agents/auditor";
import { runOperator } from "@/agents/operator";
import { runQualifier } from "@/agents/qualifier-runner";
import { runScout } from "@/agents/scout";
import { getState, updateState, withStoreLock } from "@/lib/store";

export async function runAutonomousCycle({ notifyAdspirer = false, idempotencyKey = `manual:${randomUUID()}` }: { notifyAdspirer?: boolean; idempotencyKey?: string } = {}) {
  return withStoreLock("autonomous-cycle", async () => {
    const currentState = await getState();
    if (currentState.completedCycleKeys.includes(idempotencyKey)) {
      return { createdAds: 0, qualifiedLeads: 0, metrics: runAuditor(currentState).metrics, recommendationCount: 0, deduplicated: true };
    }

    const recommendations = await runScout();
    const ads = await runOperator(recommendations, currentState.searchTerms, notifyAdspirer, idempotencyKey);
    const qualification = await runQualifier();
    const result = await updateState((state) => {
      if (state.completedCycleKeys.includes(idempotencyKey)) {
        return { createdAds: 0, qualifiedLeads: 0, metrics: runAuditor(state).metrics, recommendationCount: 0, deduplicated: true };
      }
      state.campaigns.unshift(...ads);
      const audit = runAuditor(state);
      state.executiveSummary = audit.summary;
      state.lastCycleAt = new Date().toISOString();
      state.completedCycleKeys = [...state.completedCycleKeys, idempotencyKey].slice(-100);
      return { createdAds: ads.length, qualifiedLeads: qualification.qualified, metrics: audit.metrics, recommendationCount: recommendations.length, deduplicated: false };
    });
    return result;
  }, 180);
}

export function currentDashboardData() {
  return getState();
}