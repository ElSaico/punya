# API skeleton and Reference System resolution

Status: resolved
Blocked by: 04

A separate API process. Drizzle migrations run on start-up. Add a health endpoint that reports how long ago the last EDDN message arrived. Add system name autocomplete over stored systems, and exact-name resolution of systems we don't store via EDSM or Spansh, cached in the database. Set `Cache-Control` headers so Cloudflare caches responses for about 2 minutes.

## Comments

- Implemented on branch `v1-07-api-skeleton` (c70a8cd, 5dee19b). `/health` and 502s send `no-store`; other responses `public, max-age=0, s-maxage=120`. Unknown names are remembered for 24h. Spansh is asked by exact name first, then by its loose name search filtered to an any-case exact match.
