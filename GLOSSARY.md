# Punya

Punya helps Elite: Dangerous commanders find where to earn Powerplay merits for their Power, and estimates how many merits each opportunity is worth.

## Language

### Powerplay

**Power**:
One of the in-game political factions that commanders pledge to and that controls systems.
_Avoid_: Faction (that's a minor faction, a different game concept)

**Pledged Power**:
The single Power the commander currently supports; it frames every search.
_Avoid_: Main power, my power

**Rival**:
Any Power other than the Pledged Power.
_Avoid_: Enemy, opponent, other Power

**Merit**:
Personal Powerplay currency a commander earns for their Pledged Power by performing Activities.
_Avoid_: Points, score

**Control Points**:
A system's Powerplay strength, moved by commanders' Activities and settled at each Cycle tick. Not what Punya calculates.
_Avoid_: Points, CP progress

**Powerplay State**:
A system's standing in Powerplay: Unoccupied, Exploited, Fortified or Stronghold.
_Avoid_: Control state, status

**Friendly System**:
A system the Pledged Power controls (Exploited, Fortified or Stronghold).
_Avoid_: Own system, our system

**Unfriendly System**:
A system another Power controls.
_Avoid_: Enemy system, hostile system

**Capital**:
A Power's headquarters system, a permanent Stronghold that can't be reinforced or undermined.
_Avoid_: HQ, home system

**Stronghold Carrier**:
A Power's special carrier whose presence in a system blocks most Undermining Activities there.
_Avoid_: Power carrier

**Operation**:
What an Activity does for the Pledged Power in a given system: Acquisition (unoccupied system in range), Reinforcement (Friendly System) or Undermining (Unfriendly System).
_Avoid_: Mode, action type

**Activity**:
A specific thing a commander does to earn Merits, such as mining, bounty hunting or hauling power commodities. Each Activity is valid for one or more Operations.
_Avoid_: Task, mission

**Preferred Activity**:
An Activity that a particular Power rewards with bonus Merits in a particular Operation; the same Activity may be preferred in Acquisition but not in Reinforcement.
_Avoid_: Favoured activity, bonus activity, ethos activity

**Vulnerability**:
An Activity that a Power is additionally weak to, making it an Undermining Activity in that Power's systems.
_Avoid_: Weakness

**Contested System**:
An unoccupied system in which two or more Powers have passed the conflict threshold and compete to acquire it.
_Avoid_: Conflict system

**Supporting System**:
A Fortified or Stronghold system of the Pledged Power whose range (20 ly or 30 ly) covers another system, letting Acquisition happen there.
_Avoid_: Anchor, source system

**Power Contact**:
The station contact where commanders collect and deliver power commodities and hand in Powerplay items.
_Avoid_: Powerplay broker, PP contact

**Cycle**:
The weekly Powerplay period ending at the Thursday tick, when Control Points are settled and per-cycle totals reset.
_Avoid_: Week, round

### Searching

**Reference System**:
The system a commander searches from; distances in results are measured from it.
_Avoid_: Home, current location

**Opportunity**:
One search result: a Site or Route where an Activity earns Merits for the Pledged Power, with its estimated Merits.
_Avoid_: Result, target, hit

**Site**:
An Opportunity at a single place, such as a station for holoscreen hacking, a megaship or a Resource Extraction Site.
_Avoid_: Location, spot

**Uplink**:
The Ship Log Uplink a commander scans on a non-dockable megaship for Megaship Scanning; each one pays a commander Merits once per Cycle. Lowell-class megaships carry two, every other class one.
_Avoid_: Datalink (any scannable link, not just these), data point

**Route**:
An Opportunity between two places: an origin where the commander picks up, buys or mines, and a destination where they deliver or sell.
_Avoid_: Trip, run, loop

**Ship Profile**:
A commander's description of a ship (landing pad size, cargo capacity, jump range) used to filter Opportunities and estimate Merits per trip.
_Avoid_: Loadout, build

**Merit Rate**:
The estimated Merits an Opportunity yields per unit of effort (per ton, per hack, per million credits of bounties).
_Avoid_: Yield, ratio

**Merit Projection**:
The estimated total Merits for an Opportunity given a quantity the commander enters or their Ship Profile implies; for a megaship, one visit that scans each of its Uplinks once.
_Avoid_: Total, forecast

**Confidence**:
How firmly community sources back an estimate or eligibility rule: low when they disagree, when none documents it, or when the only source is tentative.
_Avoid_: Accuracy, certainty, reliability

**Data Age**:
How long ago the information behind an Opportunity was last observed in-game.
_Avoid_: Freshness, staleness
