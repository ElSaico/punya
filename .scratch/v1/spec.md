# Punya v1

Status: ready-for-agent

Read `GLOSSARY.md` and `docs/adr/` first; this spec uses their vocabulary.

## Problem Statement

A commander pledged to a Power wants to earn Merits efficiently, but working out *where* each Activity actually counts is hard. Whether an Activity earns anything depends on:

- the Powerplay State of the system relative to the Pledged Power;
- whether a Supporting System is in range;
- Stronghold Carriers, Capitals, Vulnerabilities and Preferred Activities;
- for Routes, where goods were bought, mined or collected.

Merit values are undocumented by Frontier and spread across forum posts, a wiki and a community reference card. Existing tools (Inara, Spansh, edpowerplay.com) show system state but don't say "here are the nearest places where *this* Activity earns *you* Merits, and roughly how many". Commanders end up cross-referencing the galaxy map, several websites and spreadsheets mid-session.

## Solution

Punya is a website styled like the game's own interface. A commander picks their Pledged Power, sets a Reference System and a Ship Profile, then opens the page for one Activity. The page lists Opportunities (Sites or Routes) within a maximum distance and Data Age, each with:

- its Operation;
- its estimated Merit Rate, and a Merit Projection for the quantity they plan to carry, hand in or hack, or for one visit to a megaship;
- the confidence of that estimate;
- how old the underlying data is.

Data is kept current by listening to the Elite Dangerous Data Network, with a nightly reconcile from Spansh. There are no accounts; everything about the commander lives in their browser and can be exported. Search URLs can be pasted into a squadron's Discord and reproduce the same search for anyone.

## User Stories

### Commander setup

1. As a commander, I want to pick my Pledged Power on the home page, so that every search is framed for my Power.
2. As a commander, I want to change my Pledged Power at any time from the header, so that switching Powers doesn't require starting over.
3. As an unpledged visitor, I want to be kept on the home page until I pick a Power, so that I never see meaningless results.
4. As a commander, I want to set my Reference System by typing its name with autocomplete, so that distances are measured from where I am.
5. As a commander exploring outside populated space, I want to enter any real system name as my Reference System, so that I can still search on my way back.
6. As a commander, I want to optionally enter my Powerplay rank, so that rank perks and my power commodity allowance are reflected in estimates.
7. As a commander who hasn't entered a rank, I want estimates that rank perks affect shown as a range, so that I know the spread without being forced to enter it.
8. As a commander, I want to create several Ship Profiles (landing pad size, cargo capacity, jump range), so that I can switch between my hauler, miner and combat ship.
9. As a commander, I want to mark one Ship Profile as active, so that searches and projections use it automatically.
10. As a commander, I want my settings saved in my browser, so that I don't need an account.
11. As a commander, I want to export my settings to a JSON file and import them elsewhere, so that I can move between devices.
12. As a commander, I want a header strip on every page showing my Pledged Power, Reference System, active Ship Profile and a countdown to the next Cycle tick, so that I always know my context and how long the Cycle has left.

### Finding Opportunities

13. As a commander, I want the home page to show a tile for each Activity with the Operations it serves for my Power, so that I can pick what to do next at a glance.
14. As a commander, I want one page per Activity, so that I search the way I think ("I want to go mining").
15. As a commander, I want to filter Opportunities by maximum distance from my Reference System, so that I only see places I'm willing to travel to.
16. As a commander, I want to filter Opportunities by maximum Data Age (7 days by default), so that I don't fly to systems whose state may have changed.
17. As a commander, I want to filter by Operation, so that I can focus on, for example, Undermining only.
18. As a commander, I want stations my active Ship Profile can't land at to be excluded, so that I never pick an unusable Route.
19. As a commander, I want each Opportunity to show its Operation, so that I understand why it earns Merits.
20. As a commander, I want each Opportunity to show its distance and an estimated jump count from my jump range, so that I can judge travel cost.
21. As a commander, I want Route Opportunities to show both the origin and the destination with both distances, so that I can plan the whole run.
22. As a commander, I want results sorted by estimated Merits, so that the best Opportunities come first.
23. As a commander, I want at most three origins shown per destination, so that one popular destination doesn't flood the list.
24. As a commander, I want Acquisition results in Contested Systems flagged, with each rival Power's conflict progress next to mine, so that I know whether the system can still be won.
25. As a commander, I want the Data Age of each Opportunity to reflect its oldest input, with a tooltip breaking it down, so that I'm never misled by one fresh field.
26. As a commander, I want data observed before the current Cycle marked "previous Cycle", so that I know per-Cycle totals may have reset.
27. As a commander on a phone or second screen, I want results shown as stacked cards on narrow screens down to 360px, so that I can use Punya while playing.

