import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const output = resolve("dist");
const manifestPath = resolve(output, "manifest.json");
if (!existsSync(manifestPath)) throw new Error("Build output is missing dist/manifest.json.");

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
if (manifest.manifest_version !== 3) throw new Error("Chrome extension must use Manifest V3.");

const requiredFiles = [
  manifest.background?.service_worker,
  manifest.action?.default_popup,
  manifest.side_panel?.default_path,
  manifest.options_page,
  "content.js"
].filter(Boolean);
const missing = requiredFiles.filter(file => !existsSync(resolve(output, file)));
if (missing.length) throw new Error(`Build output is missing required extension files: ${missing.join(", ")}`);

console.log(`Verified Manifest V3 package: manifest.json and ${requiredFiles.length} referenced entry files are present.`);
