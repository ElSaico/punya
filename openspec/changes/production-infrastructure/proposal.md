## Why

Production infrastructure and deploys remains pending under the project development hold.

## What Changes

Steps:

- Provision a Hetzner CX22 running Docker Compose.
- Restrict the firewall to Cloudflare IP ranges plus SSH.
- Point the DNS for `punya.uk` and `api.punya.uk` at Cloudflare.
- Add one Cloudflare rate-limiting rule on the API.
- Set up an uptime check, plus an alert when the health endpoint shows no EDDN message for 10 minutes.
- Add GitHub Actions deploys: `wrangler deploy` for `web`, Storybook to Cloudflare Pages, and GHCR images plus `docker compose pull && up -d` over SSH for the backend.
- Run the first Spansh bootstrap on the server.
- No backups (Spansh re-bootstrap is the recovery plan).

## Capabilities

### New Capabilities

- `production-infrastructure` covers the proposed work from v1 ticket 14.

## Impact

Source [ticket 14](../../../.scratch/v1/issues/14-production-infrastructure.md). Original status `ready-for-human`. Original dependencies 06, 07.
