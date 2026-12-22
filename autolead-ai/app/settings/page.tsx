"use client";

import { useEffect, useState } from "react";
import { Check, CircleHelp, Link2, Save, ShieldCheck } from "lucide-react";
import { Notice, PageFrame, PageHeading, PanelHeading, Toast } from "@/components/app-shell";
import type { TenantSettings } from "@/lib/types";

const initialSettings: TenantSettings = { businessName: "RynTek Epoxy", industry: "Epoxy & polyaspartic floor coatings", serviceArea: "San Antonio, Corpus Christi, and coastal Texas", webhookUrl: "", monthlyAdBudget: 24000, leadNotificationEmail: "leads@ryntekepoxy.com" };

export default function SettingsPage() {
  const [settings, setSettings] = useState<TenantSettings>(initialSettings);
  const [integrations, setIntegrations] = useState({ adspirer: false, ai: false, twilio: false, resend: false, upstash: false, reporting: false, conversions: false });
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    void fetch("/api/settings", { cache: "no-store" }).then(async (response) => {
      if (response.ok) {
        const result = await response.json() as { settings: TenantSettings; integrations: typeof integrations };
        setSettings(result.settings);
        setIntegrations(result.integrations);
      }
    });
  }, []);

  function update<K extends keyof TenantSettings>(key: K, value: TenantSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
    const result = await response.json() as { error?: string; settings?: TenantSettings };
    if (!response.ok) { setToast(result.error ?? "Settings could not be saved."); return; }
    setSettings(result.settings ?? settings);
    setSaved(true);
    setToast("Business settings saved.");
  }

  return <PageFrame><div className="page-content">
    <PageHeading eyebrow="Workspace configuration" title="Business settings" subtitle="Set the business profile, guardrails, and inbound lead connections." />
    <div className="notice" style={{ marginBottom: 15 }}><ShieldCheck size={15} /><span>This workspace contains demo records. For a separate customer deployment, create a separate Vercel project and configure its own KV credentials and API secrets.</span></div>
    <div className="two-column"><section className="panel"><PanelHeading title="Client profile" caption="Used to tailor local campaign drafts and lead follow-ups." /><form className="settings-form" onSubmit={(event) => void save(event)}>
      <label className="field"><span className="field-label">Active business</span><select className="select-input" value={["RynTek Epoxy", "Lone Star Climate", "Coastal Roof & Concrete"].includes(settings.businessName) ? settings.businessName : "custom"} onChange={(event) => { const value = event.target.value; const profiles: Record<string, Pick<TenantSettings, "industry" | "serviceArea">> = { "RynTek Epoxy": { industry: "Epoxy & polyaspartic floor coatings", serviceArea: "San Antonio, Corpus Christi, and coastal Texas" }, "Lone Star Climate": { industry: "Residential and commercial HVAC", serviceArea: "San Antonio and the Texas Hill Country" }, "Coastal Roof & Concrete": { industry: "Roofing, concrete repair, and coatings", serviceArea: "Corpus Christi and coastal Texas" } }; if (value === "custom") { update("businessName", "Custom contractor"); return; } setSettings((current) => ({ ...current, businessName: value, ...profiles[value] })); setSaved(false); }}><option>RynTek Epoxy</option><option>Lone Star Climate</option><option>Coastal Roof & Concrete</option><option value="custom">Custom contractor</option></select></label>
      <label className="field"><span className="field-label">Business name</span><input className="text-input" required value={settings.businessName} onChange={(event) => update("businessName", event.target.value)} /></label>
      <label className="field full"><span className="field-label">Industry / services</span><input className="text-input" required value={settings.industry} onChange={(event) => update("industry", event.target.value)} /></label>
      <label className="field full"><span className="field-label">Primary service area</span><input className="text-input" required value={settings.serviceArea} onChange={(event) => update("serviceArea", event.target.value)} /></label>
      <label className="field"><span className="field-label">Monthly ad budget · USD</span><input className="text-input" type="number" min="0" step="500" value={settings.monthlyAdBudget} onChange={(event) => update("monthlyAdBudget", Number(event.target.value))} /></label>
      <label className="field"><span className="field-label">Lead notification email</span><input className="text-input" type="email" value={settings.leadNotificationEmail} onChange={(event) => update("leadNotificationEmail", event.target.value)} /></label>
      <label className="field full"><span className="field-label">Optional inbound form webhook URL</span><input className="text-input" type="url" placeholder="https://your-site.com/api/lead-webhook" value={settings.webhookUrl} onChange={(event) => update("webhookUrl", event.target.value)} /></label>
      <div className="form-footer"><span className="save-message">{saved && <><Check size={12} /> Changes saved</>}</span><button className="button button-primary"><Save size={14} />Save settings</button></div>
    </form></section>
      <div style={{ display: "grid", gap: 14, alignContent: "start" }}><section className="panel"><PanelHeading title="Connected services" caption="Environment variables control live integrations." /><div className="integration-list">{[
        ["Adspirer", "Ad creative review webhook", integrations.adspirer ? "Connected" : "Not connected"],
        ["OpenAI / Gemini", "Campaign research + copy generation", integrations.ai ? "Connected" : "Not connected"],
        ["Twilio", "SMS delivery · drafts only in this MVP", integrations.twilio ? "Connected" : "Not connected"],
        ["Resend", "Email delivery · drafts only in this MVP", integrations.resend ? "Connected" : "Not connected"],
        ["Upstash KV", "Durable state across Vercel deployments", integrations.upstash ? "Connected" : "Not connected"],
        ["Google Ads / Meta", "Signed reporting import bridge", integrations.reporting ? "Ready for sync" : "Not configured"],
        ["Qualified / won events", "Authenticated CRM conversion webhook", integrations.conversions ? "Connected" : "Not configured"],
      ].map(([name, detail, state]) => <div className="integration-row" key={name}><span><span className="integration-name">{name}</span><span className="integration-detail">{detail}</span></span><span className="connection-state">{state}</span></div>)}</div></section>
        <section className="panel"><PanelHeading title="Lead fit score" caption="Transparent 0–100 score used to prioritize follow-up." /><div className="score-guide"><div className="score-rule"><span>Project type · commercial</span><span>+42</span></div><div className="score-rule"><span>Project type · garage / patio</span><span>+30</span></div><div className="score-rule"><span>Square footage · 10,000+</span><span>+30</span></div><div className="score-rule"><span>Service area match</span><span>+28</span></div><p>Scores cap at 100. A higher score indicates project and location fit; it is not an automated credit or eligibility decision.</p></div></section>
        <Notice><span><CircleHelp size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> Each Vercel deployment is a separate workspace. The business switcher is for demo configuration; production tenant isolation and user sign-in should be added before offering multiple customer accounts from one deployment.</span></Notice>
      </div>
    </div>
  </div>{toast && <Toast message={toast} />}</PageFrame>;
}