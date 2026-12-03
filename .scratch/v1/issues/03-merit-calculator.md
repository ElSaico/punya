# Merit formula table and calculator

Status: resolved
Blocked by: 02

A versioned formula table: one entry per Activity and Operation, each with a base Control Points value per unit, a source URL, a confidence level and a date. Starting values come from the community wiki (https://elite-dangerous.fandom.com/wiki/Merits) and the SOTL reference card (https://heatmap.sotl.org.uk/powers/refcard). Use its worked examples as test cases: a Kaine ship scan with 3 base CP earns 26 merits; an Antal undermining donation of 1M Cr with 27 base CP earns 64 merits at −50% penalties. The calculator:
- computes a Merit Rate and a Merit Projection (quantity, Ship Profile cargo, power commodity allowance by rank);
- follows the pipeline in spec.md, Merits: Preferred Activity bonus and round up, then Control Point penalties, then merit modifiers added together, then ×4 (×6 for exploration data);
- outputs a value or a range together with its confidence.

Test-first.

## Comments

**2026-12-01, implemented.**
- **Seam:** agreed with the user that `rankOpportunities(activity, candidates, context)` is the main function, built now with the Site and Route candidate shapes the API must return (issues 08/09). The worked examples use non-v1 Activities (Scan Ships and Wakes, Aid Missions), so they go through a second export, `estimateMerits`, which the calculator panel can also use.
- **Resistance** is always a range from −20% to +30% (user's call, 2026-12-01). Emergency Defence and Overkill come from `stateProgress` (below 0 or 1 and over); when it's unknown they widen the range.
- **Base values:** the wiki lists observed Merits, mostly from one Archon Delaine tester. Base Control Points reverse the ×4, the tester's Preferred bonus and the Operation's general modifier. Undermining bases are lower bounds, since the testers' penalties are unknown, so the top of an Undermining range is about the observed value.
- **Mining** follows the sale value (forum figures of about 0.75 Merits per 1k Cr reinforcing and 0.55 undermining). The source forum pages couldn't be fetched to verify, so these values are low confidence.
- **Rounding:** Control Points round up per hack or scan, and per load for tons and credits. Final Merits round to the nearest whole number. Both worked examples match: Kaine 26 is the top of 16 to 26, and Antal 64 is the bottom of 64 to 124.
- **Allowance:** no table exists. It's interpolated from rank 1 = 15, rank 12 = 60 and rank 100 = 250, and is low confidence when it caps a load.
- **Not done:** rank merit perks (no source), per-Cycle totals (not needed while Resistance is a range), widening ranges for low-confidence formulas (left to the UI, which shows `confidence`), and treating a stale `stateProgress` as unknown. The 3-origins cap and distance, age and pad filters stay with the API.
