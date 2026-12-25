import type { AuditReport } from "./shared";

export function auditCurrentPage(): AuditReport {
  const links = [...document.querySelectorAll<HTMLAnchorElement>("a")];
  const images = [...document.images];
  const headings = [...document.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6")];
  const landmarks = ["header", "nav", "main", "footer", "aside", "form"]
    .filter(tag => document.querySelector(tag) !== null);
  return {
    url: location.href,
    title: document.title,
    capturedAt: new Date().toISOString(),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    headings: headings.map(node => ({
      level: Number(node.tagName.slice(1)),
      text: (node.innerText || "").trim().slice(0, 240)
    })),
    links: {
      total: links.length,
      external: links.filter(link => {
        try { return new URL(link.href).origin !== location.origin; } catch { return false; }
      }).length,
      missingHref: links.filter(link => !link.getAttribute("href")).length
    },
    images: {
      total: images.length,
      missingAlt: images.filter(image => !image.hasAttribute("alt")).length,
      broken: images.filter(image => image.complete && image.naturalWidth === 0).length
    },
    forms: document.forms.length,
    buttons: document.querySelectorAll("button,[role=button],input[type=button],input[type=submit]").length,
    landmarks,
    documentLanguage: document.documentElement.lang || "not set"
  };
}

export function highlightElement(selector: string): number {
  const elements = [...document.querySelectorAll<HTMLElement>(selector)].slice(0, 100);
  elements.forEach(element => {
    element.dataset.stitchControlOutline = "true";
    element.style.outline = "2px solid #4f8cff";
    element.style.outlineOffset = "2px";
  });
  return elements.length;
}

export function clearHighlights(): void {
  document.querySelectorAll<HTMLElement>('[data-stitch-control-outline="true"]').forEach(element => {
    element.style.removeProperty("outline");
    element.style.removeProperty("outline-offset");
    delete element.dataset.stitchControlOutline;
  });
}

const contentScriptGlobal = globalThis as typeof globalThis & { __stitchControlContentReady?: boolean };
if (!contentScriptGlobal.__stitchControlContentReady) {
  contentScriptGlobal.__stitchControlContentReady = true;
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    try {
      if (message?.type === "AUDIT_PAGE") sendResponse({ ok: true, report: auditCurrentPage() });
      if (message?.type === "HIGHLIGHT") sendResponse({ ok: true, count: highlightElement(String(message.selector || "*")) });
      if (message?.type === "CLEAR_HIGHLIGHTS") { clearHighlights(); sendResponse({ ok: true }); }
    } catch (error) {
      sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    return false;
  });
}