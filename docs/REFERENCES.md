# References and evidence boundaries

[Documentation index](README.md)

Documentation review: **31 October 2026**. Official documentation supports the host integration route; local implementation and recorded evidence establish what this bridge actually does.

## Official Sketch documentation

- [Run plugins from the command line](https://developer.sketch.com/cli/run-plugin): `sketchtool run`, plugin command selection and background activation options. Plugins execute inside Sketch. This is not a headless document-processing API.
- [Plugin manifest](https://developer.sketch.com/plugins/plugin-manifest): command handlers, plugin identity, application scope and the CocoaScript preprocessor option. Compatibility metadata alone does not prove that a particular Sketch release supports every adapter.
- [Sketch JavaScript API](https://developer.sketch.com/reference/api/): document/layer model, settings, flows and export. Current documentation may describe newer releases; check installed-version behavior before promising a capability.

The CLI execution and manifest pages were reopened during this documentation review. There was no new native Sketch invocation. Existing environment/runtime findings are recorded in [Status](STATUS.md).

## Local implementation references

- [Go dispatcher](../main.go): private temp extraction, command flags, context/spec transport, timeout and JSON results.
- [Asset preparation](../assets.go): local source resolution, content cache and font-processing calls.
- [Native macOS code](../asset_native_darwin.m): raster preparation and CoreText integration.
- [Plugin dispatcher](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/bridge.js): context handling, open-document lookup, inspection, command execution and response writing.
- [Pure spec normalization](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/spec.js): supported schema and structural checks.
- [Batch mutation](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/batch.js): stable metadata, native preflight, updates, flows and exports.
- [Native asset import](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/import-assets.js): raster/SVG loading and resize behavior.
- [Manifest](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/manifest.json): current plugin identity and dispatch registration.

Code discovery used the existing codebase-memory-mcp project `Users-weirdoo-Documents-Code-sketch_connect`, followed by source snippets for the current execution path. No code changes or graph reindex were needed for this documentation-only task.

## Recorded project evidence

- [Status history](STATUS.md): previous build, schema, asset and native checks.
- [Fundfolk opening](FUNDFOLK_OPENING.md): source observation, resulting document ID, artifacts and explicit fidelity limits.
- [Verification summary](../artifacts/fundfolk-verification.json): recorded structural checks of the generated opening.
- [Opening result](../artifacts/fundfolk-result.json): generation and asset/font report.
- [Pure schema tests](../tests/spec.test.js): executable format behavior.
- [Native verification helper](../scripts/verify-runtime.py): scoped integration checks; do not run casually.

A source hash describes an observed checkout, not the current checkout at every later date. An artifact proves recorded state, not that a document is still open. A PNG proves one visual frame, not click-through playback or real app behavior.

## Related proposal

[Blender Connect](../../blender_connect/README.md) is a separate docs-only concept. Its proposed Python add-on, persistent queue, session epochs and background worker are not implemented Sketch Connect features. Share lessons and conventions without confusing the two projects' evidence or runtime contracts.