### Per-Activity behaviour

28. As a commander hauling Power Commodities, I want Routes from a Power Contact where I can collect to a Power Contact where I deliver, following the rules for each Operation, so that every delivery counts.
29. As a commander hauling Power Commodities, I want each Route to name the exact commodity for my Power and that Operation, so that I collect the right cargo.
30. As a commander hauling Power Commodities, I want my projection capped by my rank's allowance per 30 minutes, so that I don't overestimate a run.
31. As a commander hauling Power Commodities, I want to be reminded that undelivered cargo vanishes at the Cycle tick, so that I don't lose a load.
32. As a trader, I want Routes that make at least 40% profit and also satisfy the Operation's origin rule, so that the sale earns Merits.
33. As a trader, I want to be reminded not to store the goods on a fleet carrier, so that I don't void the Merits.
34. As a miner, I want Routes from a ring or hotspot to a station that satisfy the Operation's mining-location rule, so that my sale counts.
35. As a bounty hunter, I want Resource Extraction Sites and conflict zones in qualifying systems, so that I know where to fight.
36. As a bounty hunter, I want Undermining Opportunities only where the target Power is vulnerable to Bounty Hunting, so that I don't waste kills.
37. As a holoscreen hacker, I want orbital ports in qualifying systems, told whether to hack (Acquisition, Undermining) or restore (Reinforcement), so that I do the right action.
38. As a holoscreen hacker, I want to be reminded that I need a Recon Limpet and that hacking hurts reputation with the station owner, so that I come prepared.
39. As a commander scanning megaships, I want non-dockable megaships in qualifying systems, so that I can scan their Uplinks.
40. As a commander scanning megaships, I want each megaship's Merit Projection to count all its Uplinks (two on a Lowell-class, one on any other) and to be reminded that each Uplink pays once per Cycle, so that I pick the richest megaships and don't revisit for nothing.
41. As a commander, I want Activities that a Stronghold Carrier blocks to be excluded in systems where one is present, so that I don't undermine for nothing.
42. As a commander, I want Capitals never offered for Reinforcement or Undermining, so that I don't target an immune system.
43. As a commander in a Contested System, I want rival Powers' Vulnerabilities offered as low-confidence Acquisition Opportunities, so that I can try them knowingly.

### Merit estimates

