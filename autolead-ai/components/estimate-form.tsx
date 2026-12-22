"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

interface EstimateFormProps {
  projectType: string;
  serviceArea: string;
}

type Attribution = {
  clickId?: string;
  clickSource?: "google" | "meta";
  gbraid?: string;
  wbraid?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
};

function captureAttribution(): Attribution {
  const params = new URLSearchParams(window.location.search);
  const gclid = params.get("gclid") ?? undefined;
  const fbclid = params.get("fbclid") ?? undefined;
  return {
    clickId: gclid ?? fbclid,
    clickSource: gclid || params.has("gbraid") || params.has("wbraid") ? "google" : fbclid ? "meta" : undefined,
    gbraid: params.get("gbraid") ?? undefined,
    wbraid: params.get("wbraid") ?? undefined,
    utmSource: params.get("utm_source") ?? undefined,
    utmMedium: params.get("utm_medium") ?? undefined,
    utmCampaign: params.get("utm_campaign") ?? undefined,
  };
}

function track(eventName: string, parameters: Record<string, string | number>) {
  if (window.localStorage.getItem("autolead-analytics-consent") !== "granted") return;
  const gtag = (window as Window & { gtag?: (command: string, event: string, values: Record<string, string | number>) => void }).gtag;
  gtag?.("event", eventName, parameters);
}

function trackMeta(eventName: string, parameters: Record<string, string>) {
  if (window.localStorage.getItem("autolead-analytics-consent") !== "granted") return;
  const fbq = (window as Window & { fbq?: (...args: unknown[]) => void }).fbq;
  fbq?.("track", eventName, parameters);
}

export function EstimateForm({ projectType, serviceArea }: EstimateFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (!String(form.get("email") ?? "").trim() && !String(form.get("phone") ?? "").trim()) {
      setError("Please provide an email address or phone number so the team can follow up.");
      return;
    }
    setSubmitting(true);
    setError("");
    const attribution = captureAttribution();
    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      projectType,
      squareFootage: Number(form.get("squareFootage")),
      location: String(form.get("location") ?? ""),
      source: attribution.clickSource === "google" ? "Google Ads" : attribution.clickSource === "meta" ? "Meta Ads" : "Website",
      ...attribution,
      website: String(form.get("website") ?? ""),
    };
    try {
      const response = await fetch("/api/leads/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string; accepted?: boolean; lead?: { id: string; score: number } };
      if (!response.ok) throw new Error(result.error ?? "We could not submit your request. Please try again.");
      if (result.accepted) {
        setSubmitted(true);
        return;
      }
      track("generate_lead", { lead_id: result.lead?.id ?? "", service: projectType, score_band: result.lead?.score && result.lead.score >= 70 ? "qualified" : "standard" });
      trackMeta("Lead", { content_name: projectType });
      const sendTo = process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_SEND_TO;
      const gtag = (window as Window & { gtag?: (command: string, event: string, values: Record<string, string | number>) => void }).gtag;
      if (sendTo && result.lead?.id) gtag?.("event", "conversion", { send_to: sendTo, value: 0, currency: "USD", transaction_id: result.lead.id });
      setSubmitted(true);
      formElement.reset();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We could not submit your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) return <div className="estimate-success" role="status"><CheckCircle2 size={28} /><h3>Request received.</h3><p>Our team will review your project details and follow up using the contact information you provided.</p></div>;

  return <form className="estimate-form" onSubmit={submit} id="estimate-form">
    <div className="estimate-form-intro"><span className="marketing-eyebrow">Project details</span><h2>Request an estimate</h2><p>Share a few details so the right person can follow up.</p></div>
    <div className="estimate-fields">
      <label><span>Your name</span><input name="name" autoComplete="name" maxLength={120} required /></label>
      <label><span>Project location</span><input name="location" autoComplete="address-level2" placeholder={serviceArea} maxLength={160} required /></label>
      <label><span>Email</span><input name="email" type="email" autoComplete="email" maxLength={200} /></label>
      <label><span>Phone</span><input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
      <label className="estimate-field-wide"><span>Approximate project size · sq ft</span><input name="squareFootage" type="number" inputMode="numeric" min="1" max="10000000" step="1" placeholder="e.g. 2,400" required /></label>
      <label className="estimate-honeypot" aria-hidden="true"><span>Leave this field empty</span><input name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
    {error && <p className="estimate-error" role="alert">{error}</p>}
    <p className="estimate-consent">By submitting, you agree we may contact you about this project. See our <a href="/privacy">privacy notice</a>.</p>
    <button className="estimate-submit" disabled={submitting}>{submitting ? "Sending request…" : "Request my estimate"}<ArrowRight size={16} /></button>
  </form>;
}

export function trackCallClick(placement: string) {
  track("call_click", { placement });
}