# Operations, iteration and troubleshooting

[Documentation index](README.md) · [Protocol](PROTOCOL.md) · [Assets](ASSETS.md)

This guide separates file-only checks from commands that execute inside Sketch. Existing runtime evidence is sufficient for routine documentation/schema work; avoid repeating native tests just to reconfirm it.

## Build and local checks

```sh
cd /Users/weirdoo/Documents/Code/sketch_connect
go build -o bin/sketch-connect .
./bin/sketch-connect help
node --test tests/spec.test.js
go test ./...
go vet ./...
```

These commands do not launch Sketch. Go asset tests use native macOS facilities, so “local” does not mean completely platform-independent. Building native asset support needs macOS command-line tools and CGO. The plugin is embedded at build time; rebuild after JavaScript changes.

Use Node normalization for a file-only schema check:

```sh
node - <<'JS'
const fs = require('node:fs');
const spec = require('./plugin/PrototypeBridge.sketchplugin/Contents/Sketch/spec');
const source = JSON.parse(fs.readFileSync('examples/pocket-flow.json', 'utf8'));
const plan = spec.normalize(source);
console.log(JSON.stringify({project: plan.project, nodes: plan.nodes.length}));
JS
```

This checks the pure format, not native fonts, actual layer types in an open document, image decoding or playback. `validate` is a native command, even when it makes no target document changes.

## Prepare assets without contacting Sketch

```sh
./bin/sketch-connect prepare --file examples/fundfolk-opening.json --output artifacts/fundfolk
```

This resolves local paths, creates/reuses the `.assets` cache and reports font metadata without activation. It is not a complete schema-validation replacement. Source originals are preserved. Asset/font paths resolve from the spec directory, while the output path resolves from the current shell directory.

Use [Assets](ASSETS.md) for format/size limits, alpha-preserving monochrome preparation, SVG handling and font family names. Font activation performed by native apply/validate is login-session scoped, can affect availability in other apps, and does not embed font files in the design. Keep source paths stable.

## Continue an existing design

First locate the saved design and open it in Sketch if necessary. Historical IDs in artifacts do not guarantee the document remains open. Do not generate a replacement when the original is merely closed.

After native work is authorized, use the explicit open document ID:

```sh
./bin/sketch-connect inspect --document OPEN_DOCUMENT_ID
./bin/sketch-connect validate --document OPEN_DOCUMENT_ID --file examples/your-patch.json
./bin/sketch-connect apply --document OPEN_DOCUMENT_ID --file examples/your-patch.json --no-export
```

`examples/your-patch.json` is a placeholder you must author; it is not a shipped file. Include ancestors and only the properties you intend to change. Omit unchanged assets/fonts when practical. Full-spec reapplication intentionally reapplies its text, frames and styles, so it can overwrite a person's changes to those supplied fields.

Use an explicit output directory and omit `--no-export` when fresh previews are needed. Apply exports artboards included in the batch, including ancestor artboards. There is no standalone preview/export command in the current CLI. Reusing an output directory overwrites matching node-ID PNG filenames; use a separate directory to preserve earlier visual evidence. For SVG edits, keep cache paths consistent or omit unchanged asset assignments.

## Deliberately start a new design

Only when the task needs another design document:

```sh
./bin/sketch-connect apply --new-document --file examples/pocket-flow.json --output artifacts/pocket
```

Capture the returned `data.documentId` and use it for all later edits. `demo --new-document` creates a fixed demonstration and is not a routine connection check. Sketch may automatically save newly created documents, including to its configured cloud location. Save/name the document explicitly in Sketch; do not assume “unsaved” means there is no disk copy.

## Review an interaction honestly

```mermaid
flowchart LR
    S[Normalize spec] --> I[Inspect native layers]
    I --> P[Review exported PNGs]
    P --> U[User checks prototype playback]
    U --> A[Evaluate real app separately]
```

Flow target IDs establish intended connections, not successful playback. PNGs show an exported frame, not a responsive interface or working input. Separate artboards can represent empty, filled, invalid, loading and success states, but do not implement keyboard entry, OTP delivery or backend conditions.

For Fundfolk, source-derived typography/artwork and source hashes establish provenance, not pixel equivalence with Flutter rendering. Read [Opening evidence](FUNDFOLK_OPENING.md) before claiming coverage. Original three-screen playback was user-confirmed; Pocket's four-screen path has structural target evidence and still needs user playback confirmation.

## Native verification discipline

The Mac is resource constrained. Reuse one disposable verification document and its explicit ID. Do not run `scripts/verify-runtime.py --new-document` unless a new native run/document is explicitly needed and authorized under the project rules. Prefer pure checks when they answer the question.

When a native integration check is needed:

```sh
python3 scripts/verify-runtime.py --document TEST_DOCUMENT_ID
```

This is a test helper, not a general design workflow. It verifies tagged identity reuse, preservation of an independent text edit and untagged layer, selected rejection-without-mutation cases and PNG dimensions. Scope it to the disposable test document. After an authorized test, close only that document; preserve all prototypes and saved files.

## Failure diagnosis

| Symptom | Meaning or next action |
| --- | --- |
| CLI unavailable | Build locally; verify binary location |
| JavaScript edit has no effect | Rebuild the executable containing the embedded plugin |
| Requested document is not open | Reopen the saved prototype and inspect; do not create a copy |
| New node requires frame during validation | Ensure validation uses the existing document ID and ancestors |
| Duplicate project page/stable ID | Inspect copied metadata; resolve deliberately before retry |
| Font unavailable | Use actual macOS family and valid local font paths; inspect metadata |
| SVG source change rejected | Preserve vector edits; use a deliberate new ID/visibility plan |
| SVG geometry scales incorrectly | Inspect group frame/viewBox; do not recursively rescale descendants |
| CLI timed out | Inspect actual state after the app settles; never blindly retry creation |
| Export failed | Document mutation may already have succeeded; inspect it separately |
| No plugin response | Check Sketch prompts/execution restriction and logs; outcome may be uncertain |
| Too many windows | Stop creation retries; preserve originals and close only known disposable test documents |

## Logging, evidence and persistence

Save command JSON explicitly when it is useful; temporary IPC is cleaned on return. Keep specs, source hashes and relevant inspection/export results together. Current errors do not provide a durable operation journal. Reports and PNGs may contain design content and paths; keep them local unless publication is authorized.

The CLI does not explicitly save the document. A successful apply, a successful PNG export and persistence of an editable `.sketch` file are separate outcomes. Existing `saved:false` reports describe bridge behavior, not Sketch's automatic saving.

For a useful verification note, record date, Sketch version, binary/source revision if available, explicit document ID, spec, command, observed values and output paths. State whether the evidence came from source inspection, local checks, native execution, visual review or user playback.
