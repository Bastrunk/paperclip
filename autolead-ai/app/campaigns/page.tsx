"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Edit3, Filter, Pause, Search, Sparkles, X } from "lucide-react";
import { Notice, PageFrame, PageHeading, PanelHeading, Toast } from "@/components/app-shell";
import type { CampaignAd, ReviewStatus } from "@/lib/types";

type EditableAd = Pick<CampaignAd, "id" | "headline" | "primaryText" | "cta">;
const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

export default function CampaignsPage() {
  const [ads, setAds] = useState<CampaignAd[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [editing, setEditing] = useState<EditableAd | null>(null);
  const [toast, setToast] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function refresh() {
    setLoadError("");
    try {
      const response = await fetch("/api/campaigns", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load campaign drafts.");
      setAds((await response.json() as { campaigns: CampaignAd[] }).campaigns);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load campaign drafts.";
      setLoadError(message);
      setToast(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  const filtered = useMemo(() => ads.filter((ad) => {
    const matchesQuery = `${ad.campaign} ${ad.headline} ${ad.platform} ${ad.geo}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (statusFilter === "All statuses" || ad.status === statusFilter);
  }), [ads, query, statusFilter]);

  async function updateAd(id: string, patch: { status?: ReviewStatus; headline?: string; primaryText?: string; cta?: string }) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/campaigns/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Ad update failed.");
      await refresh();
      setToast(patch.status === "Approved" ? "Ad approved and queued. Budget remains paused." : patch.status === "Rejected" ? "Ad rejected." : "Ad changes saved.");
      setEditing(null);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Ad update failed.");
    } finally {
      setBusyId("");
    }
  }

  return <PageFrame><div className="page-content">
    <PageHeading eyebrow="Campaign operations" title="Ad queue & review" subtitle="Review AI-generated creative before anything is eligible to spend." action={<span className="review-pill"><Pause size={11} /> {ads.filter((ad) => ad.status === "Paused for Review").length} paused for review</span>} />
    <div className="notice" style={{ marginBottom: 16 }}><Pause size={15} /><span>Every generated ad stays paused. Approval records your review; it does not activate campaigns or spend budget.</span></div>
    <div className="page-toolbar"><label style={{ position: "relative", flex: 1, maxWidth: 360 }}><Search size={14} style={{ position: "absolute", left: 11, top: 11, color: "var(--quiet)" }} /><input className="search-input" style={{ paddingLeft: 33 }} aria-label="Search ads" placeholder="Search campaigns, creative, area…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label style={{ display: "flex", alignItems: "center", gap: 8 }}><Filter size={14} color="var(--muted)" /><select className="select-input" aria-label="Filter by status" style={{ width: 160 }} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option><option>Paused for Review</option><option>Approved</option><option>Rejected</option></select></label></div>
    <div className="panel table-wrap"><table className="data-table"><thead><tr><th>Campaign / creative</th><th>Channel</th><th>Geo</th><th>Performance · 30d</th><th>Status</th><th>Review actions</th></tr></thead><tbody>
      {filtered.map((ad) => <tr key={ad.id}><td><div className="campaign-name">{ad.campaign}</div><div className="campaign-sub">{ad.headline}</div><div className="campaign-sub" style={{ maxWidth: 270, overflow: "hidden", textOverflow: "ellipsis" }}>{ad.primaryText}</div></td><td><span className="platform-chip"><span className={`platform-dot${ad.platform === "Meta" ? " meta" : ad.platform === "Local Services" ? " local" : ""}`} />{ad.platform}</span></td><td>{ad.geo}</td><td><div>{money(ad.spend)} spend</div><div className="campaign-sub">{ad.leads} leads · {ad.spend ? `${(ad.revenue / ad.spend).toFixed(1)}x ROAS` : "New draft"}</div></td><td><span className={ad.status === "Paused for Review" ? "review-pill" : `status${ad.status === "Rejected" ? " attention" : ""}`}>{ad.status}</span></td><td><div className="actions-cell">{ad.status === "Paused for Review" && <><button className="small-button approve" disabled={busyId === ad.id} onClick={() => void updateAd(ad.id, { status: "Approved" })} title="Approve ad"><Check size={12} />Approve</button><button className="small-button" disabled={busyId === ad.id} onClick={() => setEditing({ id: ad.id, headline: ad.headline, primaryText: ad.primaryText, cta: ad.cta })} title="Edit ad"><Edit3 size={12} />Edit</button><button className="small-button reject" disabled={busyId === ad.id} onClick={() => void updateAd(ad.id, { status: "Rejected" })} title="Reject ad"><X size={12} /></button></>}</div></td></tr>)}
    </tbody></table>{loading && ads.length === 0 ? <div className="table-loading" role="status" aria-label="Loading campaign drafts">{Array.from({ length: 4 }, (_, index) => <div className="skeleton-row" key={index}><span /><span /><span /></div>)}</div> : filtered.length === 0 && <div className="empty-state">{loadError ? <>{loadError} <button className="text-link" onClick={() => void refresh()}>Try again</button></> : <>No ads match this filter. <a className="text-link" href="/command">Run an agent cycle to create review drafts.</a></>}</div>}</div>
    <div className="section-row"><div className="section-heading">Creative guardrails</div></div>
    <div className="panel" style={{ padding: 15, display: "flex", alignItems: "center", gap: 11 }}><span className="summary-icon"><Sparkles size={15} /></span><span style={{ color: "var(--muted)", fontSize: 11, lineHeight: 1.6 }}>AI drafts use the configured service area and offer. Validate licensing, installation claims, and current availability before approval. Search-term exclusions are surfaced separately and never applied to an ad account automatically.</span></div>
  </div>{editing && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="edit-title"><div className="modal-heading"><div><div className="modal-title" id="edit-title">Edit ad creative</div><div className="panel-caption">Changes remain paused until reviewed.</div></div><button className="icon-button" aria-label="Close editor" onClick={() => setEditing(null)}><X size={15} /></button></div><form className="modal-form" onSubmit={(event) => { event.preventDefault(); void updateAd(editing.id, editing); }}><label className="field"><span className="field-label">Headline</span><input className="text-input" required maxLength={90} value={editing.headline} onChange={(event) => setEditing({ ...editing, headline: event.target.value })} /></label><label className="field"><span className="field-label">Primary text</span><textarea className="text-area" required maxLength={500} value={editing.primaryText} onChange={(event) => setEditing({ ...editing, primaryText: event.target.value })} /></label><label className="field"><span className="field-label">Call to action</span><input className="text-input" required maxLength={40} value={editing.cta} onChange={(event) => setEditing({ ...editing, cta: event.target.value })} /></label><div className="modal-actions"><button type="button" className="button button-subtle" onClick={() => setEditing(null)}>Cancel</button><button className="button button-primary" disabled={busyId === editing.id}>Save changes</button></div></form></section></div>}{toast && <Toast message={toast} />}</PageFrame>;
}