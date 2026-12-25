import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Save, ShieldCheck } from "lucide-react";
import "./style.css";

function Options() {
  const [bridge, setBridge] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => { chrome.storage.sync.get({ stitchBridgeUrl: "" }).then(data => setBridge(String(data.stitchBridgeUrl || ""))); }, []);
  async function save() {
    const value = bridge.trim().replace(/\/$/, "");
    if (value && !/^https:\/\//i.test(value)) { alert("Use an HTTPS endpoint for the secure connector."); return; }
    await chrome.storage.sync.set({ stitchBridgeUrl: value });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  }
  return <main className="settings-page">
    <div className="eyebrow">CONFIGURATION</div><h1>Extension settings</h1>
    <p className="muted">Configure a trusted backend that exposes your authenticated Stitch MCP operations. Do not paste API keys or access tokens into this extension.</p>
    <label>Stitch MCP bridge URL</label><input value={bridge} onChange={e => setBridge(e.target.value)} placeholder="https://your-secure-bridge.example.com"/>
    <button className="primary" onClick={save}><Save size={16}/> Save settings</button>
    {saved && <p className="success">Settings saved.</p>}
    <div className="notice"><ShieldCheck size={18}/> Credentials must remain server-side. Use an authenticated, allowlisted HTTPS bridge with per-user authorization.</div>
    <h2>Permissions</h2><p className="muted">The extension requests website access only when you run an inspection on a tab. You can manage site access in Chrome's extension settings.</p>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Options/>);