44. As a commander, I want each Opportunity to show a Merit Rate (per ton, per hack, per million credits of bounties), so that I can compare like with like.
45. As a commander, I want a calculator panel where I enter a quantity, prefilled from my active Ship Profile, so that I see a Merit Projection for my actual run. Megaship Scanning hides the quantity, since it always projects one visit.
46. As a commander, I want sorting to use the Merit Projection when there is one (when I've entered a quantity, and always for megaships) and the Merit Rate otherwise, so that the ordering matches my plan.
47. As a commander, I want my Power's Preferred Activity bonus applied when it applies to that Activity in that Operation, so that estimates reflect my Power's ethos.
48. As a commander reinforcing, I want the Reinforcement modifiers (general penalty, resistance, overkill, emergency defence) applied from the system's data, so that I can see where reinforcing pays best.
49. As a commander undermining, I want Undermining estimates shown as a range covering the unknown system penalties, so that I'm not promised Merits that may be halved.
50. As a commander, I want every estimate marked as approximate, with low-confidence values shown as ranges, so that I trust the numbers appropriately.
51. As a commander, I want a tooltip naming the source of each formula, so that I can check it.
52. As a commander who has measured a different value in game, I want a "report a correction" link that opens a prefilled issue, so that the community can improve the numbers.

### Sharing and reference

53. As a squadron member, I want every search filter and the Pledged Power encoded in the URL, so that a link I paste in Discord reproduces my search for anyone.
54. As someone opening a shared link, I want the URL to take precedence over my saved preferences, so that I see exactly what was shared.
55. As a curious commander, I want an About page listing data sources, the full merit formula table with sources and confidence, and known limitations, so that I understand what Punya can and can't tell me.
56. As a commander, I want Power insignia and colour accents on badges and the header, so that the interface feels like my Power's.

### Operator

57. As the operator, I want the backend to keep running for a fixed small monthly cost, so that a non-commercial fan site stays sustainable.
58. As the operator, I want an alert when no EDDN message has arrived for 10 minutes, so that I notice when data stops flowing.
59. As the operator, I want to rebuild the whole database from a Spansh dump, so that losing the server needs no backups.
60. As the operator, I want the API reachable only through Cloudflare and rate-limited, so that the small server can't be overwhelmed.
61. As a contributor, I want lint, typecheck and tests to run on every push, so that regressions are caught before deploy.
62. As a contributor, I want to review UI components in a published Storybook, so that design changes are easy to discuss.

## Implementation Decisions

### Modules

- **pnpm monorepo, TypeScript everywhere.** Five packages:
  - **domain**: the Powerplay model, eligibility rules, per-Power reference tables, the merit formula table and the calculator. Pure, with no I/O. Used by `api` and by `web`.
  - **db**: Drizzle schema and queries on PostgreSQL with PostGIS.
  - **listener**: a long-running process that ingests EDDN messages and runs the Spansh bootstrap and nightly reconcile.
  - **api**: a separate process serving the REST API.
  - **web**: SvelteKit on Cloudflare Workers, plus Storybook.
- **The main interface of `domain`** is one function. It takes the raw candidates the API returned plus the commander's context: Pledged Power, optional rank, active Ship Profile, filters, optional quantity and the current time. It returns ranked Opportunities, each with:
  - its Operation and whether it's a Site or a Route;
  - its Merit Rate and Merit Projection, each a value or a range;
  - its confidence and the sources behind it;
  - its Data Age, broken down by input, with a "previous Cycle" flag;
  - notes such as the commodity name or the fleet carrier warning.
  
  Smaller exports cover the reference tables and the Cycle schedule.
- **Merits are calculated client-side.** The API stays a dumb, cacheable source of candidates, and fixing a formula needs no backend deploy.

### Architecture

- **Hosting (ADR 0001):**
  - Frontend on Cloudflare Workers at `punya.uk`; Storybook on Cloudflare Pages.
  - Backend on one Hetzner CX22 running Docker Compose: Postgres with PostGIS, the listener and the API.
  - API at `api.punya.uk`, behind Cloudflare with about 2 minutes of caching keyed by the full query string. The firewall is open only to Cloudflare IPs plus SSH, with one Cloudflare rate-limiting rule.
- **Non-commercial (ADR 0002):** no ads, paid tier or donation links. The footer carries Frontier's fan-site disclaimer and an EDAssets credit.
- **Stored data** is only what's relevant to Powerplay, and current state only. Every record has an `observedAt` timestamp. It covers:
  - populated systems: 3D position, Powerplay State, controlling Power, Powers present, control progress, per-Cycle reinforcement and undermining, conflict progress for each Power, and whether a Stronghold Carrier is present;
  - stations: type, landing pad size, services, distance from the arrival star;
  - the latest market snapshot per station;
  - rings and their hotspots;
  - megaship, Resource Extraction Site and conflict-zone signals;
  - the observed start time of each Cycle;
  - a cache of Reference Systems resolved from outside sources.
- **Ingestion:**
  - Bootstrap by streaming Spansh `galaxy_populated.json.gz`; reconcile nightly from `galaxy_1day.json.gz`.
  - Live updates from EDDN at `tcp://eddn.edcd.io:9500`: `journal/1` (FSDJump, Location, CarrierJump, Docked, SAASignalsFound), `commodity/3` and `fsssignaldiscovered/1`.
  - Accept only Live game versions 4.x and above.
  - A record is written only if it's newer than the stored one.
  - Normalise Power names on ingest; Spansh writes "A. Lavigny-Duval".
  - Cycle starts are scheduled for Thursday 07:00 UTC and corrected by watching for per-Cycle totals that reset.
  - How EDDN shows that a Stronghold Carrier is present is still unconfirmed. The listener work must establish it first.
- **API contract:**
  - `GET /activities/{activity}/opportunities` with `ref`, `maxDistance`, `maxAge`, `power` and `pad`. It returns raw candidates that pass the eligibility rules, with distances computed in the database and the `observedAt` of each input. Results are capped at about 500, keeping the nearest.
  - System autocomplete and Reference System resolution. Names we don't store are resolved once via EDSM or Spansh and cached.
  - A health endpoint that reports how long ago the last EDDN message arrived.
  - Drizzle migrations run when the API starts.

### v1 Activities

| Activity | Shape | Acquisition | Reinforcement | Undermining |
|---|---|---|---|---|
| Power Commodities | Route | Power Contact in a Supporting System → Power Contact in target | Power Contact in any Friendly Stronghold (not the target) → Friendly target | Power Contact in a Friendly Stronghold → Unfriendly System |
| Trade (≥40% profit) | Route | buy in a Supporting System, sell in target | buy anywhere, sell in a Friendly System | — |
| Mining | Route (ring/hotspot → station) | mine in a Supporting System, sell in target | mine and sell in the same Friendly System | mine and sell in the same Unfriendly System |
| Bounty Hunting | Site (Resource Extraction Site / conflict zone) | in target | in a Friendly System | only against Archon Delaine, for whom it is a Vulnerability |
| Holoscreen Hacking | Site (orbital port) | hack in target | restore in a Friendly System | hack in an Unfriendly System |
| Megaship Scanning | Site (non-dockable megaship) | scan Uplinks in target | in a Friendly System | in an Unfriendly System |

- **Power Contacts and commodities:**
  - Every station except fleet carriers has a Power Contact.
  - Power commodities are only collected in Fortified or Stronghold systems.
  - The commodity depends on the Power and the Operation; the table is saved with this spec's sources.
- **Supporting System range** is 20 ly from a Fortified system and 30 ly from a Stronghold.
- **A Capital** is never a Reinforcement or Undermining target.
- **Stronghold Carriers** block every Undermining Activity and Vulnerability except Holoscreen Hacking, Power Kills, and Bounty Hunting in Archon Delaine's systems.
- **Contested Systems:**
  - They appear in Acquisition results, flagged, with every rival's conflict progress.
  - Rival Powers' Vulnerabilities count as low-confidence Acquisition Activities there.
  - Activities that exist only in Contested Systems are out of v1.
- **Routes:**
  - Both endpoints must lie within the maximum distance of the Reference System.
  - At most 3 origins per destination are kept, the best by margin.
  - Acquisition Trade and all Mining Routes have undocumented location rules, so they carry low confidence.
- **Reference tables** live in `domain`: Capitals, Preferred Activities (keyed by Power, Activity and Operation), Vulnerabilities, and commodities by Power and Operation.

### Merits

- **The formula table is versioned.** Each entry, per Activity and Operation, has a base Control Points value per unit, a source, a confidence level and a date.
- **Sources, in order of authority:**
  1. The pinned Frontier forum post "Powerplay 2.0 Activities": which Activities count in which Operation, Preferred Activities and Vulnerabilities. Entries it marks as divergent get low confidence.
  2. The SOTL reference card: the merit and Control Point model and its modifiers.
  3. The community wiki: per-unit base values only.
- **Pipeline:**
  1. Start from the base Control Points.
  2. Add +50% if the Activity is Preferred for that Power and Operation, then round up.
  3. Apply the Control Point penalties (Undermining only).
  4. Merits = Control Points × 4 × (1 + the sum of the merit modifiers). Exploration data uses × 6.
- **Control Point penalties (Undermining):**
  - System Strength, Beyond Frontline and System Rank aren't in our data, so they're shown as a range from −50% to 0%.
  - A Stronghold Carrier sets them to −100% for the Activities it blocks.
- **Merit modifiers, added together:**
  - General Undermining: +15%.
  - General Reinforcement: −35%.
  - Resistance: −20% to +30%, from recent undermining.
  - Overkill: −20%.
  - Emergency Defence: +35%.
  - Rank perks: a range when rank is unset.
  
  Resistance, Overkill and Emergency Defence are derived from the system's control progress and its per-Cycle totals. Focused Undermining is excluded.
- **Merit Projection:**
  - Quantities are prefilled from the active Ship Profile, such as cargo capacity.
  - Power Commodities are also capped by the rank allowance of 15 to 250 per 30 minutes.
  - Megaship Scanning always projects one visit: the megaship's Uplinks (two on a Lowell-class, one otherwise), whatever quantity is entered. Known gap: the three Lowell-class wrecks attacked by Thargoids still count two Uplinks; whether they pay is untested and their names don't set them apart (see `sources/thargoid-attacked-lowell-class.md`).
- **Data Age** is the oldest input. Per-Cycle totals from before the current Cycle start count as unknown.

### Frontend

- **Routes:**
  - `/`: the Commander panel beside a tile board for the Activities.
  - `/activities/[activity]`: filters, the calculator panel and the Opportunity table.
  - `/about`: data sources, the formula table, Known limitations and credits.
- **All filters and the Pledged Power live in the query string.** The URL wins over values stored in `localStorage`.
- **Visual style is inspired by Distant Worlds 3**, but all CSS and SVG are our own:
  - orange on black, derived from a single hue variable;
  - hard rectangular panels with 1–2px borders;
  - glow on hover and a white active state;
  - Power colours as accents only.
- **Fonts:** Sintony for body text, Euro Caps for everything else. Both are self-hosted.
- **Power insignia** come from EDAssets. Archer uses Hudson's insignia, and Kaine gets a placeholder.
- **Responsive down to 360px**, with tables turning into stacked cards. English only.

### Delivery

- **GitHub Actions** runs lint, typecheck and tests.
- **Frontend:** `wrangler deploy`, plus Storybook to Cloudflare Pages.
- **Backend:** images published to GHCR, then `docker compose pull && up -d` over SSH.
- **No database backups:** re-bootstrapping from Spansh is the recovery plan.
- **Monitoring:** an uptime check, plus an alert after 10 minutes without an EDDN message.

## Testing Decisions

- **A good test** exercises a public seam with realistic inputs and checks observable outputs. It never asserts on internal helpers, SQL text or component internals, so refactoring behind a seam never breaks a test. Use the glossary's terms in test names.
- **Seam 1: the main `domain` function.**
  - Eligibility, reference tables, modifiers, the calculator, ranking and Data Age are tested only through this function.
  - Cases come as tables: each Activity × Operation, Capitals, Stronghold Carriers, Contested Systems, Vulnerabilities, unset rank, and data from the previous Cycle.
  - The reference card's worked examples are fixed cases. A Kaine ship scan from 3 base Control Points in Reinforcement, under resistance and emergency defence, gives 26 Merits. An Antal 1M Cr Undermining donation from 27 base Control Points at −50% penalties gives 64 Merits.
  - Written test-first with Vitest.
- **Seam 2: the backend at its HTTP edge.**
  - Recorded Spansh lines and decoded EDDN messages go in through the listener's ingestion entry points, against a real PostGIS database in Testcontainers.
  - Assertions check only the responses of the REST API.
  - This seam covers `db`, `listener` and `api` together. There are no separate tests for database queries or for the listener-to-API boundary.
  - The ZeroMQ subscription and the `.gz` download are thin adapters outside the seam, each with one smoke test.
- **Seam 3: the frontend in the browser.** Playwright runs against SvelteKit with a fixed, mocked API:
  - pledge a Power;
  - set a Reference System and a Ship Profile;
  - search one Site Activity and one Route Activity;
  - check that a shared URL reproduces the search;
  - check export and import.
  
  Storybook stories exist for visual review and carry only light interaction tests.
- **Prior art:** none yet; this is a new repository. The first tests at each seam set the pattern for the rest.

## Out of Scope

- **Not in v1:**
  - Activities beyond the six listed. That includes those that exist only in Contested Systems, Odyssey on-foot Activities, exploration, exobiology, salvage, crimes and attacks on Stronghold Carriers.
  - The Focused Undermining bonus.
  - The special rules of the HIP 87621 contested zone (listed under Known limitations).
  - Journal upload or automatic location detection, squadron features, notifications, history and trend charts, and translations.
- **Never, because of ADR 0002:** accounts, server-side storage of commander data, and any monetisation.
- **Not attempted:** a trust score for EDDN uploaders.

## Further Notes

- Frontier publishes no merit formulas. Every number is a community estimate, so the UI must never present one as exact.
- Euro Caps has no explicit licence for use as a web font. It was accepted because other community sites, notably EDSY, have used it for years.
- The sources for this spec are saved alongside it: the pinned forum post, and the table of commodities by Power and Operation.
- The implementation issues live under this feature's `issues/` folder. Issue 01, the monorepo scaffold, unblocks everything else.
