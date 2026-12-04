# Architecture — implemented bridge

[Documentation index](README.md) · [Protocol](PROTOCOL.md) · [Roadmap](ROADMAP.md)

Reviewed against the indexed local source and existing handoff on **31 October 2026**. No native application check was run for this documentation update. [Status](STATUS.md) records the earlier runtime evidence.

## Purpose and current scope

Sketch Connect translates structured local specifications into editable Sketch content, then returns actual document/layer identities and optional PNG previews. Its core loop is author → normalize → prepare → preflight → apply → inspect → review → patch. It supports UI composition and represented navigation states, rather than executing application logic.

The bridge can create artboards, groups, shapes, text, embedded raster images and editable SVG groups. Templates expand to ordinary editable groups. Style references copy properties. Neither mechanism creates native Symbols or Shared Styles. The current renderer is coordinate-based; it does not implement responsive auto-layout.

The existing Fundfolk example contains five introduction artboards followed by welcome. It demonstrates source-derived copy, artwork, typography and navigation targets. It does not establish device fidelity, actual authentication or full onboarding completion.

## System overview

```mermaid
flowchart LR
    A[AI or terminal] --> G[Go CLI]
    G --> L[Local asset and font preparation]
    G --> T[Private temporary plugin and JSON files]
    L --> T
    T --> K[Bundled sketchtool run]
    K --> J[JavaScript plugin inside Sketch]
    J --> N[Normalize and preflight]
    N --> B[Native layer and flow updates]
    B --> D[Editable Sketch document]
    B --> P[Optional PNG export]
    J --> R[Structured response file]
    R --> G
```

There is no permanently installed plugin, listening server or background queue. Each native command extracts the embedded plugin to a temporary directory and invokes Sketch's own command-line tool. The application hosts the plugin, so this is not a headless renderer. The documented Sketch CLI execution route is described in [References](REFERENCES.md).

## Component responsibilities and source map

| Component | Responsibility | Source |
| --- | --- | --- |
| Go command dispatcher | Flags, target guard, JSON I/O, timeout, temp extraction and process execution | [main.go](../main.go) |
| Asset preparation | Source-relative paths, content cache, supported inputs and preparation report | [assets.go](../assets.go) |
| Native macOS adapter | Image conversion, font metadata and session activation through CGO | [asset_native_darwin.go](../asset_native_darwin.go), [asset_native_darwin.m](../asset_native_darwin.m) |
| Non-macOS adapter | Platform boundary; does not establish equivalent native asset support | [asset_native_other.go](../asset_native_other.go) |
| Plugin manifest | Application scope, dispatch handler and preprocessor setting | [manifest.json](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/manifest.json) |
| Bridge dispatcher | Context handling, explicit document lookup, commands, inspection and response writing | [bridge.js](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/bridge.js) |
| Pure spec engine | Schema validation, style resolution, template expansion and ordering | [spec.js](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/spec.js) |
| Batch engine | Existing ID scan, native preflight, selective updates, flows and PNG export | [batch.js](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/batch.js) |
| Native asset import | Image decoding, SVG groups and fitting/resizing | [import-assets.js](../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/import-assets.js) |

The Go binary embeds the plugin. Editing JavaScript without rebuilding the binary leaves the executable using older embedded code. The manifest currently declares version `0.1.0`, whereas the historical status notes label later feature increments `0.2` and `0.3`; those notes are not a synchronized package version scheme.

## Host boundary

Go owns filesystem/process concerns and native asset preparation. JavaScript owns the live Sketch document model through the in-app API. Small context JSON supplies operation and file paths. The complete prepared spec is read from a private JSON file to avoid command-line size limits.

The plugin is plain JavaScript with Cocoa bridges available. It uses native `NSString` for request/response file handling rather than assuming Node's `fs` exists inside Sketch. The manifest disables the CocoaScript preprocessor. The installed-version findings behind these choices are recorded in [Status](STATUS.md).

## Batch pipeline

