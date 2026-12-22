"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Mail, MessageSquareText, Search, Users } from "lucide-react";
import { PageFrame, PageHeading, PanelHeading, Toast } from "@/components/app-shell";
import type { Lead, LeadStatus } from "@/lib/types";

const statuses: LeadStatus[] = ["New", "Contacted", "Qualified", "Won", "Lost"];
const statusTone = (status: LeadStatus) => status === "Won" ? "status" : status === "Lost" ? "status attention" : status === "Qualified" ? "status running" : "review-pill";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const [conversionsConfigured, setConversionsConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function refresh() {
    setLoadError("");
    try {
      const response = await fetch("/api/leads", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load leads.");
      const result = await response.json() as { leads: Lead[] };
      setLeads(result.leads);
      setSelectedId((previous) => result.leads.some((lead) => lead.id === previous) ? previous : result.leads[0]?.id ?? "");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load leads.";
      setLoadError(message);
      setToast(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    void fetch("/api/settings", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) return;
      const result = await response.json() as { integrations?: { conversions?: boolean } };
      setConversionsConfigured(Boolean(result.integrations?.conversions));
    });
  }, []);
  const filtered = useMemo(() => leads.filter((lead) => `${lead.name} ${lead.projectType} ${lead.location} ${lead.source}`.toLowerCase().includes(query.toLowerCase())), [leads, query]);
  const selected = leads.find((lead) => lead.id === selectedId);
  const canRetryConversion = Boolean(conversionsConfigured && selected
    && (selected.status === "Qualified" && !selected.conversionEvents?.Qualified
      || selected.status === "Won" && (selected.wonValue ?? 0) > 0 && !selected.conversionEvents?.Won));

  async function updateStatus(id: string, status: LeadStatus, wonValue?: number) {
    const response = await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, ...(wonValue !== undefined ? { wonValue } : {}) }) });
    if (response.ok) {
      const result = await response.json() as { conversionDelivery?: string; conversionError?: string };
      await refresh();
      setToast(result.conversionError ?? (result.conversionDelivery === "waiting_for_won_value" ? "Won job recorded. Enter actual revenue in lead details before sending the conversion." : status === "Qualified" || status === "Won" ? `Lead marked ${status.toLowerCase()}. Conversion delivery: ${result.conversionDelivery ?? "not applicable"}.` : `Lead moved to ${status.toLowerCase()}.`));
    } else setToast("Could not update lead status.");
  }

  async function copyDraft(text: string, channel: string) {
    try { await navigator.clipboard.writeText(text); setToast(`${channel} draft copied.`); }
    catch { setToast("Clipboard access is unavailable in this browser."); }
  }

  return <PageFrame><div className="page-content">
    {canRetryConversion && selected && <button className="button button-subtle" style={{ marginBottom: 12 }} onClick={() => void updateStatus(selected.id, selected.status, selected.wonValue)}><Check size={13} />Retry conversion sync for {selected.name}</button>}
    <PageHeading eyebrow="Lead operations" title="Lead pipeline" subtitle="Prioritize high-fit projects and move each opportunity forward." action={<div className="status running"><Users size={12} />{leads.length} tracked leads</div>} />
    <div className="page-toolbar"><label style={{ position: "relative", flex: 1, maxWidth: 360 }}><Search size={14} style={{ position: "absolute", left: 11, top: 11, color: "var(--quiet)" }} /><input className="search-input" style={{ paddingLeft: 33 }} aria-label="Search leads" placeholder="Search name, project, location…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><span className="range-label">Sort · newest first</span></div>
    <div className="two-column"><div className="panel table-wrap"><table className="data-table"><thead><tr><th>Lead</th><th>Project</th><th>Fit score</th><th>Source</th><th>Status</th></tr></thead><tbody>
      {filtered.map((lead) => <tr key={lead.id} aria-selected={selectedId === lead.id} onClick={() => setSelectedId(lead.id)} style={{ cursor: "pointer" }}><td><div className="lead-name"><span className="lead-avatar">{lead.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><span>{lead.name}<div className="campaign-sub">{lead.location}</div></span></div></td><td><div>{lead.projectType}</div><div className="campaign-sub">{lead.squareFootage.toLocaleString()} sq ft</div></td><td><div className="score"><strong>{lead.score}</strong><span className="score-track"><span className="score-fill" style={{ display: "block", width: `${lead.score}%` }} /></span></div></td><td>{lead.source}</td><td onClick={(event) => event.stopPropagation()}><select className="status-select" aria-label={`Status for ${lead.name}`} value={lead.status} onChange={(event) => void updateStatus(lead.id, event.target.value as LeadStatus)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></td></tr>)}
    </tbody></table>{loading && leads.length === 0 ? <div className="table-loading" role="status" aria-label="Loading leads">{Array.from({ length: 4 }, (_, index) => <div className="skeleton-row" key={index}><span /><span /><span /></div>)}</div> : filtered.length === 0 && <div className="empty-state">{loadError ? <>{loadError} <button className="text-link" onClick={() => void refresh()}>Try again</button></> : "No leads match your search. Estimate requests will appear here when received."}</div>}</div>
      {selected ? <div className="panel"><PanelHeading title="Lead details" caption={`Received ${new Date(selected.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`} /><div style={{ padding: 16 }}><div className="lead-name" style={{ fontSize: 14 }}>{selected.name}<span className={statusTone(selected.status)}>{selected.status}</span></div><div className="panel-caption" style={{ marginTop: 7 }}>{selected.email || "No email"} · {selected.phone || "No phone"}</div><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, margin: "17px 0" }}><div className="tenant-card" style={{ margin: 0 }}><div className="tenant-kicker">Project fit</div><div className="tenant-name">{selected.score} / 100</div></div><div className="tenant-card" style={{ margin: 0 }}><div className="tenant-kicker">Lead source</div><div className="tenant-name">{selected.source}</div></div></div>{selected.status === "Won" && <label className="field" style={{ marginBottom: 17 }}><span className="field-label">Closed-won job revenue · USD</span><input className="text-input" type="number" min="0" step="100" value={selected.wonValue ?? ""} onChange={(event) => { const value = Number(event.target.value); if (Number.isFinite(value) && value >= 0) setLeads((items) => items.map((item) => item.id === selected.id ? { ...item, wonValue: value } : item)); }} onBlur={(event) => { const value = Number(event.target.value); if (Number.isFinite(value) && value >= 0) void updateStatus(selected.id, selected.status, value); }} /><span className="campaign-sub">Used for closed-won ROAS and conversion reporting.</span></label>}<div className="section-heading" style={{ marginBottom: 8 }}>SMS follow-up draft</div><div className="panel" style={{ padding: 11, color: "var(--muted-foreground)", fontSize: 10, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selected.followUpSms}</div><button className="button button-subtle" style={{ marginTop: 8, width: "100%" }} onClick={() => void copyDraft(selected.followUpSms, "SMS")}><Copy size={13} />Copy SMS draft</button><div className="section-heading" style={{ margin: "18px 0 8px" }}>Email follow-up draft</div><div className="panel" style={{ padding: 11, color: "var(--muted-foreground)", fontSize: 10, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selected.followUpEmail}</div><button className="button button-subtle" style={{ marginTop: 8, width: "100%" }} onClick={() => void copyDraft(selected.followUpEmail, "Email")}><Mail size={13} /><MessageSquareText size={13} />Copy email draft</button><div className="campaign-sub" style={{ marginTop: 12 }}>Drafts are not sent automatically. Connect an approved follow-up provider to enable delivery.</div></div></div> : loading ? <div className="panel table-loading" role="status" aria-label="Loading lead details"><div className="skeleton-row"><span /><span /><span /></div></div> : <div className="panel empty-state">Select a lead to review contact details and follow-up drafts.</div>}
    </div>
  </div>{toast && <Toast message={toast} />}</PageFrame>;
}