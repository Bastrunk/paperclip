"use client";

import { MessageCircle, Phone } from "lucide-react";

export function PhoneLink({ phone, label, placement, className }: { phone: string; label: string; placement: string; className: string }) {
  function track() {
    if (window.localStorage.getItem("autolead-analytics-consent") !== "granted") return;
    const analyticsWindow = window as Window & { gtag?: (command: string, event: string, values: Record<string, string>) => void; fbq?: (...args: unknown[]) => void };
    const gtag = analyticsWindow.gtag;
    gtag?.("event", "call_click", { placement });
    const callDestination = process.env.NEXT_PUBLIC_GOOGLE_ADS_CALL_CLICK_SEND_TO;
    if (callDestination) gtag?.("event", "conversion", { send_to: callDestination });
    analyticsWindow.fbq?.("trackCustom", "CallClick", { placement });
  }

  return <a className={className} href={`tel:${phone}`} aria-label={`Call ${phone}`} onClick={track}><Phone size={15} />{label}</a>;
}

export function SmsLink({ phone, label = "Text us", className }: { phone: string; label?: string; className: string }) {
  function track() {
    if (window.localStorage.getItem("autolead-analytics-consent") !== "granted") return;
    const analyticsWindow = window as Window & { gtag?: (command: string, event: string, values: Record<string, string>) => void; fbq?: (...args: unknown[]) => void };
    analyticsWindow.gtag?.("event", "text_click", { placement: "sms_link" });
    analyticsWindow.fbq?.("trackCustom", "TextClick");
  }

  return <a className={className} href={`sms:${phone}`} aria-label={`Text ${phone}`} onClick={track}><MessageCircle size={15} />{label}</a>;
}