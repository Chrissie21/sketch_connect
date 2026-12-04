# Roadmap and acceptance criteria

[Documentation index](README.md) · [Status](STATUS.md) · [AI handoff](AI_START_HERE.md)

This roadmap distinguishes the working baseline from proposed increments. It is not a delivery schedule. Choose the next meaningful user action rather than building every possible adapter in advance.

## Baseline — implemented with recorded evidence

The Go CLI embeds and dispatches a local Sketch plugin. The version 1 batch engine supports editable artboards/groups/shapes/text, style tokens, expanded group templates, stable metadata, selective updates and prototype destinations. Local image/SVG preparation, alpha-preserving monochrome conversion, native import and session font activation are implemented. The opening Fundfolk flow has six artboards and five links.

Earlier runtime checks verified repeated upserts without duplicate IDs, selected manual-edit preservation cases and structural rejection without mutation. These are recorded results, not fresh native verification from the documentation update. [Status](STATUS.md) and [Opening evidence](FUNDFOLK_OPENING.md) define the evidence boundaries.

## Next action for Fundfolk work

1. Read the current Fundfolk handoff, instructions and actual routes before defining the next screen. Earlier route notes are historical.
2. Reopen the existing saved Sketch prototype if needed and identify its actual open document ID.
3. Select one confirmed next user action after welcome, including its success/error/disabled visual states where relevant.
4. Build a small spec patch with stable IDs, approved assets and measured layout anchors.
5. Apply to the same document, inspect the resulting layers/flows, export only needed artboards and review them.
6. Verify click-through behavior for the new path and label simulated application states clearly.

Acceptance: the selected action has editable screens, correct destinations, visual review and an explicit list of behaviors represented only as states. Fundfolk source/assets/backend remain outside this bridge task unless separately authorized. Extending every onboarding screen at once is not necessary to make the next slice useful.

## Increment A — observability and recovery

Recommended infrastructure work when timeout/failure diagnosis becomes a real blocker:

- Add explicit phase outcomes for preparation, preflight, mutation and export.
- Retain local receipts outside temporary plugin extraction, with deliberate cleanup/retention.
- Provide request identity and a result lookup mechanism before introducing automatic retry behavior.
- Offer read-only document discovery and a target-specific change plan.
- Consider single-writer locking to prevent competing CLI mutations; define stale-lock recovery before shipping it.

Acceptance: an export failure can be distinguished from mutation failure, and a CLI wait timeout leaves enough information to inspect/reconcile the request without creating another document. Persisted receipts must not claim exactly-once execution or reconstruct unknown partial state without evidence.

None of these commands or guarantees exists today. Implement one complete recovery scenario before expanding the surface.

## Increment B — native design reuse

Native Symbols and Shared Styles are possible next adapters when a concrete design needs them. First determine creation/update APIs supported by Sketch 101.8, ownership rules, detachment behavior and the effect of edits on every instance.

Acceptance: one component can be reused and updated in-place with actual native identity, instance overrides preserved as documented, and existing unrelated styles/components untouched. Do not relabel today's group templates or copied style tokens as native reuse.

## Increment C — missing visual and interaction primitives

Prioritize from real references: vector path editing, effects, clipping/cropping, layout constraints, scrolling, overlays, gestures or timing. For each, first confirm host support, then define schema and patch semantics, then verify one native case and its playback/visual behavior.

Acceptance: one requested visual/interaction behavior works through an explicit adapter and is documented with limits. If Sketch cannot reproduce exact spring motion, typing or conditional logic, use the real application for evaluation and keep the prototype representation clear.

Deletion and migration deserve separate designs. Define external-ID scope, flows referring to removed artboards, manual children, copied tags and undo/recovery behavior before adding destructive operations. Never implement global cleanup as an incidental helper.

## Increment D — AI discoverability

A thin MCP wrapper or an explicit skill could make the stable local CLI discoverable from other projects. Preserve the CLI as the underlying implementation; document installation, absolute binary path, permission boundaries and target selection. This project currently is neither an installed MCP server nor a globally registered skill.

Acceptance: the adapter exposes only implemented operations, requires the same explicit creation/update choice, reports partial/unknown outcomes honestly and does not create prototypes during connectivity checks.

## Tests appropriate to each change

| Change | Useful verification |
| --- | --- |
| Documentation/navigation | Local link checks, balanced fences, valid embedded JSON and SVG |
| Pure schema logic | Node tests for accepted/rejected cases and input immutability |
| Asset conversion | Go tests for dimensions/alpha/cache/errors on the supported platform |
| New native adapter | One scoped in-app check using the existing disposable document |
| Interaction support | Target inspection plus actual prototype playback |
| Persistence behavior | Explicit save/reopen evidence, not PNG output |

Do not repeat established native smoke tests for a docs-only update. Once appropriate checks pass, continue to the concrete reviewable result. Leave changes uncommitted until authorized.

## Documentation maintenance

Keep [Batch format](BATCH_FORMAT.md) and [Assets](ASSETS.md) authoritative for supported input. Keep [Protocol](PROTOCOL.md) accurate about the current transport. Add verified capabilities and artifact references to [Status](STATUS.md), and update [AI handoff](AI_START_HERE.md) with the next action and any unresolved failure. Historical notes should remain clearly historical.
