# Thargoid-attacked Lowell-class megaships: sources

Researched 2026-12-03 for spec item 40 and the Megaship Scanning note in `.scratch/v1/spec.md`.

**Access limits.** The Frontier forums (`forums.frontier.co.uk`) returned HTTP 403 to every fetch. The Fandom wiki returned 402 to page fetches, so it was read through its MediaWiki API. Inara returned 503, and canonn.science refused connections, so Canonn pages were read from Wayback Machine 2024 snapshots. Where a claim rests only on a search-engine snippet of a forum post I could not open, it is marked **(snippet only)**.

## Q1. Do attacked Lowells have scannable Ship Log Uplinks, and do they pay Powerplay 2.0 merits?

**Uplink present: medium confidence (true in 2017, not checked since). Pays merits: unknown, no source found.**

- Canonn says the Thargoid-attacked Lowell "HDR-617" is "heavily damaged, destroyed by weapons consistent with other Thargoid attacks". The same page says "A Ship Log Uplink point can be located on the hull", and scanning it returns a lore communications log ("It's scanning our cargo hold Sir…"). The page is dated 10 Oct 2017. https://canonn.science/codex/lowell-class-science-vessel-hdr-617/ (read via Wayback snapshot)
- Canonn's Lowell-class page lists HDR-617 alongside live Lowells. It is dated 14 Oct 2017 and was revised 20 May 2022. https://canonn.science/codex/lowell-class-science-vessel/
- A forum thread reports the attacked "Lowell Class Science Vessel HLD-667" (with "Samson Class Bulk Cargo Ship RUF-707") in Deciat. Players datalink-scanned it to reveal its subtargets. **(snippet only)** https://forums.frontier.co.uk/threads/found-ships-at-deciat.437502/
- **Merits.** No source mentions Powerplay 2.0 and Thargoid-attacked or derelict megaships together. Two related points:
  - The SOTL Powerplay reference card says a datalink scan "requires ship log uplink to contain a message". https://heatmap.sotl.org.uk/powers/refcard
  - A forum reply says the Col 359 Sector megaships near the Radicoida plants are "bugged for Powerplay purposes because the uplink contains no message". **(snippet only)** https://forums.frontier.co.uk/threads/scan-megaships-mission-for-power-play.644901/

  The HDR-617 uplink did return a message in 2017, so this rule does not rule it out. Whether the game treats a scripted wreck's uplink as a Powerplay scan target is untested by any source I found.
- **Still in game?** No source shows these wrecks exist today. Spansh lists one `$SAA_SignalType_Human;` signal on body Pleiades Sector OI-T c3-7 B 8, last updated 2022-10-06. That fits a wreck site but does not prove one. Spansh and EDSM list no megaship "station" in Pleiades Sector OI-T c3-7, Deciat or Outotz BX-I c23-1. Neither service stores FSS signal names, so this neither proves nor disproves the wrecks. (Spansh `/api/dump/2007863530138`; EDSM `api-system-v1/stations`)

## Q2. How do they appear in FSS signals and EDDN `FSSSignalDiscovered`, and how can they be told apart?

**Low confidence. I found no captured `FSSSignalDiscovered` event for an attacked Lowell.**

What is known about megaship signals in general:
- Megaships come through as `"SignalType":"Megaship"`, with no `IsStation` and no `SignalName_Localised`. The name is a plain string, not a `$…;` key. Examples from this repo's own fixture `packages/listener/src/eddn/fixtures/messages.jsonl` (2026-12-02): `"LHS 1228 Henry-class Hauler"`, `"GHI-772 Thomas-class Hauler"`, `"19 PHI-2 CETI II  Samson-class Hauler"`.
- A forum journal sample shows the same shape: `{"event":"FSSSignalDiscovered","SignalName":"CAO-396 Beckett-class Researcher","SignalType":"Megaship"}` **(snippet only)**. A 2019 journal log has `"SignalName":"HIP 1885 Samson-class Hauler"` with no `IsStation`: https://gist.github.com/ethzero/0a4a3d03aa348c7f17afb75f37f6785e
- Frontier's Journal Manual documents `IsStation: true` for stations only. It does not list `SignalType` values. https://hosting.zaonce.net/community/journal/v37/Journal_Manual_v37.pdf

Names of the attacked Lowells, as given by Canonn and the Fandom wiki (not as seen in an EDDN message):

| Name | System | Body | Flight plan | Source |
|---|---|---|---|---|
| Lowell Class Science Vessel HDR-617 | Pleiades Sector OI-T c3-7 | B 8 | None | Canonn; Fandom |
| Lowell Class Science Vessel HLD-667 | Deciat (an older German Fandom page says Pleiades Sector IR-W d1-55) | – | None | Fandom; forum snippet |
| Lowell Class Science Vessel SHP-391 | Outotz BX-I c23-1 | 2 | None | Fandom |

Fandom source: the "Locations" table on https://elite-dangerous.fandom.com/wiki/Science_Vessel (wikitext read through `api.php?action=parse`). The German Fandom page is https://elite-dangerous.fandom.com/de/wiki/Lowell_Class_Science_Vessel_HLD-667.

