## Agent skills

### Issue tracker

Read [the adoption handoff](openspec/adoption/handoff.md) before starting work. Accepted specifications live in `openspec/specs/`. Each change owns implementation work in its `tasks.md`. Wayfinder owns discovery, and GitHub Issues holds external intake. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- CASD rules. Copy this section into the project's AGENTS.md. Keep it intact so a kit update can replace it as a whole. -->

## CASD

This project follows CASD, at the kit version recorded in `openspec/casd.toml`. Read this section before starting any work. Its procedures are the CASD skills listed at the end, installed in the developer's user-level skills folder. A harness that cannot load skills can read each one as a document, `<name>/SKILL.md` in that folder. If the skills are missing, or their `kit-version` differs from the project's, tell the developer before going on; `casd-setup` updates the project.

### Where things live

- **Hold state and the next eligible work:** the `context` in `openspec/config.yaml`. Work only on modules that are not on hold.
- **Accepted behavior:** `openspec/specs/<capability>/spec.md`. It changes only through an archive (see _Archive_), never by direct edits.
- **An active change:** `openspec/changes/<change>/`, with `proposal.md`, `design.md`, one delta per affected capability under `specs/`, and `tasks.md`.
- **Implementation work:** the change's `tasks.md` is the only task list. It holds task IDs, owners, blockers, checks, completion and evidence, and the developer's approvals and acceptance. Do not create a second plan or ticket file.
- **Decisions and evidence:** short sections in the change's own files, or a linked record when detail warrants it.

### Authority

- The developer owns product intent. Implementation starts only after the developer has approved the change's scope in writing.
- A written confirmation in the working conversation is enough. Record a summary of it in the change's `tasks.md`: what was approved, by whom, when, where, and the Git revision the developer reviewed. The exact words are not needed. Never record it in the proposal, design or deltas: the archive helper blocks when they differ from the approved revision.
- Take the change back to the developer when its scope, behavior or acceptance criteria change materially, and record the new approval the same way.
- Production operations, spending, access to secrets, external services, creating accounts and publishing anything need the developer's explicit authorization each time. An approval in one context does not extend to another.

### Specifications

- A requirement heading carries only its ID, such as `### Requirement: AC1`. Put the title and meaning in the text. To retitle, use `RENAMED`; never reuse an ID that was removed.
- Each requirement has at least one `#### Scenario:` with a **WHEN** and a **THEN**.
- A delta that creates a capability starts with a `## Purpose` of at least 50 characters. OpenSpec copies it into the new baseline.
- Before writing, surface assumptions or readings that could change the result. Record which question stays open when the evidence runs out.

### Security note

When a change adds or alters a trust boundary, its `design.md` has a **Security** section. Trust boundaries include a network service or outbound path, a credential, an external integration, an authentication path, and data crossing a boundary. The section covers:

- what is protected, and what can reach each new component;
- the encryption and authentication on each hop;
- the security defaults of each pinned component, as observed on the running component rather than assumed;
- the residual risks, which the developer accepts in writing.

If the scope later touches a boundary again, update the note before asking for approval again.

### Evidence

- Record what ran, on which Git revision and in which environment, and the result: `passed`, `failed`, `untested` or `inapplicable`. An applicable check that never ran stays `untested`.
- A new candidate commit needs the project's gates run again on that commit.
- A failed required check blocks acceptance. A waiver is a separate record with its authority, scope and reason, and the failed result stays visible.
- A checked task box is not evidence, and OpenSpec's artifact status is only navigation.

### Archive

After the developer accepts the result, archive the change with the helper that comes with the `casd-accept` skill, from the project root:

```sh
python3 <casd-accept skill folder>/scripts/casd-archive <change> --reviewed <revision>
```

`<revision>` is the one named in the latest recorded approval. The helper never commits. When it confirms that the new baseline reads exactly as the accepted deltas, the developer's acceptance covers the archive and it is committed without a second review. If it reports a difference, the developer reviews the uncommitted baseline diff before it is committed. Never change the baseline through OpenSpec's generated archive or sync workflows, and never pass bypass options to `openspec archive`.

### Working principles

- **Think before coding:** inspect the evidence and name alternative readings before acting.
- **Simplicity first:** choose the least complex design that meets the approved behavior. Name the need behind any extension.
- **Surgical changes:** every edit traces to approved scope or a necessary consequence. Propose unrelated improvements separately.
- **Goal-driven execution:** start each slice with an observable success condition. End it with evidence, an authorized exception or an explicit failure.

### Skills

| Step                                   | Skill          |
| -------------------------------------- | -------------- |
| Frame the outcome                      | `casd-frame`   |
| Choose the review depth                | `casd-depth`   |
| Specify and get authorization          | `casd-specify` |
| Apply and verify one slice             | `casd-apply`   |
| Accept and archive                     | `casd-accept`  |
| Install or update CASD in this project | `casd-setup`   |

Adopting CASD starts with the skill for the project's starting point. Each one ends in its convergence step.

| Starting point                                          | Skill                            |
| ------------------------------------------------------- | -------------------------------- |
| Existing project with written specifications            | `casd-brownfield-from-specs`     |
| Existing project with a story or ticket backlog         | `casd-brownfield-from-backlog`   |
| Existing project with code but no written specification | `casd-brownfield-from-code`      |
| Existing project: convergence                           | `casd-brownfield-converge`       |
| New project from a vague idea                           | `casd-greenfield-from-idea`      |
| New project from a written brief                        | `casd-greenfield-from-brief`     |
| New project from a research question                    | `casd-greenfield-from-research`  |
| New project from a throwaway prototype                  | `casd-greenfield-from-prototype` |
| New project from an external body of rules or standards | `casd-greenfield-from-rules`     |
| New project from a visual design                        | `casd-greenfield-from-design`    |
| New project: convergence                                | `casd-greenfield-converge`       |

Skills marked _provisional_ in their header have not yet carried a real project through adoption and one archived change. Record any gap you hit in the adoption record.

<!-- End of CASD rules. -->

<!-- Optional CASD block for projects that operate servers or other infrastructure. Copy it below the CASD section of AGENTS.md. -->

### Infrastructure guardrails

- Pin every dependency, image and tool to an exact version. Linters are the exception: they only report and never change behavior, so they may follow their latest release, and a newer one can find real defects. When an upgrade reports new findings, fix them, or record why not, in the change that meets them.
- Run the project's infrastructure gate before every commit that touches infrastructure.
- Preview every production change with a check-and-diff run before applying it.
- Ask the developer before any command that touches a real server, even a read-only one.
- Ask before adding a tool, image, paid service or open port, or relaxing any hardening.
- Never create accounts or buy services; the developer does that.
- Never commit secrets or their passwords in plain text, and never print them.

<!-- End of CASD infrastructure guardrails. -->
