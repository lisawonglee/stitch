import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, ArrowUpRight, Download, Eye, FileCode2, Globe, Layers3, RefreshCw, ScanSearch, Settings2, ShieldCheck, Sparkles } from "lucide-react";
import type { AuditReport } from "./shared";
import { downloadJson } from "./shared";
import "./style.css";

const sections = [
  { id: "overview", label: "Overview", icon: Layers3 },
  { id: "audit", label: "Website audit", icon: ScanSearch },
  { id: "editor", label: "Visual inspector", icon: Eye },
  { id: "stitch", label: "Google Stitch", icon: Sparkles },
  { id: "projects", label: "Projects & exports", icon: Download },
  { id: "integrations", label: "Integrations", icon: Globe }
] as const;

function App() {
  const [active, setActive] = useState<string>("overview");
  const [report, setReport] = useState<AuditReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [selector, setSelector] = useState("main");

  async function currentTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || !/^https?:/.test(tab.url)) throw new Error("Open a normal website tab first.");
    return tab;
  }

  async function runAudit() {
    setBusy(true); setStatus("Inspecting active page…");
    try {
      const tab = await currentTab();
      await chrome.scripting.executeScript({ target: { tabId: tab.id! }, files: ["content.js"] });
      const response = await chrome.tabs.sendMessage(tab.id!, { type: "AUDIT_PAGE" });
      if (!response?.ok) throw new Error(response?.error || "Audit failed.");
      setReport(response.report);
      setStatus("Audit complete");
      setActive("audit");
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }

  async function highlight() {
    try {
      const tab = await currentTab();
      await chrome.scripting.executeScript({ target: { tabId: tab.id! }, files: ["content.js"] });
      const result = await chrome.tabs.sendMessage(tab.id!, { type: "HIGHLIGHT", selector });
      setStatus(result?.ok ? `Highlighted ${result.count} matching elements` : "Could not highlight elements");
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
  }

  async function clear() {
    try {
      const tab = await currentTab();
      await chrome.tabs.sendMessage(tab.id!, { type: "CLEAR_HIGHLIGHTS" });
      setStatus("Temporary highlights cleared");
    } catch { setStatus("No active inspection session"); }
  }

  return <div className="shell">
    <header className="topbar">
      <div className="brand-mark">S</div>
      <div><strong>STITCH CONTROL</strong><small>WEBSITE INTELLIGENCE</small></div>
      <button className="icon-button" title="Settings" onClick={() => chrome.runtime.openOptionsPage()}><Settings2 size={17}/></button>
    </header>
    <div className="statusline"><span className="pulse"/>{status}</div>
    <nav className="nav">
      {sections.map(item => <button key={item.id} className={active === item.id ? "nav-item active" : "nav-item"} onClick={() => setActive(item.id)}><item.icon size={16}/><span>{item.label}</span></button>)}
    </nav>
    <main className="content">
      {active === "overview" && <>
        <div className="eyebrow">CONTROL ROOM</div><h1>Website workspace</h1>
        <p className="muted">Inspect the active tab, review issues and prepare controlled changes.</p>
        <div className="hero-card"><div className="hero-icon"><Activity size={20}/></div><div><b>Active page inspection</b><p>Run a local audit of the current browser tab.</p></div><button className="primary" disabled={busy} onClick={runAudit}>{busy ? "Working…" : "Run audit"}</button></div>
        <div className="quick-grid">
          <button className="quick-card" onClick={() => setActive("audit")}><ScanSearch/><b>Audit report</b><small>Structure and accessibility signals</small></button>
          <button className="quick-card" onClick={() => setActive("editor")}><Eye/><b>Visual inspector</b><small>Highlight page elements</small></button>
        </div>
        <div className="section-heading">WORKSPACE STATUS</div>
        <div className="metric-row"><span>Latest audit</span><b>{report ? new Date(report.capturedAt).toLocaleTimeString() : "Not run"}</b></div>
        <div className="metric-row"><span>Stitch bridge</span><b>Not configured</b></div>
      </>}
      {active === "audit" && <>
        <div className="eyebrow">DIAGNOSTICS</div><h1>Website audit</h1>
        <button className="primary full" disabled={busy} onClick={runAudit}><RefreshCw size={15}/> {busy ? "Auditing…" : "Refresh audit"}</button>
        {report ? <><div className="metrics">
          <Metric label="Headings" value={report.headings.length}/><Metric label="Links" value={report.links.total}/><Metric label="Images" value={report.images.total}/><Metric label="Forms" value={report.forms}/>
        </div>
        <div className="report-list">
          <Report label="Images missing alt text" value={report.images.missingAlt}/>
          <Report label="Broken images" value={report.images.broken}/>
          <Report label="Links without href" value={report.links.missingHref}/>
          <Report label="External links" value={report.links.external}/>
          <Report label="Document language" value={report.documentLanguage}/>
          <Report label="Landmark elements" value={report.landmarks.join(", ") || "None detected"}/>
        </div>
        <button className="secondary full" onClick={() => downloadJson("stitch-control-audit.json", report)}><Download size={15}/> Export audit JSON</button>
        </> : <div className="empty"><ScanSearch size={26}/><b>No audit available</b><span>Run an audit to inspect the current page.</span></div>}
      </>}
      {active === "editor" && <>
        <div className="eyebrow">LIVE PAGE TOOLS</div><h1>Visual inspector</h1>
        <p className="muted">Temporary highlights are applied only in the current tab. They do not publish website changes.</p>
        <label>CSS selector</label><input value={selector} onChange={e => setSelector(e.target.value)} placeholder="main, header, .hero"/>
        <button className="primary full" onClick={highlight}><Eye size={15}/> Highlight matching elements</button>
        <button className="secondary full" onClick={clear}>Clear temporary highlights</button>
        <div className="notice"><ShieldCheck size={17}/> Permanent source or CMS editing requires an authorized repository, CMS or hosting connection.</div>
      </>}
      {active === "stitch" && <>
        <div className="eyebrow">DESIGN OPERATIONS</div><h1>Google Stitch</h1>
        <div className="empty"><Sparkles size={26}/><b>Stitch connector not configured</b><span>Connect a secure Stitch MCP bridge in Settings to list projects and screens. The extension does not scrape private Stitch account data.</span><button className="secondary" onClick={() => chrome.runtime.openOptionsPage()}>Configure connection <ArrowUpRight size={14}/></button></div>
      </>}
      {active === "projects" && <>
        <div className="eyebrow">PROJECT OPERATIONS</div><h1>Projects & exports</h1>
        <div className="empty"><FileCode2 size={26}/><b>Local export workspace</b><span>Audit reports can be exported now. Full project packaging will be enabled as repository and Stitch connectors are configured.</span></div>
      </>}
      {active === "integrations" && <>
        <div className="eyebrow">CONNECTED SERVICES</div><h1>Integrations</h1>
        {["Google Stitch MCP bridge","GitHub repositories","Google AI Studio","Hosting / CMS"].map(name => <div className="integration-row" key={name}><div><b>{name}</b><small>Not connected</small></div><span className="tag">SETUP REQUIRED</span></div>)}
      </>}
    </main>
    <footer><span>STITCH CONTROL CENTRE</span><span>v0.1.0 · Local-first</span></footer>
  </div>;
}

function Metric({label,value}:{label:string;value:string|number}) { return <div className="metric"><strong>{value}</strong><span>{label}</span></div>; }
function Report({label,value}:{label:string;value:string|number}) { return <div className="report-item"><span>{label}</span><b>{value}</b></div>; }

createRoot(document.getElementById("root")!).render(<App/>);