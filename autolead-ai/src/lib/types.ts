export type Platform = "Google Search" | "Meta" | "Local Services";
export type ReviewStatus = "Paused for Review" | "Approved" | "Rejected";
export type LeadStatus = "New" | "Contacted" | "Qualified" | "Won" | "Lost";

export interface CampaignAd {
  id: string;
  campaign: string;
  platform: Platform;
  headline: string;
  primaryText: string;
  cta: string;
  geo: string;
  status: ReviewStatus;
  createdAt: string;
  spend: number;
  leads: number;
  revenue: number;
}

export interface CampaignPerformance {
  externalId: string;
  campaign: string;
  platform: Platform;
  geo: string;
  spend: number;
  leads: number;
  revenue: number;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  projectType: string;
  squareFootage: number;
  location: string;
  source: string;
  score: number;
  status: LeadStatus;
  followUpSms: string;
  followUpEmail: string;
  createdAt: string;
  clickId?: string;
  clickSource?: "google" | "meta";
  gbraid?: string;
  wbraid?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  conversionEvents?: Partial<Record<"Qualified" | "Won", string>>;
  wonValue?: number;
}

export interface ReportingMetadata {
  source: "demo" | "google_ads" | "meta" | "import";
  importedAt: string;
  periodStart: string;
  periodEnd: string;
  completedImportKeys: string[];
}

export interface TenantSettings {
  businessName: string;
  industry: string;
  serviceArea: string;
  webhookUrl: string;
  monthlyAdBudget: number;
  leadNotificationEmail: string;
}

export interface SearchTermRecord {
  term: string;
  spend: number;
  conversions: number;
  status: "active" | "excluded";
}

export interface AgentSummary {
  id: "scout" | "operator" | "qualifier" | "auditor";
  name: string;
  specialty: string;
  status: "Ready" | "Running" | "Needs attention";
  lastRun: string;
  detail: string;
}

export interface AutoLeadState {
  campaigns: CampaignAd[];
  performance: CampaignPerformance[];
  leads: Lead[];
  searchTerms: SearchTermRecord[];
  settings: TenantSettings;
  executiveSummary: string;
  lastCycleAt: string;
  completedCycleKeys: string[];
  reporting: ReportingMetadata;
}

export interface ScoutRecommendation {
  platform: Platform;
  campaign: string;
  keyword: string;
  angle: string;
  geo: string;
}