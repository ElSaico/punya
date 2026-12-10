# Punya adoption handoff

**Project hold: lifted by the developer on 10 December 2026.** The current hold state and eligible work live in `openspec/config.yaml`. At adoption the hold was active and no application work was eligible. The developer approved the CASD adoption pilot on 5 December 2026. Product decisions can be confirmed in writing.

After the hold is lifted, tickets 09 and 10 have resolved predecessors. Ticket 14 also has resolved predecessors and belongs to the human operator. Ticket 11 still depends on 10, ticket 12 on 09 and 11, and ticket 13 on 10. No imported open ticket has a recorded claim. Each change’s tasks file carries its original edges, including resolved predecessors. [Ticket and criterion inventory](tickets.md) · [All 62 story dispositions](stories.md)

The eight resolved tickets document implementation history. Five open tickets have the original agent-ready label and one has the human-ready label. No application feature, provisioning operation or release is authorized by this migration.

## Reconciled evidence

- Stronghold Carrier detection follows ADR 0003. Localized name evidence can establish presence. Absence from a qualified arrival list is an inference. At equal timestamps presence wins. Split lists and previously unknown systems can temporarily produce an incomplete picture. The earlier uncertainty in the v1 spec is historical. [Decision and field observation](../../docs/adr/0003-stronghold-carrier-presence-from-eddn.md)
- One megaship visit projects two Uplinks for a Lowell-class and one otherwise. The accepted payout model is once per Cycle per Uplink. The three attacked wrecks HDR-617, HLD-667 and SHP-391 have unverified payouts. The count describes the model; actual wreck yields remain open. [Wreck research](../../.scratch/v1/sources/thargoid-attacked-lowell-class.md)
- Ticket 02’s original forum reference ends in `.txt`. The committed source is [the HTML snapshot](../../.scratch/v1/sources/powerplay-2.0-activities-first-post.html). [Power Commodities research](../../.scratch/v1/sources/power-commodities.md)
- [Glossary](../../GLOSSARY.md), [hosting decision](../../docs/adr/0001-backend-on-a-vps-not-cloudflare.md), [non-commercial decision](../../docs/adr/0002-non-commercial.md) and [Wayfinder conventions](../../docs/agents/issue-tracker.md) retain their existing roles.

Frozen source and clean pilot checkout: `4c8aa68b6cfd575de34f15ec7fbd64186f24a85e`. Run `openspec validate --all --strict` and `python3 openspec/adoption/verify.py` at the repository root.

## Adoption verification

OpenSpec 2.3.0 validated all nine baselines and six proposed changes in strict mode. The inventory reconciled 62 stories, 14 tickets and six task owners. Seven deliberate faults were rejected: a missing story, a missing disposition, a dropped blocker, a changed human owner, a changed claim, a false completion and a broken evidence link.

The frozen-lockfile install, lint and typecheck passed on Node 26 and pnpm 12.23.0. The local domain and web suites passed (175 and 1 tests respectively). The local workspace had no container runtime for the PostGIS suite. Consult the repository's CI check for the full suite at the candidate revision.

The inventory verifier checks the adoption snapshot. Run it at the adoption revision to reproduce this evidence. Later feature work can legitimately change task completion, claims and the glossary.

## Kit gaps

- **Kit 0.3.0, 10 December 2026:** `casd-specify` records the approval in `proposal.md`, but `casd-archive` blocks when `proposal.md` or `design.md` differ from the reviewed revision. So recording an approval blocks its own archive. route-opportunities worked around this: the developer confirmed the inputs at the revision holding the record, and that confirmation lives in its `tasks.md`.
