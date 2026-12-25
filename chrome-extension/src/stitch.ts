import type { Settings } from "./shared";

export type StitchProject = {
  name: string; title?: string | null; update_time?: string | null;
  create_time?: string | null; device_type?: string | null; visibility?: string | null;
  project_type?: string | null;
  screen_instances?: Array<{ id: string; label?: string; width?: number; height?: number }>;
};
export type StitchScreen = {
  id: string; label?: string; width?: number; height?: number; source_screen?: string;
  html_code?: { name: string; mime_type?: string }; screenshot?: { name: string; mime_type?: string };
};
export type BridgeHealth = { status: "ok"; service: string; version?: string; capabilities?: string[] };

export class StitchBridgeError extends Error {
  constructor(message: string, readonly status?: number) { super(message); this.name = "StitchBridgeError"; }
}
function bridgeBase(settings: Settings): string {
  const value = settings.stitchBridgeUrl.trim().replace(/\/$/, "");
  if (!value) throw new StitchBridgeError("Configure the secure bridge URL in Extension settings.");
  const parsed = new URL(value);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
    throw new StitchBridgeError("The Stitch bridge must use HTTPS.");
  }
  return value;
}
async function request<T>(settings: Settings, path: string, init: RequestInit = {}): Promise<T> {
  const base = bridgeBase(settings);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body) headers.set("Content-Type", "application/json");
    const response = await fetch(`${base}${path}`, {
      ...init, credentials: "include", signal: controller.signal, headers
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new StitchBridgeError(typeof body?.error === "string" ? body.error : `Bridge request failed (${response.status}).`, response.status);
    return body as T;
  } catch (error) {
    if (error instanceof StitchBridgeError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") throw new StitchBridgeError("Bridge request timed out.");
    throw new StitchBridgeError(error instanceof Error ? error.message : "Could not reach the Stitch bridge.");
  } finally { clearTimeout(timeout); }
}
export async function checkBridge(settings: Settings): Promise<BridgeHealth> {
  return request<BridgeHealth>(settings, "/v1/health");
}
async function collectPages<T>(settings: Settings, path: string, field: "projects" | "screens"): Promise<T[]> {
  const collected: T[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 20; page++) {
    const result: { projects?: T[]; screens?: T[]; next_cursor?: string | null } =
      await request<{ projects?: T[]; screens?: T[]; next_cursor?: string | null }>(
        settings, path + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : "")
      );
    const batch = result[field];
    if (Array.isArray(batch)) collected.push(...batch);
    cursor = result.next_cursor || null;
    if (!cursor) return collected;
  }
  throw new StitchBridgeError("Bridge pagination limit reached. Refine the project scope before continuing.");
}
export async function listProjects(settings: Settings, account: string): Promise<StitchProject[]> {
  return collectPages<StitchProject>(settings, `/v1/stitch/projects?view=owned&limit=50&account=${encodeURIComponent(account)}`, "projects");
}
export async function getProject(settings: Settings, account: string, projectId: string): Promise<StitchProject> {
  const result = await request<{ project: StitchProject }>(settings, `/v1/stitch/projects/${encodeURIComponent(projectId)}?account=${encodeURIComponent(account)}`);
  return result.project;
}
export async function listScreens(settings: Settings, account: string, projectId: string): Promise<StitchScreen[]> {
  return collectPages<StitchScreen>(settings,
    `/v1/stitch/projects/${encodeURIComponent(projectId)}/screens?limit=20&account=${encodeURIComponent(account)}`, "screens");
}
export async function downloadProjectArchive(settings: Settings, account: string, projectId: string): Promise<void> {
  const base = bridgeBase(settings);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(`${base}/v1/stitch/projects/${encodeURIComponent(projectId)}/export.zip?account=${encodeURIComponent(account)}`, {
      credentials: "include", signal: controller.signal, headers: { Accept: "application/zip" }
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new StitchBridgeError(typeof body?.error === "string" ? body.error : `Project export failed (${response.status}).`, response.status);
    }
    const blob = await response.blob();
    if (!blob.size) throw new StitchBridgeError("The bridge returned an empty project archive.");
    const url = URL.createObjectURL(blob);
    await new Promise<void>((resolve, reject) => {
      chrome.downloads.download({ url, filename: `stitch-project-${projectId}.zip`, saveAs: true }, id => {
        const error = chrome.runtime.lastError;
        URL.revokeObjectURL(url);
        if (error) reject(new Error(error.message));
        else if (id === undefined) reject(new Error("Project archive download did not start."));
        else resolve();
      });
    });
  } catch (error) {
    if (error instanceof StitchBridgeError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") throw new StitchBridgeError("Project export timed out.");
    throw new StitchBridgeError(error instanceof Error ? error.message : "Project export failed.");
  } finally { clearTimeout(timeout); }
}
export async function generateScreen(settings: Settings, account: string, projectId: string, prompt: string, deviceType = "MOBILE") {
  return request<{ screens?: StitchScreen[]; clarification?: string }>(settings, "/v1/stitch/screens:generate", {
    method: "POST", body: JSON.stringify({ account, project_id: projectId, prompt, device_type: deviceType })
  });
}
export async function editScreens(settings: Settings, account: string, projectId: string, screenIds: string[], prompt: string, deviceType = "MOBILE") {
  if (!screenIds.length || screenIds.length > 20) throw new StitchBridgeError("Select between 1 and 20 screens.");
  return request<{ screens?: StitchScreen[]; clarification?: string }>(settings, "/v1/stitch/screens:edit", {
    method: "POST", body: JSON.stringify({ account, project_id: projectId, screen_ids: screenIds, prompt, device_type: deviceType })
  });
}