Telling them apart:
- **By name pattern: unreliable.** The wrecks use the 2017 naming "Lowell Class Science Vessel XXX-NNN", with no hyphen and "Science Vessel". But a *live*, moving Lowell from the same era used the same pattern: "Lowell Class Science Vessel CMB-511", which has a six-system flight plan per Fandom and appears as a station in GD 175 on Inara (https://inara.cz/elite/station/156783/). Current live Lowells are named like "WAI-374 Lowell Class Researcher" per the Fandom Merits page (https://elite-dangerous.fandom.com/wiki/Merits; spelling there may not match the game's). By that evidence, "Science Vessel + ID suffix" does not mean wrecked.
- Note: the regex comment in `packages/domain/src/megaships.ts` cites "Lowell-Class Science Vessel" as a healthy name. I found no source for that exact spelling as a current live signal name.
- **By other fields:** no source shows any field (`SignalType`, `IsStation`, `SpawningState` and so on) that marks a megaship as damaged.
- **Practical option (my inference, not from a source):** they don't move (Q3), so exclude them by exact (system, signal name) using a short denylist built from the three entries above, once real signal names are captured.

## Q3. Fixed wrecks or weekly movers?

**Fixed: medium confidence.**
- The Fandom Science Vessel table gives "Flight Plan: None" for HDR-617, HLD-667 and SHP-391, each tagged "Attacked by Thargoids". Live Lowells such as CMB-511 have a six-system plan. https://elite-dangerous.fandom.com/wiki/Science_Vessel
- Canonn describes HDR-617 only as "last reported in orbit of" one body and gives no flight operations plan. https://canonn.science/codex/lowell-class-science-vessel-hdr-617/
- The other attacked science vessels in the same table are also fixed: Beckett GUC-649 (Gree), Sanchez SAM-197 (Maia A 4) and Sanchez ZIG-097 (Pleiades Sector IR-W d1-55).
- **Side finding on live movement:** Canonn's 2022 megaship introduction says non-dockable megaships "travel bi-weekly. They jump every 14 days on Thursday", through 6 waypoints. This contradicts a weekly-move assumption, if the spec makes one. https://canonn.science/codex/non-dockable-megaships-an-introduction/

## Q4. Two uplinks on Lowells, one on other classes; 7-day per-uplink cooldown

**Two uplinks on Lowell, one on every other class: high confidence (citable).**
- Canonn's "Table of Megaship Types and Interactable Sub-targets" (22 May 2022) lists 23 non-dockable classes. Lowell-class Researcher has **2** Ship Log Uplinks. Every other class has **1**: Alcatraz, Amaethon, Aquarius, Banner, Beckett, Bellmarsh, Bowman, Demeter, Dionysus, Freedom, Gordon, Henry, Hercules, Hogan, James, Lichfield, Naphtha, Riker, Sagan, Samson, Sanchez and Thomas. https://canonn.science/codex/non-dockable-megaships-an-introduction/
- Canonn's Lowell page: "There are two Ship Log Uplinks. One is generally mounted on the nose of the ship, the other in its middle." https://canonn.science/codex/lowell-class-science-vessel/

**Both uplinks pay merits: low-medium confidence, and the sources conflict.**
- Supports: one forum post says "some megaships … have two (numbered) Ship Log Uplinks that both count towards PP duty". **(snippet only; thread probably** https://forums.frontier.co.uk/threads/powerplay-2-0-activities.629227/page-12 **— not opened.)**
- Supports: Fandom gives merits "per log uplink scanned", tested at "WAI-374 Lowell Class Researcher in Uiburni". https://elite-dangerous.fandom.com/wiki/Merits (via search snippet)
- Contradicts: other forum replies say "at least one of the megaship designs has *two* uplinks, and you need to scan the right one", and "if it has more than one, the lower-numbered one". **(snippets only)** https://forums.frontier.co.uk/threads/scan-megaships-mission-for-power-play.644901/ and https://forums.frontier.co.uk/threads/scanning-megaships.645200/
- No Frontier statement found.

**Cooldown "7 days from the commander's own scan": not confirmed. Sources disagree.**
- A forum post says megaships are "only scannable once per week (per Cmdr) once the Thursday update goes through you can scan them again". That describes a reset at the weekly tick, not 7 days from the scan. **(snippet only)** https://forums.frontier.co.uk/threads/powerplay-2-0-activities.629227/page-12
- Frontier issue tracker #50643 says the scan aborts "if scanned previously within the 1 week server cycle". Another report there says megaships "can only be scanned once per weekly maintenance cycle". A November 2026 report says the uplink won't rescan "if you have ever scanned it previously", which may be a separate bug. https://issues.frontierstore.net/issue-detail/50643
- The SOTL reference card says "Only once per megaship per fortnight". That is per *megaship*, not per uplink, and fortnightly. https://heatmap.sotl.org.uk/powers/refcard
- No source states a rolling 7 days from the commander's own scan, and none says whether the limit applies per uplink or per megaship.

## Open questions

1. Does scanning an attacked Lowell's uplink (HDR-617, HLD-667, SHP-391) award Powerplay 2.0 merits? The only way to settle it is an in-game test in a system with a suitable Powerplay state.
2. Are these wrecks still in the game, and what exact `SignalName` (and `SignalType`) do they send over EDDN? Check: query our own EDDN listener's stored `FSSSignalDiscovered` signals for Pleiades Sector OI-T c3-7, Deciat and Outotz BX-I c23-1, or ask a commander to FSS those systems.
3. Do any live Lowells still use the legacy "Lowell Class Science Vessel XXX-NNN" name (like CMB-511)? If so, a name-pattern filter would wrongly drop them.
4. Does a Lowell pay for both uplinks, or only one (the "lower-numbered")? The sources conflict; the user's Discord evidence is the only direct support for both.
5. Cooldown: is it a rolling 7 days from the commander's scan, the Thursday weekly tick, or a fortnight (SOTL)? And does it apply per uplink or per megaship?
6. Do live megaships move weekly or every 14 days (Canonn 2022)? Did that change with Powerplay 2.0?
