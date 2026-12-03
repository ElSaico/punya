# Spansh bootstrap and nightly reconcile

Status: resolved
Blocked by: 04, 02

Stream-parse `galaxy_populated.json.gz` (about 4.7 GB, one system per line) without loading it into memory, and upsert only the stored data set from the spec. The same importer then runs nightly on `galaxy_1day.json.gz`. A record is written only if it's newer than the stored one. Normalise Power names. Test against a small fixture excerpt.

## Comments

**2026-12-01, note from 04.** `stations`, `rings` and `signals` have foreign keys to `systems`, and `hotspots` has one to `rings`. When a message names a system or ring we don't store, such as a fleet carrier in an unpopulated system, skip it rather than let the insert fail.

**2026-12-01, implemented.**
- **Format, checked against today's `galaxy_1day.json.gz`:** one system per line between `[` and `]`. Stations appear both in `stations` and under `bodies[].stations`. Powerplay fields are `powerState`, `controllingPower`, `powers`, `powerStateControlProgress`, `powerStateReinforcement`, `powerStateUndermining` and `powerConflictProgress`, timed by `timestamps.powerState`. Ring hotspots sit in `rings[].signals.signals`, keyed by journal symbol (`LowTemperatureDiamond`, `Opal`). The daily file also holds unpopulated systems.
- **Entry points (listener):**
  - `importSpanshDump(db, gzippedStream)` streams through gunzip and readline and writes 100 systems per transaction.
  - `downloadSpanshDump(url)` is the `.gz` adapter.
  - `runSpanshImports(db)`, called from `main.ts`, bootstraps when no system is stored and reconciles daily at 06:00 UTC. It runs one import at a time.
  - `pnpm --filter @punya/listener spansh:import [url-or-path]` rebuilds by hand.
- **Writes (db):** `writeObservations(db, { systems, stations, markets, rings, hotspots })` upserts newer-only (`excluded.observed_at > stored`). A market replaces its commodity lines only when its snapshot is replaced. `strongholdCarrier` is never written. It's meant for 06 as well. `hasSystems(db)` is in queries.
- **Mapping:**
  - Unpopulated systems are skipped, carriers in them included.
  - A populated system with no `powerState` is stored as Unoccupied with no Powers.
  - A controlled system whose controller isn't a known Power is skipped.
  - System `id64` is read from the raw line, because it can exceed 2^53.
  - Station types are mapped to the journal's `StationType` names (`Drake-Class Carrier` → `FleetCarrier`, `Planetary Outpost` → `CraterOutpost`, …); unknown types are kept verbatim.
  - Stations without a type, mostly old settlements, are skipped.
  - Services are stored as Spansh names them ("Powerplay", "Market").
  - Commodity and hotspot symbols are lowercased.
  - Ring `observedAt` is the hotspots' `updateTime`, falling back to the body's.
  - Malformed lines are skipped and counted.
- **Not in Spansh:** non-dockable megaships, RES and conflict-zone signals, Stronghold Carrier presence and Cycle starts. Those come from 06.
- **Tests** read tables directly until the API (07) exists. The user agreed this.
- **Real data:** a 150 MB slice gave 238 populated systems and 476k market lines in 29 s, and a re-import took 2 s. Expect the full bootstrap to take roughly an hour.
- **Open:** the reconcile never deletes anything, so a fleet carrier that leaves a system keeps its old station row until it is seen somewhere else. Downstream should treat carrier rows by Data Age, or a later ticket should prune them.
