import React from "react";
import { createRoot } from "react-dom/client";
import { PanelsRightBottom, Settings2 } from "lucide-react";
import "./style.css";

function Popup() {
  return <div className="popup">
    <div className="brand-mark">S</div><h2>Stitch Control</h2>
    <p className="muted">Open your website management workspace.</p>
    <button className="primary full" onClick={() => chrome.runtime.sendMessage({ type: "OPEN_SIDE_PANEL" })}><PanelsRightBottom size={16}/> Open side panel</button>
    <button className="secondary full" onClick={() => chrome.runtime.openOptionsPage()}><Settings2 size={16}/> Settings</button>
  </div>;
}
createRoot(document.getElementById("root")!).render(<Popup/>);