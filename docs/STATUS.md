# Verification and handoff

## Latest documentation review — 31 October 2026

Added an illustrated [architecture](ARCHITECTURE.md), [transport/recovery reference](PROTOCOL.md), [operations guide](OPERATIONS.md), [roadmap](ROADMAP.md), [documentation index](README.md) and [references](REFERENCES.md); expanded the existing handoff and root navigation. The review used the indexed local source, source snippets and existing artifacts/docs. Documentation checks cover local links, JSON examples, Markdown fences and SVG structure.

No native Sketch commands, new design documents, design edits, runtime tests, toolchain changes, commits or pushes were performed for this update. The sections below retain historical implementation and verification notes. Installed app version, open document IDs and Fundfolk source HEAD were not refreshed.

Read later historical increments as superseding earlier scope statements: image/SVG import and fonts were added in 0.3 after being absent in 0.2. Original demo playback was subsequently user-confirmed; four-screen Pocket playback remains unconfirmed. Do not treat early “unsaved” wording as proof of no disk persistence, because Sketch may auto-save.

The transport currently has no durable queue/result journal, request deduplication, revision checking or cancellation endpoint. Proposed improvements are listed separately in the roadmap. Manifest package version remains `0.1.0`; the historical 0.2/0.3 labels describe feature increments.

## Environment

- Installed Sketch: `/Applications/Sketch.app`, version 101.8 (Info.plist verified).
- Bundled `sketchtool help run`: supports plugin bundles, command identifiers, JSON context, and execution options.
- User reports a modified/cracked build. No licensing modifications are part of this project.

## Local checks

- `gofmt -w main.go`: completed.
- `go build -o bin/sketch-connect .`: passed.
- `node --check plugin/PrototypeBridge.sketchplugin/Contents/Sketch/bridge.js`: passed (syntax only, not a substitute for Sketch execution).
- Codebase graph indexed locally.
- `go vet ./...`: passed.

## Runtime

- `doctor`: passed on the installed app; document, artboard, and export APIs available; API version 2.0.0; JSON context and native response-file transport work.
- `demo`: passed; created a new unsaved document containing three artboards.
- PNG outputs verified as 390 × 844; Welcome preview visually inspected as a basic connection demo, not a polished design.
- All three primary-button flow target IDs point to the expected next artboard, forming Welcome → Your account → Dashboard → Welcome.
- `inspect`: passed against the generated document, returning the same document ID and nested layer data.
- Actual clicking and playback in Sketch's prototype preview still require a user check. Programmatic flow IDs alone do not prove playback behavior.
- Evidence: `artifacts/doctor.json`, `artifacts/demo-result.json`, `artifacts/document.json`, and `artifacts/demo/*.png`.

Compatibility findings: disable the CocoaScript preprocessor for plain JavaScript; use native NSString file writing (unbundled Node `fs` is unavailable); pass CLI JSON using `--context=<json>` (the space-separated spelling was interpreted incorrectly); custom fields arrive under `context.context`.

## Boundaries

No commits, pushes, deployment, license bypasses, or arbitrary selector dispatcher. New examples and verification use separate unsaved documents. Updates require an explicit document ID.

## Batch engine (0.2)

- Added `apply --file`, `validate --file`, and explicit `--document ID` targeting.
- Added pure schema validation and expansion, reusable group templates with child overrides, style tokens, rounded shapes, prototype links, stable per-layer metadata, and selective updates.
- Pocket example: 52 expanded layers, four 390 × 844 artboards, four exported PNGs. Programmatic inspection confirms dashboard → group → contribution → confirmation → dashboard targets. Dashboard and confirmation previews visually inspected.
- Five Node tests passed, including component expansion, input immutability, parent ordering/cycles, missing references, duplicate IDs, malformed geometry/style, and unknown properties/overrides.
- Runtime verification passed in a separate document: reapplying preserves all layer IDs and produces no duplicates; an independently edited text value and untagged manual layer survive; missing parents, new nodes without geometry, and type changes are rejected with identical before/after document inspection.
- Runtime evidence: `artifacts/verification/result.json`, `first.json`, `snapshot.json`, and `screen.png`. Sample evidence: `artifacts/pocket-result.json`, `pocket-inspect.json`, and `pocket/*.png`.
- `--context` supplies bridged native values in 101.8. The nested batch spec is transported as a JSON string and parsed into plain JavaScript before validation. Empty native NSStrings must not be used directly as boolean flags.
- New unsaved documents may not have an undo manager. Grouping is conditional and reported as `undoGrouped`; native/export exceptions can leave partial results, so no atomicity claim is made.
- Prototype playback for the original three-screen demo was confirmed by the user. The new four-screen flow has programmatic target verification; its live playback remains a user check.

