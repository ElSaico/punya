# Production infrastructure and deploys

Status: ready-for-human
Blocked by: 06, 07

Steps:
- Provision a Hetzner CX22 running Docker Compose.
- Restrict the firewall to Cloudflare IP ranges plus SSH.
- Point the DNS for `punya.uk` and `api.punya.uk` at Cloudflare.
- Add one Cloudflare rate-limiting rule on the API.
- Set up an uptime check, plus an alert when the health endpoint shows no EDDN message for 10 minutes.
- Add GitHub Actions deploys: `wrangler deploy` for `web`, Storybook to Cloudflare Pages, and GHCR images plus `docker compose pull && up -d` over SSH for the backend.
- Run the first Spansh bootstrap on the server.
- No backups (Spansh re-bootstrap is the recovery plan).

## Comments

- (from ticket 07 review) Cloudflare does not cache JSON responses by default. Add a Cache Rule for `api.punya.uk` that makes responses eligible for caching and respects origin `Cache-Control`; the API sends `s-maxage=120` on cacheable responses and `no-store` on `/health` and 502s. The cache key must include the full query string.
