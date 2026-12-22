import type { Lead } from "@/lib/types";

export interface IncomingLead {
  name: string;
  email?: string;
  phone?: string;
  projectType: string;
  squareFootage: number;
  location: string;
  source?: string;
  clickId?: string;
  clickSource?: "google" | "meta";
  gbraid?: string;
  wbraid?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export function scoreLead(input: Pick<IncomingLead, "projectType" | "squareFootage" | "location">): number {
  const type = input.projectType.toLowerCase();
  const commercial = /commercial|warehouse|service bay|industrial/.test(type);
  const projectScore = commercial ? 42 : /garage|patio/.test(type) ? 30 : 18;
  const areaScore = input.squareFootage >= 10000 ? 30 : input.squareFootage >= 3000 ? 24 : input.squareFootage >= 700 ? 18 : 12;
  const location = input.location.toLowerCase();
  const localScore = /san antonio|schertz|new braunfels|corpus christi|coastal|converse|alamo heights/.test(location) ? 28 : 10;
  return Math.min(100, projectScore + areaScore + localScore);
}

export function qualifyLead(input: IncomingLead, businessName = "RynTek Epoxy"): Lead {
  const score = scoreLead(input);
  const firstName = input.name.trim().split(/\s+/)[0] || "there";
  const commercial = /commercial|warehouse|service bay|industrial/i.test(input.projectType);
  const prompt = commercial ? "schedule a site walkthrough" : "discuss finish options and timing";
  return {
    id: `lead-${Date.now()}`,
    name: input.name.trim(),
    email: input.email?.trim() ?? "",
    phone: input.phone?.trim() ?? "",
    projectType: input.projectType,
    squareFootage: input.squareFootage,
    location: input.location,
    source: input.source ?? "Website",
    score,
    status: "New",
    followUpSms: `Hi ${firstName}, thanks for reaching out to ${businessName} about your ${input.projectType.toLowerCase()} in ${input.location}. We would be glad to ${prompt}. Is there a good time to connect?`,
    followUpEmail: `Hi ${firstName},\n\nThanks for reaching out about your ${input.projectType.toLowerCase()} project in ${input.location}. We would be glad to ${prompt}.\n\nWhat time works best for a quick conversation?\n\n${businessName}`,
    createdAt: new Date().toISOString(),
    clickId: input.clickId,
    clickSource: input.clickSource,
    gbraid: input.gbraid,
    wbraid: input.wbraid,
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    utmCampaign: input.utmCampaign,
  };
}