```mermaid
flowchart TB
    S[Source JSON] --> A[Go resolves local assets]
    A --> C[Cached PNG or SVG plus font report]
    C --> N[Pure normalization]
    N --> E[Expand components and style tokens]
    E --> O[Order ancestors before descendants]
    O --> P[In-app preflight against explicit document]
    P --> U[Create or update tagged layers]
    U --> F[Resolve flow destinations to native IDs]
    F --> X[Optional included-artboard PNG exports]
    X --> R[Return document and layer IDs]
```

The CLI performs asset work before in-app normalization. Consequently, a malformed spec can still cause cache creation or session font activation before a later schema/preflight rejection. A rejected batch is not necessarily free of all filesystem or font side effects. See [Operations](OPERATIONS.md).

`batch.prepare` normalizes the spec, locates its tagged project page, scans existing IDs, rejects duplicate metadata and incompatible layer types, checks creation requirements, loads referenced native assets and checks specified font families. Preflight is more than schema validation, but it is not a transaction.

`batch.apply` invokes that preflight before creating a document. It creates or locates the project page, updates supplied fields, preserves omitted layers/properties, resolves flow links, selects the managed page, ends conditional undo grouping and then exports PNGs. A late failure can leave document changes in place.

## Identity and preservation

A page is tagged as `project/$page`; layers are tagged as `project/nodeId` using plugin-scoped settings. Human-readable names can change without replacing identity. Native Sketch IDs remain the actual targets for prototype flows and are returned for verification.

Duplicate project pages or duplicate tagged layers in the scanned project page are rejected. This helps detect copied metadata; it is not a global document revision system. A tagged layer moved outside the managed page may no longer be found by its page-scoped scan. Treat moving managed content between pages as an explicit migration problem, not a harmless rename.

Only supplied properties are reapplied. A full spec can overwrite manual changes to those same fields; use a minimal patch for iteration. Ancestor nodes must still be included, because the normalized graph must resolve parents and destinations. New nodes append and existing nodes keep their stacking order unless a supplied operation reparents them. There is no deletion command.

## Assets and fonts

Raster inputs are converted to content-addressed cached PNGs. The hash incorporates source bytes and treatment. Images embed into Sketch, while font binaries do not. Session font activation is temporary to the login session and can affect other applications. `prepare` gathers metadata without activation; native `apply` and `validate` request activation. See [Assets](ASSETS.md) for exact limits and semantics.

SVGs become editable vector groups. Existing SVG source replacement is rejected to preserve manually edited children. The engine uses Sketch's frame scaling; it deliberately avoids recursive descendant scaling, which previously multiplied scale changes. Cache paths participate in asset identity, so keep output/cache locations consistent during SVG updates or omit unchanged asset assignments from patches.

## Architectural decisions

| Choice | Reason and practical limit |
| --- | --- |
| Go CLI plus embedded JS | Small local entry point and native host API access; plugin changes require rebuild |
| Bundled `sketchtool run` | Documented in-app execution route; requires the application and its execution environment |
| Private temporary files | Supports larger payloads and local IPC; no durable job history or crash recovery ledger |
| Stable metadata | Enables updates without matching names; copied IDs or moved managed content need deliberate handling |
| Preflight before mutation | Catches known structural/native incompatibilities; cannot roll back later exceptions |
| Conditional undo grouping | Improves undo where an undo manager exists; unavailable in some new documents |
| PNG preview export | Convenient visual review; matching output filenames are overwritten |
| Minimal spec patches | Preserves omitted manual values; supplied values remain authoritative |
| No generic selector execution | Keeps supported behavior deliberate and inspectable |

Do not copy Blender Connect's proposed queue/session engine into these descriptions as if implemented. A durable result journal, revisions, diff/plan command, locking, cancellation and MCP remain possible future improvements.

## Verification boundaries

Pure tests establish normalization and selected asset behavior. In-app inspection establishes actual layer values/IDs and flow destinations. PNG review establishes appearance at an exported size. User playback establishes a clickable path. Flutter device/runtime testing establishes application behavior. None of these evidence types substitutes for all the others.

Historical evidence supports duplicate-free upserts, manual-edit preservation in tested cases, rejection before document mutation for selected invalid batches, asset import and six Fundfolk opening screens. This documentation pass did not refresh open-document state or rerun those checks.
