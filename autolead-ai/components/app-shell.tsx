"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  Bell,
  BarChart3,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Command,
  Layers3,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const navigation = [
  { href: "/command", label: "Command center", icon: BarChart3 },
  { href: "/campaigns", label: "Ad review", icon: Layers3 },
  { href: "/leads", label: "Lead pipeline", icon: ClipboardList },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [businessName, setBusinessName] = useState("RynTek Epoxy");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [themeMounted, setThemeMounted] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const isDarkTheme = themeMounted && resolvedTheme === "dark";
  const active = navigation.find((item) => item.href === pathname)?.label ?? "Command center";
  const filteredNavigation = useMemo(
    () => navigation.filter((item) => `${item.label} ${item.href}`.toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  useEffect(() => {
    void fetch("/api/settings", { cache: "no-store" }).then(async (response) => {
      if (response.ok) setBusinessName((await response.json() as { settings: { businessName: string } }).settings.businessName);
    });
  }, []);

  useEffect(() => setThemeMounted(true), []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
        setQuery("");
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  function closeMobileMenu() {
    setMobileOpen(false);
  }

  return (
    <div className={`app-shell${collapsed ? " sidebar-collapsed" : ""}`}>
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation menu" onClick={closeMobileMenu} />}
      <aside className={`sidebar${mobileOpen ? " mobile-open" : ""}`} aria-label="Application sidebar">
        <Link className="brand" href="/command" onClick={closeMobileMenu}>
          <span className="brand-mark"><Activity size={19} strokeWidth={2.4} /></span>
          <span className="brand-copy"><span className="brand-name">AutoLead AI</span><span className="brand-caption">Growth command</span></span>
        </Link>
        <details className="workspace-switcher">
          <summary aria-label={`${businessName} workspace menu`}>
            <span className="workspace-avatar">{businessName.slice(0, 1).toUpperCase()}</span>
            <span className="workspace-copy"><span className="workspace-kicker">Workspace</span><span className="workspace-name">{businessName}</span></span>
            <ChevronDown className="workspace-chevron" size={14} />
          </summary>
          <div className="workspace-menu">
            <span className="workspace-menu-title">{businessName}</span>
            <span className="workspace-menu-detail">Single-business deployment</span>
            <Link href="/settings" onClick={closeMobileMenu}><Settings size={13} />Workspace settings</Link>
          </div>
        </details>
        <p className="nav-label">Workspace</p>
        <nav className="nav-list" aria-label="Main navigation">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={closeMobileMenu} className={`nav-link${pathname === href ? " active" : ""}`} aria-current={pathname === href ? "page" : undefined} title={collapsed ? label : undefined}>
              <Icon size={17} strokeWidth={1.8} /><span className="nav-link-label">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="system-status"><span className="system-status-dot" /><span className="system-status-copy">Demo workspace</span><span className="status">Ready</span></div>
        <button className="theme-toggle sidebar-theme" onClick={() => setTheme(isDarkTheme ? "light" : "dark")} aria-label={`Switch to ${isDarkTheme ? "light" : "dark"} mode`} aria-pressed={isDarkTheme}>
          {isDarkTheme ? <Sun size={15} /> : <Moon size={15} />}<span className="theme-toggle-label">{isDarkTheme ? "Light mode" : "Dark mode"}</span>
        </button>
        <div className="profile">
          <span className="avatar">RT</span><span className="profile-copy"><span className="profile-name">RynTek team</span><span className="profile-role">Business operator</span></span>
        </div>
        <button className="sidebar-collapse" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          <span className="sidebar-collapse-label">Collapse</span>
        </button>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu-button" onClick={() => setMobileOpen(true)} aria-label="Open navigation menu"><Menu size={18} /></button>
          <div className="breadcrumb"><span>{businessName}</span><span aria-hidden="true"> / </span><strong>{active}</strong></div>
          <div className="top-actions">
            <button className="command-trigger" onClick={() => { setSearchOpen(true); setQuery(""); }} aria-label="Search pages">
              <Search size={14} /><span>Search</span><kbd><Command size={10} /> K</kbd>
            </button>
            <div className="live-indicator"><span className="live-dot" /><span>Demo data · synced just now</span></div>
            <Link className="icon-button notification-button" href="/campaigns" title="Review pending ads" aria-label="Review pending ad notifications"><Bell size={15} /><span className="notification-dot" /></Link>
          </div>
        </header>
        <main>{children}</main>
      </div>
      {searchOpen && (
        <div className="command-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <section className="command-dialog" role="dialog" aria-modal="true" aria-label="Search pages">
            <div className="command-search-row">
              <Search size={17} />
              <input id="command-search" ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages…" aria-label="Search pages" />
              <button className="icon-button" onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={15} /></button>
            </div>
            <div className="command-results-label">Pages</div>
            <nav className="command-results" aria-label="Search results">
              {filteredNavigation.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setSearchOpen(false)} className="command-result">
                  <Icon size={16} /><span>{label}</span><span className="command-result-shortcut">Open</span>
                </Link>
              ))}
              {filteredNavigation.length === 0 && <div className="command-empty">No pages found for “{query}”.</div>}
            </nav>
            <div className="command-footer"><span><kbd>Esc</kbd> to close</span><span>AutoLead workspace</span></div>
          </section>
        </div>
      )}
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

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";
  return (
    <button className="theme-toggle standalone-theme-toggle" onClick={() => setTheme(isDark ? "light" : "dark")} aria-label={`Switch to ${isDark ? "light" : "dark"} mode`} aria-pressed={isDark}>
      {isDark ? <Sun size={15} /> : <Moon size={15} />}
      <span>{isDark ? "Light mode" : "Dark mode"}</span>
    </button>
  );
}
