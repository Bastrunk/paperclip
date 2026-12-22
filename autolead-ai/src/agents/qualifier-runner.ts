import { getState } from "@/lib/store";

export async function runQualifier() {
  const state = await getState();
  return { qualified: state.leads.filter((lead) => lead.score >= 70).length };
}