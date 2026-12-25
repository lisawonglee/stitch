# Secure bridge contract

The Chrome extension is a client only. It does not hold Google, Stitch, Composio, or GitHub credentials. The user's Stitch connection inside ChatGPT is not automatically available to a separately installed extension; a separately deployed HTTPS bridge is required.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | /v1/health | Readiness and implemented capabilities |
| GET | /v1/stitch/projects?view=owned&account={alias} | List authorized projects |
| GET | /v1/stitch/projects/{projectId}?account={alias} | Read project metadata |
| GET | /v1/stitch/projects/{projectId}/screens?limit=20&account={alias} | Read paginated screen inventory via individual screen resources |
| GET | /v1/stitch/projects/{projectId}/export.zip?account={alias} | Export bounded project archive as ZIP |
| POST | /v1/stitch/screens:generate | Generate screens in an existing project |
| POST | /v1/stitch/screens:edit | Edit 1–20 selected screens |

## Response shapes

Health: { "status": "ok", "service": "stitch-control-bridge", "version": "1.0.0", "capabilities": ["projects.read", "screens.read"] }

Projects: { "projects": [{ "name": "projects/123", "title": "Project", "update_time": "ISO-8601", "device_type": "MOBILE", "visibility": "PRIVATE", "screen_instances": [] }] }

Project: { "project": { "name": "projects/123", "title": "Project", "screen_instances": [] } }

Screens: { "screens": [{ "id": "screen-id", "label": "Home", "width": 390, "height": 844, "source_screen": "projects/123/screens/screen-id", "html_code": { "name": "projects/123/files/file-id", "mime_type": "text/html" }, "screenshot": { "name": "projects/123/files/image-id", "mime_type": "image/png" } }], "next_cursor": null }

Errors: { "error": "Human-readable safe message" }

Generate request: { "account": "authorized-account-alias", "project_id": "123", "prompt": "Bounded screen brief", "device_type": "MOBILE" }.

Edit request: { "account": "authorized-account-alias", "project_id": "123", "screen_ids": ["screen-id"], "prompt": "One bounded edit", "device_type": "MOBILE" }. Reject more than 20 screen IDs and prompts over 20,000 characters.

## Security requirements

1. Authenticate every request with an HttpOnly, Secure, SameSite session cookie. Authorize account, project ownership or explicit shared access server-side.
2. Use HTTPS, exact CORS allowlisting for the extension origin, credentials-enabled CORS, CSRF protection for writes, rate limits, request-size limits, and audit logs. Never use wildcard CORS with credentials.
3. Treat account aliases and project IDs from the client as untrusted input. Validate IDs, screen IDs, device type, prompt length, and batch size.
4. Generation and editing are paid/mutating actions. Require explicit user interaction, execute once, and never retry automatically after an indeterminate timeout.
5. Keep provider credentials in a secret manager or server environment. Never store tokens, cookies, API keys or refresh tokens in Chrome storage, URLs, source code or logs.
6. Advertise only capabilities that are implemented and tested. A successful health check does not prove Stitch read/write authorization.

## Current status

The extension client contract is being implemented. No credentialed provider bridge is deployed by this repository yet. Until /v1/health succeeds, the extension must show Bridge not connected; do not fabricate projects, screens or completion status.
