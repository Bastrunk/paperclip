"use client";

import { useEffect, useState } from "react";

const CONSENT_KEY = "autolead-analytics-consent";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: ((...args: unknown[]) => void) & { queue?: unknown[][]; loaded?: boolean; version?: string };
};

function loadAnalytics() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const adDestination = process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_SEND_TO?.split("/")[0];
  const callDestination = process.env.NEXT_PUBLIC_GOOGLE_ADS_CALL_CLICK_SEND_TO?.split("/")[0];
  const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const firstId = measurementId || adDestination || callDestination;
  if (!firstId && !metaPixelId) return;

  const analyticsWindow = window as AnalyticsWindow;
  if (firstId) {
    analyticsWindow.dataLayer ??= [];
    analyticsWindow.gtag ??= (...args: unknown[]) => analyticsWindow.dataLayer?.push(args);
    analyticsWindow.gtag("consent", "update", { analytics_storage: "granted", ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" });
    analyticsWindow.gtag("js", new Date());
    if (measurementId) analyticsWindow.gtag("config", measurementId);
    if (adDestination && adDestination !== measurementId) analyticsWindow.gtag("config", adDestination);
    if (callDestination && callDestination !== measurementId && callDestination !== adDestination) analyticsWindow.gtag("config", callDestination);
  }
  if (firstId && !document.querySelector("script[data-autolead-analytics]")) {
    const script = document.createElement("script");
    script.async = true;
    script.dataset.autoleadAnalytics = "true";
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(firstId)}`;
    document.head.appendChild(script);
  }
  if (metaPixelId && !document.querySelector("script[data-autolead-meta-pixel]")) {
    const fbq = ((...args: unknown[]) => fbq.queue?.push(args)) as NonNullable<AnalyticsWindow["fbq"]>;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    analyticsWindow.fbq ??= fbq;
    analyticsWindow.fbq("init", metaPixelId);
    analyticsWindow.fbq("track", "PageView");
    const script = document.createElement("script");
    script.async = true;
    script.dataset.autoleadMetaPixel = "true";
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
}

export function ConsentManager() {
  const [choice, setChoice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const configured = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_SEND_TO || process.env.NEXT_PUBLIC_GOOGLE_ADS_CALL_CLICK_SEND_TO || process.env.NEXT_PUBLIC_META_PIXEL_ID);

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_KEY);
    setChoice(stored);
    if (stored === "granted") loadAnalytics();
  }, []);

  function choose(value: "granted" | "denied") {
    localStorage.setItem(CONSENT_KEY, value);
    setChoice(value);
    if (value === "granted") {
      loadAnalytics();
    } else {
      const gtag = (window as AnalyticsWindow).gtag;
      gtag?.("consent", "update", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    }
  }

  if (!configured) return null;
  if (choice !== null && !editing) {
    return <button type="button" className="consent-preferences" onClick={() => setEditing(true)}>Privacy choices</button>;
  }
  return <aside className="consent-banner" aria-label="Analytics preferences">
    <div><strong>Privacy choices</strong><p>With your permission, we use analytics and ad conversion tags to understand which marketing brings project requests. Read our <a href="/privacy">privacy notice</a>.</p></div>
    <div className="consent-actions">
      <button type="button" className="consent-decline" onClick={() => choose("denied")}>Only necessary</button>
      <button type="button" className="consent-accept" onClick={() => choose("granted")}>Allow analytics</button>
      {choice !== null && <button type="button" className="consent-decline" onClick={() => setEditing(false)}>Close</button>}
    </div>
  </aside>;
}