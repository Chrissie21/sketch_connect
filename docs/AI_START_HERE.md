# Start here: AI handoff

Project: `/Users/weirdoo/Documents/Code/sketch_connect`.

Read this file, root `AGENTS.md`, `docs/STATUS.md`, and `docs/BATCH_FORMAT.md` before using or extending the tool. The batch engine and asset import are implemented. Six Fundfolk opening screens are built; the complete onboarding-to-home prototype is not built. Read `docs/FUNDFOLK_OPENING.md` for the actual design and source evidence.

## Architecture documentation and resumption map

Documentation expanded on **31 October 2026**. Read the [documentation guide](README.md), [architecture and source map](ARCHITECTURE.md), [protocol and recovery](PROTOCOL.md), [operations](OPERATIONS.md) and [roadmap](ROADMAP.md) when you need more detail. The [standalone SVG](illustrations/architecture.svg) summarizes the current components.

This update inspected local source through the existing code graph and reviewed prior evidence. It did not run native Sketch commands, alter designs, rebuild the tool or establish fresh runtime compatibility. Existing IDs and source hashes remain historical until checked for the resumed task.

There is no persistent queue, job-history lookup, cancellation API, automatic retry deduplication, revision lock or MCP server. Requests use private temporary files which are cleaned on CLI return; a timeout can leave in-app work running. Inspect and repair the same document deliberately after uncertainty.

If continuing Fundfolk, reconfirm the actual current route after welcome, then build one complete visual/click-through slice in the existing document. If extending the bridge, select an actual needed capability from the roadmap and verify its ownership, patch and failure behavior. Do not restart architecture experiments or create another demonstration document just to rediscover the working connection.

## What this tool is

A Go command-line client embedding a JavaScript plugin for Sketch 101.8. It runs in the existing Sketch application through bundled sketchtool, accesses the document model, and produces JSON responses and PNG previews. This is a local CLI integration, not an installed MCP server or globally registered AI skill. Another AI needs filesystem/terminal access on this Mac and the project path. It will not automatically discover the tool from a different project or computer.

## Entry points

- `main.go`: flags, embedded plugin extraction, process timeout, JSON request/response transport.
- `plugin/PrototypeBridge.sketchplugin/Contents/Sketch/bridge.js`: command dispatch and inspection.
- `.../spec.js`: pure batch validation, style resolution, component expansion, dependency ordering.
- `.../batch.js`: stable metadata, preflight, selective document edits, prototype links, export.
- `.../import-assets.js`: native image decoding and editable SVG imports. `assets.go` and `asset_native_darwin.*`: path resolution, content cache, native raster conversion, session font activation.
- `examples/pocket-flow.json`: working four-screen, 52-layer example.
- `tests/spec.test.js`: pure checks; `scripts/verify-runtime.py`: explicit-target native integration check.
- Codebase graph project: `Users-weirdoo-Documents-Code-sketch_connect`; reindex after substantive changes before discovery if stale.

## Working safely on this Mac

1. Prefer local source/schema checks. Do not launch the native verification script merely to rediscover established behavior.
2. Keep one design document and update it by explicit ID. Never create a fresh document on every iteration. Do not run the `demo` command as a routine connectivity check.
3. Current Fundfolk design ID/evidence is in `artifacts/fundfolk-result.json` and `docs/FUNDFOLK_OPENING.md`. Pocket is an older example; its document was closed before the Fundfolk design run. Treat IDs as historical until an authorized `inspect --document ID` confirms that document is still open. If closed, ask the user to reopen their saved prototype; do not silently generate a replacement.
4. Preserve original demo and Pocket documents. Disposable verification documents were closed after the user reported excessive windows. Do not reopen or recreate them without a requested native run.
5. `apply` requires `--document ID` or explicit `--new-document`. Deliberately create a new prototype only when needed, then retain its returned ID for every patch. `demo` also requires `--new-document`. Sketch may auto-save new designs to iCloud. Use `--no-export` for edits that do not need new PNGs.
6. Structural validation is preflight, not transactional rollback. Timeouts may leave in-app work running. Do not immediately retry a timed-out mutation.
7. Keep all code, specs and docs here. No commits, pushes, deployments, or licensing modifications.

## Commands

```sh
cd /Users/weirdoo/Documents/Code/sketch_connect
go build -o bin/sketch-connect .
./bin/sketch-connect help
node --test tests/spec.test.js
./bin/sketch-connect prepare --file examples/fundfolk-opening.json --output artifacts/fundfolk
```

After a native edit is authorized and its document is known:

```sh
./bin/sketch-connect inspect --document OPEN_DOCUMENT_ID
./bin/sketch-connect validate --file examples/your-flow.json --document OPEN_DOCUMENT_ID
./bin/sketch-connect apply --file examples/your-flow.json --document OPEN_DOCUMENT_ID --output artifacts/your-flow
```

`validate` uses Sketch and therefore is not a file-only check. `prepare` does local asset conversion/font metadata without contacting Sketch or activating fonts. Offline normalization can be run through Node's `require('./plugin/PrototypeBridge.sketchplugin/Contents/Sketch/spec').normalize(spec)`. Build asset support on macOS with CGO and command-line tools; read `docs/ASSETS.md` for source-relative paths, font lifetime and format limits.

All command options follow the command. Failures return JSON and nonzero status. Generated properties supplied in a batch are reapplied; omitted properties/layers remain. Use minimal patches to preserve manual changes. Template instances are groups, and style tokens are copied properties; they are not native Symbols or Shared Styles.

## Verified scope and next work

Verified in Sketch: plugin execution, document inspection, generation/export, four-screen link targets, repeated upserts without duplicate IDs, independent text/manual-layer preservation, and rejection of three invalid batch categories without mutation. The user confirmed playback of the original three-screen demo. New four-screen playback has not been user-confirmed.

Current primitives can compose substantial screens and represent UI states with separate linked artboards. Bitmap import, monochrome conversion with alpha, SVG vector import and local font activation are implemented and verified on the source-backed Fundfolk opening. Images are embedded; fonts are registered for the login session, with no permanent installation. Missing from the batch format: arbitrary vector path editing, native Symbols/Shared Styles, richer effects/layout constraints, scrolling/overlays/gesture/timing controls, input handling, conditional logic, and application/backend execution. Some may be possible through Sketch and need targeted adapters; they are not implemented merely because Sketch supports them.

For Fundfolk, first follow [FUNDFOLK_PROTOTYPE_PLAN.md](FUNDFOLK_PROTOTYPE_PLAN.md). Reconfirm the actual source flow and supplied references before authoring. Do not replace Fundfolk's styling with the generic Pocket example. No Flutter changes or backend integration are authorized by this handoff alone.

## Paste-ready instruction for another AI

> Work in `/Users/weirdoo/Documents/Code/sketch_connect`. Read `AGENTS.md`, `docs/AI_START_HERE.md`, `docs/STATUS.md`, and `docs/BATCH_FORMAT.md`. Use the existing Go CLI and Sketch plugin to build editable UI and click-through flows. Keep one Sketch document and patch it by explicit ID. Respect the Mac's resource constraints: no repeated native tests or new test windows. Preserve manual edits and existing prototypes. Report unsupported interactions accurately. Keep changes local and uncommitted.
