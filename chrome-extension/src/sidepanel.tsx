import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, ArrowUpRight, Download, Eye, FileCode2, Globe, Layers3, RefreshCw, ScanSearch, Settings2, ShieldCheck, Sparkles, PlugZap } from "lucide-react";
import type { AuditReport } from "./shared";
import { downloadJson, getSettings } from "./shared";
import { checkBridge, listProjects, listScreens, generateScreen, editScreens, downloadProjectArchive, type StitchProject, type StitchScreen } from "./stitch";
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
  const [bridgeState, setBridgeState] = useState("Not checked");
  const [projects, setProjects] = useState<StitchProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<StitchProject | null>(null);
  const [screens, setScreens] = useState<StitchScreen[]>([]);
  const [selectedScreenIds, setSelectedScreenIds] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("");
  const [editPrompt, setEditPrompt] = useState("");
  const [stitchBusy, setStitchBusy] = useState(false);

  async function currentTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || !/^https?:/.test(tab.url)) throw new Error("Open a normal website tab first.");
    return tab;
  }
  async function ensureContentScript(tabId: number) {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => Boolean((globalThis as typeof globalThis & { __stitchControlContentReady?: boolean }).__stitchControlContentReady)
    });
    if (!result?.result) {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    }
  }
  async function runAudit() {
    setBusy(true); setStatus("Inspecting active page…");
    try {
      const tab = await currentTab();
      await ensureContentScript(tab.id!);
      const response = await chrome.tabs.sendMessage(tab.id!, { type: "AUDIT_PAGE" });
      if (!response?.ok) throw new Error(response?.error || "Audit failed.");
      setReport(response.report); setStatus("Audit complete"); setActive("audit");
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  async function highlight() {
    try {
      const tab = await currentTab();
      await ensureContentScript(tab.id!);
      const result = await chrome.tabs.sendMessage(tab.id!, { type: "HIGHLIGHT", selector });
      setStatus(result?.ok ? `Highlighted ${result.count} matching elements` : "Could not highlight elements");
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
  }
  async function clear() {
    try {
      const tab = await currentTab();
      await ensureContentScript(tab.id!);
      await chrome.tabs.sendMessage(tab.id!, { type: "CLEAR_HIGHLIGHTS" });
      setStatus("Temporary highlights cleared");
    } catch { setStatus("No active inspection session"); }
  }
  async function connectStitch() {
    setStitchBusy(true); setBridgeState("Checking bridge…");
    try {
      const settings = await getSettings();
      const health = await checkBridge(settings);
      if (health.status !== "ok") throw new Error("Bridge health check did not return ready status.");
      setBridgeState("Connected · " + health.service);
      const rows = await listProjects(settings, settings.stitchAccount);
      setProjects(rows); setSelectedProject(null); setScreens([]);
      setStatus(`Loaded ${rows.length} projects from selected Stitch account`);
    } catch (error) {
      setBridgeState("Not connected");
      setStatus(error instanceof Error ? error.message : String(error));
    } finally { setStitchBusy(false); }
  }
  async function openProject(project: StitchProject) {
    setStitchBusy(true); setSelectedProject(project); setScreens([]); setSelectedScreenIds([]);
    try {
      const settings = await getSettings();
      const projectId = project.name.split("/").pop() || "";
      const rows = await listScreens(settings, settings.stitchAccount, projectId);
      setScreens(rows); setStatus(`Loaded ${rows.length} screens`);
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
    finally { setStitchBusy(false); }
  }
  async function generate() {
    if (!selectedProject || !prompt.trim()) return;
    setStitchBusy(true); setStatus("Sending one screen-generation request…");
    try {
      const settings = await getSettings();
      const projectId = selectedProject.name.split("/").pop() || "";
      const result = await generateScreen(settings, settings.stitchAccount, projectId, prompt.trim(), "MOBILE");
      if (result.clarification) setStatus("Stitch needs clarification: " + result.clarification);
      else {
        const rows = await listScreens(settings, settings.stitchAccount, projectId);
        setScreens(rows); setPrompt(""); setStatus("Generation request completed; refreshed screen inventory.");
      }
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
    finally { setStitchBusy(false); }
  }
  async function editSelected() {
    if (!selectedProject || !selectedScreenIds.length || !editPrompt.trim()) return;
    setStitchBusy(true); setStatus("Sending one edit request for selected screens…");
    try {
      const settings = await getSettings();
      const projectId = selectedProject.name.split("/").pop() || "";
      const result = await editScreens(settings, settings.stitchAccount, projectId, selectedScreenIds, editPrompt.trim(), "MOBILE");
      if (result.clarification) setStatus("Stitch needs clarification: " + result.clarification);
      else {
        const rows = await listScreens(settings, settings.stitchAccount, projectId);
        setScreens(rows); setSelectedScreenIds([]); setEditPrompt("");
        setStatus("Edit request completed; refreshed screen inventory.");
      }
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
    finally { setStitchBusy(false); }
  }
  async function exportProject() {
    if (!selectedProject) return;
    setStitchBusy(true); setStatus("Preparing project archive…");
    try {
      const settings = await getSettings();
      const projectId = selectedProject.name.split("/").pop() || "";
      await downloadProjectArchive(settings, settings.stitchAccount, projectId);
      setStatus("Project archive download started.");
    } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
    finally { setStitchBusy(false); }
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
        <div className="metric-row"><span>Stitch bridge</span><b>{bridgeState}</b></div>
      </>}
      {active === "audit" && <>
        <div className="eyebrow">DIAGNOSTICS</div><h1>Website audit</h1>
        <button className="primary full" disabled={busy} onClick={runAudit}><RefreshCw size={15}/> {busy ? "Auditing…" : "Refresh audit"}</button>
        {report ? <><div className="metrics">
          <Metric label="Headings" value={report.headings.length}/><Metric label="Links" value={report.links.total}/><Metric label="Images" value={report.images.total}/><Metric label="Forms" value={report.forms}/>
        </div>
        <div className="report-list">
          <Report label="Images missing alt text" value={report.images.missingAlt}/><Report label="Broken images" value={report.images.broken}/>
          <Report label="Links without href" value={report.links.missingHref}/><Report label="External links" value={report.links.external}/>
          <Report label="Document language" value={report.documentLanguage}/><Report label="Landmark elements" value={report.landmarks.join(", ") || "None detected"}/>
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
        <div className="bridge-card">
          <div><b>Secure Stitch bridge</b><small>{bridgeState}</small></div>
          <button className="secondary" disabled={stitchBusy} onClick={connectStitch}><PlugZap size={14}/>{stitchBusy ? "Working…" : "Connect / refresh"}</button>
        </div>
        {!projects.length && <div className="empty"><Sparkles size={26}/><b>No project data loaded</b><span>Configure your bridge in Settings, then connect. The extension will only show live data returned by your bridge.</span><button className="secondary" onClick={() => chrome.runtime.openOptionsPage()}>Open settings <ArrowUpRight size={14}/></button></div>}
        {projects.length > 0 && <div className="project-list">
          <div className="section-heading">PROJECTS · {projects.length}</div>
          {projects.map(project => <button className={selectedProject?.name === project.name ? "project-card selected" : "project-card"} key={project.name} onClick={() => openProject(project)}>
            <b>{project.title || "Untitled Stitch project"}</b><small>{project.device_type || "Device not specified"} · {project.visibility || "Access not specified"}</small>
            <span>{project.screen_instances?.length ?? "—"} screens · Updated {project.update_time ? new Date(project.update_time).toLocaleDateString() : "date unavailable"}</span>
          </button>)}
        </div>}
        {selectedProject && <div className="screen-workspace">
          <div className="section-heading">SCREENS · {screens.length}</div>
          <h2>{selectedProject.title || "Selected project"}</h2>
          <button className="secondary full" disabled={stitchBusy} onClick={exportProject}><Download size={15}/> Export project HTML archive (.zip)</button>
          {screens.map(screen => <div className="screen-row" key={screen.id}>
            <label className="screen-select"><input type="checkbox" checked={selectedScreenIds.includes(screen.id)} disabled={!selectedScreenIds.includes(screen.id) && selectedScreenIds.length >= 20} onChange={e => setSelectedScreenIds(current => e.target.checked ? [...current, screen.id] : current.filter(id => id !== screen.id))}/><span>{screen.label || screen.id}</span></label>
            <small>{screen.width || "?"} × {screen.height || "?"}</small>
          </div>)}
          <label>Edit selected screens ({selectedScreenIds.length}/20)</label>
          <textarea rows={3} value={editPrompt} onChange={e => setEditPrompt(e.target.value)} placeholder="Describe one consistent change to apply to selected screens."/>
          <button className="secondary full" disabled={stitchBusy || !selectedScreenIds.length || !editPrompt.trim()} onClick={editSelected}>Apply edit to selected screens</button>
          <label>Generate a new mobile screen</label>
          <textarea rows={4} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe one screen to generate. Keep the scope bounded."/>
          <button className="primary full" disabled={stitchBusy || !prompt.trim()} onClick={generate}><Sparkles size={15}/> Generate screen in selected project</button>
          <p className="muted">Generation may consume provider credits. The request is sent once after you press the button.</p>
        </div>}
      </>}
      {active === "projects" && <>
        <div className="eyebrow">PROJECT OPERATIONS</div><h1>Projects & exports</h1>
        <div className="empty"><FileCode2 size={26}/><b>Export workspace</b><span>Audit reports can be exported now. Stitch project export and backup packaging require bridge file-transfer endpoints and are not yet enabled.</span></div>
      </>}
      {active === "integrations" && <>
        <div className="eyebrow">CONNECTED SERVICES</div><h1>Integrations</h1>
        {["Google Stitch MCP bridge","GitHub repositories","Google AI Studio","Hosting / CMS"].map(name => <div className="integration-row" key={name}><div><b>{name}</b><small>{name.startsWith("Google Stitch") ? bridgeState : "Not connected"}</small></div><span className="tag">SETUP REQUIRED</span></div>)}
      </>}
    </main>
    <footer><span>STITCH CONTROL CENTRE</span><span>v0.2.0 · Local-first</span></footer>
  </div>;
}
function Metric({label,value}:{label:string;value:string|number}) { return <div className="metric"><strong>{value}</strong><span>{label}</span></div>; }
function Report({label,value}:{label:string;value:string|number}) { return <div className="report-item"><span>{label}</span><b>{value}</b></div>; }
createRoot(document.getElementById("root")!).render(<App/>);
