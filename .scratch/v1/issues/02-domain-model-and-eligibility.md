# Domain model and Operation eligibility

Status: resolved
Blocked by: 01

In `domain`: Powers (canonical names, plus normalisation of Spansh and journal variants such as "A. Lavigny-Duval"), Powerplay State, Contested System, Supporting System range (20/30 ly), and Operation resolution (system plus Pledged Power → Acquisition, Reinforcement, Undermining or none). Add per-Power tables for Capitals, Preferred Activities (keyed by Power, Activity and Operation) and Vulnerabilities, transcribed from `.scratch/v1/sources/powerplay-2.0-activities-first-post.txt` (the Capitals aren't in it, so verify those separately), plus the commodity for each Power and Operation from `.scratch/v1/sources/power-commodities.md`, and rival Vulnerabilities counting as Acquisition in Contested Systems (low confidence), exclude Capitals from Reinforcement and Undermining, mark which Undermining activities a Stronghold Carrier blocks, and the eligibility rules for each v1 Activity from the spec table. Test-first with case tables. Use glossary terms throughout.

## Comments

**2026-11-30, implemented.**
- **Seam:** agreed with the user that tests go through `domain`'s public exports (`normalisePower`, `resolveOperation`, `isSupportingSystem`, `isContested`, `siteEligibility`, `routeEligibility`, `operationsFor`, `preferredActivity`, `vulnerabilities`, `powerCommodity`, `strongholdCarrierBlocks`); the main ranked-Opportunities function arrives with issue 03.
- **Forum markers:** the post's `‡` (divergent) entries are Preferred Activities at low confidence; `†` (replaced Escape Pods) entries are normal.
- **Capitals:** verified against the community wiki's Powerplay page (Archer at Nanomam, Kaine at Tionisla).
- **Conflict threshold:** 0.3 of the acquisition threshold (SOTL card: 36,000 of 120,000 CP). Assumes Spansh/EDDN conflict progress is that fraction; issue 05/06 should confirm.
- **Rival Vulnerabilities in Contested Systems:** use that Activity's Undermining origin rule (so Mining on site counts, low confidence, when Zemina Torval contends). Confirmed by the user on 2026-12-01: the forum post calls Vulnerabilities "additional undermining activities".
- **Not done:** Power Contact presence (no fleet carriers) is left to the API's station filter. Capitals match by system name only.
