# EDDN listener

Status: resolved
Blocked by: 04, 02

A separate process that subscribes over ZeroMQ to `tcp://eddn.edcd.io:9500` and decompresses each message with zlib.
- Accept only Live game versions 4.x and above.
- Handle `journal/1` (FSDJump, Location, CarrierJump, Docked, SAASignalsFound), `commodity/3` and `fsssignaldiscovered/1`.
- Write a record only if it's newer than the stored one.
- Detect Cycle starts (the first observations showing reset per-Cycle totals after Thursday maintenance) and record them.
- Expose a timestamp of the last message received, for the silence alert.
- Record Stronghold Carrier presence per system, from whichever EDDN signal identifies it. First check what the journal emits for these carriers.
- Reconnect after disconnects.
- Test by replaying recorded fixtures.

## Comments

**2026-12-01, note from 04.** `stations`, `rings` and `signals` have foreign keys to `systems`, and `hotspots` has one to `rings`. When a message names a system or ring we don't store, such as a fleet carrier in an unpopulated system, skip it rather than let the insert fail.

**2026-12-01, note from 05.**
- Write through `writeObservations` in `@punya/db`. It's newer-only and never touches `strongholdCarrier`.
- Station `type` uses the journal's `StationType` names, and Spansh's are mapped to them.
- `services` currently hold Spansh's display names ("Powerplay", "Market", "Search and Rescue"), not the journal's `StationServices` symbols. Map the journal's to match, or settle on one form here.
- Commodity and hotspot symbols are lowercased.

**2026-12-02, resolved.** On branch `eddn-listener` (19198e4..afb348a), not yet merged to main.
- **Stronghold Carrier** (ADR 0003): name-only. It shows as a `StationMegaShip` FSS signal or a `SurfaceStation` docking, and the name is localised (the names list is in `listener/src/stronghold-carrier.ts`). Absence is inferred from an FSS arrival list (nav beacon plus a permanent station) without the carrier, or from a non-Stronghold state. Presence wins ties. Spansh doesn't set presence.
- **Writes (db):** `writeObservations` also takes signals and carrier observations, and skips records whose system, station or ring isn't stored. An arrival list prunes signals it leaves out. `recordCycleStartOnReset` records a Cycle start when stored totals drop after Thursday's tick, late ticks included. `recordEddnMessage`/`lastEddnMessageAt` hold the last-message time, and the listener writes it at most every 5 s. Migration `0002_eddn_listener`.
- **Services** are stored as the journal's `StationServices` symbols, lowercased, for both sources. Spansh names are mapped in `listener/src/station-services.ts`.
- **Accepted:** gameversion 4.x+ and `CAPI-Live-*`. Messages dated more than 5 min after the gateway's timestamp are dropped.
- **ZeroMQ:** `subscribeToEddn` resubscribes after 5 min of silence or after an error. New dependency `zeromq` 6.8.0.
- **For 07:** the health endpoint should read `lastEddnMessageAt`. Treat carrier station rows and signals by Data Age.
- **Open:** in Odyssey the FSS batch arrives before FSDJump, so it is dropped for a system not yet stored. A split arrival list whose second half never arrives prunes signals until the next visit.
