export type AuditReport = {
  url: string; title: string; capturedAt: string;
  viewport: { width: number; height: number };
  headings: Array<{ level: number; text: string }>;
  links: { total: number; external: number; missingHref: number };
  images: { total: number; missingAlt: number; broken: number };
  forms: number; buttons: number; landmarks: string[]; documentLanguage: string;
};
export type Settings = { stitchBridgeUrl: string; stitchAccount: string };
export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.sync.get({ stitchBridgeUrl: "", stitchAccount: "google_stitch_beanie-coli" });
  return { stitchBridgeUrl: String(stored.stitchBridgeUrl || ""), stitchAccount: String(stored.stitchAccount || "google_stitch_beanie-coli") };
}
export function downloadJson(filename: string, data: unknown): Promise<void> {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    chrome.downloads.download({ url, filename, saveAs: true }, id => {
      const error = chrome.runtime.lastError;
      URL.revokeObjectURL(url);
      if (error) reject(new Error(error.message));
      else if (id === undefined) reject(new Error("Download was not started."));
      else resolve();
    });
  });
}
