# Stitch Control Centre — Chrome Extension

A Manifest V3 Chrome extension for local website inspection, lightweight in-tab diagnostics, audit export, and a client for a separately deployed authenticated Google Stitch bridge.

## Implemented in this branch

- Chrome side panel, popup and settings page.
- User-initiated active-tab website audit and temporary CSS-selector highlighting.
- JSON audit report download.
- Stitch account selection for the four currently connected accounts.
- HTTPS bridge URL configuration with a scoped Chrome host permission request.
- Typed bridge client for health checks, paginated project and screen inventory, project detail, screen generation, bounded multi-screen edits (up to 20 screens), and project ZIP export requests.
- Project and screen inventory UI that displays only data returned by the bridge.
- User-triggered screen generation, multi-screen edit and project archive download controls.
- Request timeout handling; generation is sent once and is not automatically retried.
- Bridge security contract in bridge/README.md.

## Not yet implemented or verified

- A deployed, credentialed Google Stitch bridge. The extension cannot inherit the user's ChatGPT/Composio Stitch session automatically.
- The server-side ZIP export and provider adapter that resolve project screen IDs, retrieve each screen and download provider-owned HTML/screenshot resources. The client endpoint is defined but not deployed.
- Project backup/restore, GitHub source editing, AI Studio import/export, CMS/hosting writes, and rollback.
- End-to-end Chrome testing and provider-side integration tests.

The extension must show a disconnected state until the configured bridge health check succeeds. A successful health check does not establish project read/write permissions. The provider's list-screens endpoint may reject oversized project payloads; the bridge should bound or paginate responses and report failures honestly.

## Development

Requirements: Node.js 20+ and Google Chrome 116+.

```bash
npm install
npm run typecheck
npm run build
```

Load the built extension:
1. Open chrome://extensions.
2. Enable Developer mode.
3. Choose Load unpacked.
4. If you built locally, select chrome-extension/dist.

For the GitHub Actions artifact ZIP, the workflow packages the contents of dist at the ZIP root. After extracting that ZIP, select the extracted folder itself—the one containing manifest.json, background.js, content.js, popup.html, sidepanel.html and options.html.

## Security model

- Website inspection is initiated by the user on the active tab.
- The extension does not bypass login, paywalls, browser security or website access controls.
- Temporary visual highlighting does not modify website source or publish changes.
- No Stitch, Google, Composio or GitHub credentials are stored in Chrome storage.
- The bridge must use authenticated HTTPS, exact CORS allowlisting, CSRF protection, per-account authorization, rate limits, validation and audit logging.
- Paid or mutating provider actions require a deliberate click and must never be retried automatically after an indeterminate result.

See bridge/README.md for the full endpoint and security contract.
