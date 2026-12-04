# Batch design format (version 1)

The complete example is [examples/pocket-flow.json](../examples/pocket-flow.json). It expands into 52 editable layers across four linked screens.

```sh
./bin/sketch-connect validate --file examples/pocket-flow.json
./bin/sketch-connect apply --new-document --file examples/pocket-flow.json --output artifacts/pocket
```

`apply` requires `--document ID` for updates or explicit `--new-document` to create one document. Copy the returned `data.documentId` for every subsequent update:

```sh
./bin/sketch-connect apply --file examples/pocket-flow.json --document YOUR_DOCUMENT_ID --output artifacts/pocket
./bin/sketch-connect inspect --document YOUR_DOCUMENT_ID
```

Save the document from Sketch with Cmd+S. Generated metadata is stored with layers, scoped to the stable plugin identifier. Names can change without losing the link to a generated layer. A renamed or moved manually added layer has no generated tag and is untouched by the batch engine.

## Minimal example

```json
{
  "version": 1,
  "project": "example",
  "page": "My prototype",
  "start": "welcome",
  "nodes": [
    {
      "id": "welcome", "type": "artboard", "parent": "$page",
      "frame": {"x": 0, "y": 0, "width": 390, "height": 844},
      "background": "#FFFFFF"
    },
    {
      "id": "heading", "type": "text", "parent": "welcome",
      "text": "Hello there",
      "frame": {"x": 24, "y": 100, "width": 342, "height": 48},
      "style": {"fontSize": 32, "textColor": "#163B30", "alignment": "left"}
    }
  ]
}
```

## Rules and supported operations

- `project` namespaces all generated IDs and owns one tagged page per document.
- Node `type`: `artboard`, `group`, `shape`, `text`, `image`, `svg`, or reusable `component` instance. Asset nodes reference the top-level `assets` map; see [ASSETS.md](ASSETS.md).
- `id`: starts with a letter; remaining characters are letters, digits, underscore, dot, or dash; maximum 100 characters after expansion. IDs also determine PNG filenames.
- Every node declares `parent`. Artboards belong to `$page`; other layers belong to an artboard or group. Declare ancestors in each batch, even when only updating a child. Node order does not matter.
- New layers require a complete `frame`. New text layers also require `text`. Coordinates are relative to the parent, in Sketch points. In Sketch 101.8 fixed-width text auto-fits its height to its content.
- Optional node properties: `name`, `frame`, `text`, `style`, `styleRef`, `background` (artboard color), `radius` (shape corners), `hidden`, `locked`, and `flow`.
- `flow` is an artboard ID, `"back"`, or `null` to remove a connection. `start` sets the prototype start artboard among artboards included in this batch.
- `styles` maps names to reusable style definitions. `styleRef` applies one, and a node's explicit `style` overrides individual properties. These are copied design tokens; they are not native Sketch Shared Styles.
- Style fields: `fills` (hex colors), `borders` (color/thickness), `fontFamily`, `fontSize`, `fontWeight` (0–12), `fontStretch`, `textColor`, `alignment`, `lineHeight`, `kerning`, and `opacity` (0–1). Colors use `#RRGGBB` or `#RRGGBBAA`.
- `components` maps names to arrays of template nodes. A template's top-level children use parent `$root`. A component instance expands into a group and child IDs such as `continue.label`; optional `overrides` maps child IDs to property overrides. See the primary button in the sample. Nested template instances are not supported. These are editable groups, not native Symbols.
- Unknown properties, duplicate IDs, parent cycles, broken references, and incompatible existing layer types fail before mutation. Maximum 5000 expanded nodes.

## Updating while preserving edits

Only supplied properties are assigned. Unspecified properties and omitted layers are retained. Reapplying a full spec will intentionally reapply its supplied properties, including text and frames; use a smaller patch to preserve independently edited values.

```json
{
  "version": 1,
  "project": "example",
  "nodes": [
    {"id": "welcome", "type": "artboard", "parent": "$page"},
    {"id": "heading", "type": "text", "parent": "welcome", "text": "Updated heading"}
  ]
}
```

This changes the heading without recreating its layer, resetting its frame, replacing the page, or deleting additional layers. Included nodes retain existing stacking order; new nodes append. Explicit parent changes reparent included layers. There is no deletion operation yet.

Validation catches structural errors before editing, but native runtime/export failures can leave a partial result. Undo grouping is used when Sketch provides an undo manager; the response reports `undoGrouped`. There is no transactional rollback guarantee. PNGs are exported for the artboards included in each batch, replacing matching filenames in the output directory. A timeout does not guarantee cancellation inside Sketch.

Use `--no-export` on `apply` when previews are unnecessary. This reduces rendering work; asset preparation still occurs for declared assets. For small edits, omit unchanged assets and fonts from the patch and include only the required ancestor nodes.

## Verification

```sh
node --test tests/spec.test.js
go vet ./...
# Only when a native check is necessary; reuse a disposable test document:
python3 scripts/verify-runtime.py --document TEST_DOCUMENT_ID
```

The runtime check requires an explicit target choice and has no default that creates documents. Use `--document TEST_DOCUMENT_ID` to reuse one verification document. Creating one with `--new-document` requires an explicitly requested native run; avoid retries that create additional windows. Prefer pure checks when existing runtime evidence is sufficient.

The check uses a test-only plugin to edit text independently and add an untagged layer, then confirms both survive repeated batches. It also checks stable IDs, no duplicate layers, rejection without mutation, and PNG dimensions. It does not change the Pocket prototype. `./bin/sketch-connect cleanup-tests` closes only documents containing our tagged verification page and no unrelated page content; it preserves prototypes and deletes no files. Sketch can auto-save newly created documents, so cleanup uses verification metadata rather than the absence of a file path.