See [BATCH_FORMAT.md](BATCH_FORMAT.md) for patch semantics and current feature boundaries. Native Symbols, native Shared Styles, images, deletion, arbitrary interactions and application logic are not implemented in this increment.

## Resource constraint correction

The user reported excessive Sketch windows and machine pressure after test retries. Runtime tests stopped. The verification script now requires explicit `--document` reuse or explicit `--new-document`; there is no automatic creation default. The local AGENTS.md requires reuse of one disposable test document, pure checks by default, and no further native tests without a user-requested run. Added narrowly scoped `cleanup-tests` for tagged verification documents without unrelated page content; it does not target prototypes or delete files. Sketch auto-saved these new documents into its iCloud folder, so an unsaved-only filter was insufficient and was corrected. Cleanup evidence is recorded in `artifacts/test-cleanup.json`.

The `saved:false` field in existing generation responses means the tool did not explicitly save the document; it does not rule out Sketch automatic saving. Newly created documents should not be assumed diskless.

## Asset import and source-backed Fundfolk opening (0.3)

- Implemented native macOS raster preparation via CGO/AppKit/CoreImage/ImageIO, with content-addressed cache, source-relative paths and alpha preservation. PNG/JPEG/WebP accepted; source originals unchanged.
- Added image layers, editable SVG groups, contain/stretch fit, and login-session CoreText font activation. No new third-party package or permanent font installation. Added condensed font and kerning properties.
- `prepare` performs conversion and font metadata locally without contacting Sketch. `apply --no-export` skips previews. `apply` and `demo` now require an explicit document creation choice; new-window creation cannot happen just because `--document` was omitted.
- Read current Fundfolk source at HEAD `0ffabd4752d2bd661c9cde0640d26f9a9438a862`; the welcome is now asset-free, superseding older historical collage notes. No Fundfolk code/assets/dependencies were changed; no Flutter tests/builds/launches were run.
- Built six source-backed artboards (five introductions → welcome), using current WebPs, copy, palette, type families and layout anchors. One design document was created after confirming no design document was open; no disposable test documents were created. All corrections used ID `7E0BD306-C6AD-4ED0-ACBD-F422A71E2096`.
- Actual asset pipeline and font activation succeeded inside Sketch. Final inspection verifies five flow targets, preserved image dimensions, native display font family, six 390 × 844 PNGs and one-line Community attribution. Intro 1 and welcome previews visually reviewed. Evidence: `artifacts/fundfolk-verification.json`, `fundfolk-inspect.json`, `fundfolk-result.json`, `fundfolk-patch-result.json`, and `fundfolk/*.png`.
- SVG resizing correction: Sketch scales descendants when assigning the group frame. Removed manual recursive rescaling, which applied factors repeatedly. A transparent canvas rectangle preserves SVG viewBox margins. One obsolete SVG layer is hidden in the working design; the current spec contains the corrected node.
- Full onboarding/authentication/questionnaire/homepage, actual gestures/spring motion/input and pixel equivalence remain unimplemented/unverified. See `docs/FUNDFOLK_OPENING.md` and `docs/ASSETS.md`.
- Full specs now travel in a private request JSON file, with only its path in CLI context; this avoids macOS command-line argument-size limits for larger flows. Validated the 81-node Fundfolk spec against the same open document through this transport without editing or exporting.
- Final local checks: Go build, Go tests (asset conversion/alpha/cache/input errors and explicit document-choice guard), Go vet, six Node schema tests, and documentation links passed. No further design or verification documents were created during these checks.
