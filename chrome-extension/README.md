# Stitch Control Centre — Chrome Extension

A Manifest V3 Chrome extension for local website inspection, lightweight in-tab visual diagnostics, audit export, and a secure integration point for Google Stitch project operations.

## Current implementation

- Chrome side panel and popup.
- On-demand active-tab inspection using `activeTab` and `scripting`.
- Page structure audit: headings, links, images, forms, buttons, landmarks and document language.
- Temporary CSS-selector highlighting with cleanup.
- JSON audit report download.
- Settings page for a future authenticated Stitch MCP bridge.
- No broad host permissions by default.

## Development

Requirements: Node.js 20+ and Google Chrome 116+.

```bash
cd chrome-extension
npm install
npm run typecheck
npm run build
```

Load the built extension:

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Choose **Load unpacked**.
4. Select `chrome-extension/dist`.

## Security model

- Website inspection is initiated by the user on the active tab.
- The extension does not bypass login, paywalls, browser security or website access controls.
- Current visual highlighting is temporary and does not change a website's source code or publish changes.
- Do not store Stitch API keys, OAuth refresh tokens or GitHub tokens in extension storage.
- Connect external services through an authenticated HTTPS backend with server-side secrets, per-user authorization, request validation and audit logs.

## Stitch connector status

The UI includes a configurable bridge URL, but a production Stitch connector is not included yet. The bridge must implement authenticated operations against the supported Stitch MCP interface and return validated project/screen data. Do not expose an unauthenticated proxy or claim project operations are available until the bridge is implemented and tested.

## Build outputs

Vite writes extension files to `dist/`. Load the `dist` folder in Chrome, not the source directory.

## Roadmap

1. Authenticated Stitch MCP bridge and project/screen inventory.
2. GitHub repository connector with explicit repository selection.
3. Safe source-edit workflows with diffs, backups and rollback.
4. Batch export queue with retry and quota-aware processing.
5. Automated accessibility and responsive diagnostics.
6. Integration and end-to-end tests.
