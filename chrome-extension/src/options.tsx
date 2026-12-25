import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Save, ShieldCheck, PlugZap } from "lucide-react";
import "./style.css";

const accounts = [
  { id: "google_stitch_beanie-coli", label: "Fourth Google Stitch (default)" },
  { id: "google_stitch_pizzle-relace", label: "Third Google Stitch" },
  { id: "google_stitch_achtel-javer", label: "Second Google Stitch" },
  { id: "google_stitch_unvest-crass", label: "APEX Google Stitch" }
];

function Options() {
  const [bridge, setBridge] = useState("");
  const [account, setAccount] = useState(accounts[0].id);
  const [saved, setSaved] = useState(false);
  const [permission, setPermission] = useState("Bridge origin permission not requested.");
  useEffect(() => {
    chrome.storage.sync.get({ stitchBridgeUrl: "", stitchAccount: accounts[0].id }).then(data => {
      setBridge(String(data.stitchBridgeUrl || ""));
      setAccount(String(data.stitchAccount || accounts[0].id));
    });
  }, []);
  async function save() {
    const value = bridge.trim().replace(/\/$/, "");
    let origin = "";
    if (value) {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
          alert("Use HTTPS for the secure connector."); return;
        }
        origin = parsed.origin;
      } catch { alert("Enter a valid bridge URL."); return; }
      const granted = await chrome.permissions.request({ origins: [origin + "/*"] });
      if (!granted) { setPermission("Permission was not granted. The bridge cannot be contacted."); return; }
      setPermission("Permission granted for " + origin);
    }
    await chrome.storage.sync.set({ stitchBridgeUrl: value, stitchAccount: account });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }
  return <main className="settings-page">
    <div className="eyebrow">CONFIGURATION</div><h1>Extension settings</h1>
    <p className="muted">Select the authorized Stitch account and configure your separately deployed secure bridge. Your ChatGPT Stitch connection is not automatically exposed to Chrome extensions.</p>
    <label>Google Stitch account</label>
    <select value={account} onChange={e => setAccount(e.target.value)}>
      {accounts.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
    </select>
    <label>Secure bridge URL</label><input value={bridge} onChange={e => setBridge(e.target.value)} placeholder="https://your-secure-bridge.example.com"/>
    <button className="primary" onClick={save}><Save size={16}/> Save and authorize origin</button>
    {saved && <p className="success">Settings saved.</p>}
    <div className="notice"><ShieldCheck size={18}/> {permission} Credentials must remain server-side. No API keys or tokens belong in this extension.</div>
    <h2>Bridge prerequisites</h2>
    <p className="muted">The bridge must expose /v1/health and the documented /v1/stitch endpoints. A successful connection check is required before project data is displayed.</p>
    <div className="notice"><PlugZap size={18}/> See chrome-extension/bridge/README.md in the repository for the API and security contract.</div>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Options/>);
