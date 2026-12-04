# Local assets and fonts

Asset import is implemented and verified on the installed Sketch 101.8. It uses native macOS frameworks compiled into the Go binary via CGO. No Python image packages, global plugin install, image service, or permanent font installation is required.

```json
{
  "version": 1,
  "project": "asset-example",
  "fonts": ["fonts/body.otf"],
  "assets": {
    "hero": {"path": "images/hero.webp", "monochrome": true},
    "icon": {"path": "images/icon.svg"}
  },
  "nodes": [
    {"id":"screen","type":"artboard","parent":"$page","frame":{"x":0,"y":0,"width":390,"height":844}},
    {"id":"hero","type":"image","parent":"screen","asset":"hero","fit":"contain","frame":{"x":24,"y":100,"width":342,"height":400}},
    {"id":"icon","type":"svg","parent":"screen","asset":"icon","fit":"contain","frame":{"x":24,"y":550,"width":32,"height":32}}
  ]
}
```

Paths resolve relative to the JSON specification, not the current working directory. Absolute local paths also work. Inputs are never modified. Source files must be regular local files: images/SVG up to 32 MiB, decoded rasters up to 16 megapixels, font files up to 16 MiB.

## Images

PNG/JPEG/WebP inputs are converted to cached PNGs in `<output>/.assets`, keyed by source bytes and treatment. Cache hits skip conversion. Images are embedded into Sketch; the resulting design does not depend on the cache to display them. The response's top-level `assets` report records original and prepared paths. There is no network fetch.

`monochrome:true` applies the .2126/.7152/.0722 luminance matrix used by Fundfolk's Flutter `MonochromeImage`, preserving alpha. This is a deterministic technical conversion, not generated replacement artwork. Local tests verify output dimensions, alpha, gray channels and cache reuse. A rendered cross-engine pixel-equivalence claim is not made.

`fit` is `contain` (default, centered without cropping) or `stretch`. Use `stretch` when the source deliberately includes transparent canvas margins, as Fundfolk's introduction artwork does. Cover/cropping is not implemented.

Image sources can be changed on the same stable node ID. Omit `asset` on a patch to retain the existing embedded image; omit `frame` to retain its geometry.

## SVG

SVG imports as editable Sketch vector groups, not raster screenshots. Use a node of type `svg`. Sketch resizes the imported group through its frame and scales descendants itself; recursively rescaling descendants causes repeated scaling and is intentionally avoided.

SVG content bounds can differ from its declared viewBox. If transparent margins are part of the layout, include a transparent rectangle spanning the intended canvas; see `examples/assets/community-bars-framed.svg`. The source-backed Fundfolk Community attribution uses this import successfully.

Existing SVG vector children may have manual edits. Changing an SVG source on an existing ID is rejected; use a new ID and explicitly handle the old layer's visibility. No automatic deletion or vector replacement is implemented. Original artwork should be preserved.

## Fonts

List local `.otf`/`.ttf` paths under `fonts`. `apply` and `validate` register these with CoreText for the current login session; no files are copied into font-installation folders. Responses report native family and PostScript names. Registration can affect font availability to other apps during that session. Files must remain at the same source path while activated. After logout, run a spec containing those fonts again to reactivate them.

Use the actual macOS family in `style.fontFamily`, not a Flutter alias. Fundfolk maps `PxGrotesk` to `Px Grotesk`, and `Display` to `Helvetica Now Display` with condensed stretch. Supplied font families are checked before document mutation to avoid silent substitution. The importing CLI does not embed/distribute font binaries in the Sketch file; use local fonts according to their existing permissions.

## Local preparation and resource-conscious edits

```sh
# Local conversion/font metadata only: does not contact Sketch or activate fonts.
./bin/sketch-connect prepare --file examples/fundfolk-opening.json --output artifacts/fundfolk

# One deliberate new design, only if needed:
./bin/sketch-connect apply --new-document --file examples/fundfolk-opening.json --output artifacts/fundfolk

# Every later edit targets that same open document:
./bin/sketch-connect apply --document OPEN_DOCUMENT_ID --file your-patch.json --no-export
```

Keep patches small. Native validation itself contacts Sketch; prefer Node normalization and Go checks for file-only work. Do not create test documents to verify routine spec changes. Build with `go build -o bin/sketch-connect .` on macOS with CGO enabled and command-line tools available.
