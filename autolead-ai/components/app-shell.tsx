"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Activity, Bell, BarChart3, Building2, ClipboardList, Layers3, Settings, Sparkles } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

const navigation = [
  { href: "/command", label: "Command center", icon: BarChart3 },
  { href: "/campaigns", label: "Ad review", icon: Layers3 },
  { href: "/leads", label: "Lead pipeline", icon: ClipboardList },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [businessName, setBusinessName] = useState("RynTek Epoxy");
  const active = navigation.find((item) => item.href === pathname)?.label ?? "Command center";

  useEffect(() => {
    void fetch("/api/settings", { cache: "no-store" }).then(async (response) => {
      if (response.ok) setBusinessName((await response.json() as { settings: { businessName: string } }).settings.businessName);
    });
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/command">
          <span className="brand-mark"><Activity size={19} strokeWidth={2.4} /></span>
          <span><span className="brand-name">AutoLead AI</span><span className="brand-caption">Growth command</span></span>
        </Link>
        <p className="nav-label">Workspace</p>
        <nav className="nav-list" aria-label="Main navigation">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`nav-link${pathname === href ? " active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="tenant-card">
          <div className="tenant-kicker">Active business</div>
          <div className="tenant-name">{businessName}</div>
          <div className="tenant-location">Active workspace</div>
        </div>
        <div className="profile">
          <span className="avatar">RT</span><span><span className="profile-name">RynTek team</span><span className="profile-role">Business operator</span></span>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">{businessName} <span aria-hidden="true"> / </span> <strong>{active}</strong></div>
          <div className="top-actions"><div className="live-indicator"><span className="live-dot" /><span>Demo data · synced just now</span></div><button className="icon-button" title="Notifications" aria-label="Notifications"><Bell size={15} /></button></div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}

export function PageFrame({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

export function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow"><Sparkles size={13} />{eyebrow}</div><h1 className="page-title">{title}</h1><p className="page-subtitle">{subtitle}</p></div>{action}</div>;
}

export function PanelHeading({ title, caption, trailing }: { title: string; caption?: string; trailing?: ReactNode }) {
  return <div className="panel-heading"><div><div className="panel-title">{title}</div>{caption && <div className="panel-caption">{caption}</div>}</div>{trailing}</div>;
}

export function Metric({ label, value, foot, icon, saved = false }: { label: string; value: string; foot: string; icon: ReactNode; saved?: boolean }) {
  return <div className={`metric-card${saved ? " saved" : ""}`}><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><div className="metric-value">{value}</div><div className="metric-foot"><span className="positive">{foot.split(" · ")[0]}</span><span>·</span><span>{foot.split(" · ")[1]}</span></div></div>;
}

export function Toast({ message }: { message: string }) {
  return <div className="toast" role="status">{message}</div>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className="notice"><Building2 size={16} /> <span>{children}</span></div>;
}