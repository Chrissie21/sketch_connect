# Transport, command contract and recovery

[Documentation index](README.md) · [Architecture](ARCHITECTURE.md)

This document describes the current CLI/plugin exchange. It is not a durable request queue or a network protocol. Source was reviewed on 31 October 2026; no native command was run.

## Commands and side effects

| Command | Contacts Sketch | Main behavior |
| --- | --- | --- |
| `help` | No | Print usage |
| `prepare --file` | No | Resolve/cache assets and report font metadata; no font activation |
| `doctor` | Yes | Execute plugin and report API availability |
| `inspect --document ID` | Yes | Read nested layers, selection, values and flows |
| `validate --file [--document ID]` | Yes | Prepare assets/fonts and preflight; no target document edits |
| `apply --file --document ID` | Yes | Update a known open document and optionally export |
| `apply --file --new-document` | Yes | Explicitly create one document after preflight |
| `demo --new-document` | Yes | Create the fixed three-screen demonstration |
| `cleanup-tests` | Yes | Close narrowly tagged verification documents; delete no files |

All flags follow the command. `--timeout` must be positive and defaults to 60 seconds. The default application is `/Applications/Sketch.app`; output defaults to `artifacts/demo`. For real design work, choose an explicit output location instead of relying on the demonstration default.

`apply` requires exactly one creation/update choice: `--document ID` or `--new-document`. `demo` only supports deliberate creation. Other commands may accept common flags that do not imply a corresponding capability; for example, passing `--new-document` to validation does not create a document. Follow the documented command-specific workflow.

## Document lookup

When a nonempty document ID is supplied, the bridge searches open Sketch documents for that exact native ID and errors if absent. It does not reopen files by path. `inspect` without an ID uses the selected document; explicit targeting is preferable for reliable automation.

`validate` without a document ID checks with no existing document context, even if a document is selected. Therefore existing-layer requirements for minimal patches are best checked with `--document ID`. A new-node frame requirement can reject a patch validated without its intended existing target.

`apply --new-document` intentionally passes no existing document to the batch engine. Omitting an ID is not a discovery mechanism; the CLI guard prevents implicit creation for apply/demo.

## Request lifecycle

```mermaid
sequenceDiagram
    participant C as Go CLI
    participant T as Temporary files
    participant K as sketchtool
    participant P as Sketch plugin
    participant D as Document
    C->>C: Parse flags, read JSON and prepare assets
    C->>T: Extract plugin and write request-spec.json
    C->>K: run plugin dispatch --context=JSON
    K->>P: Invoke onRun inside Sketch
    P->>T: Read prepared spec
    P->>D: Preflight and apply, if requested
    D-->>P: Native identities and values
    P->>T: Atomic JSON response write
    K-->>C: Process completion and logs
    C->>T: Read response
    C->>C: Print JSON or error
    C->>T: Remove temporary directory
```

The temp directory is created with `os.MkdirTemp`; extracted directories use mode `0700` and plugin/spec files `0600`. These permissions apply to private transport files. Output/cache directories are separately created with `0755` subject to umask, and are not guaranteed user-only. Exports and reports can contain design content.

The prepared spec is marshaled to `request-spec.json`. The executable builds a small context containing the following current keys:

```json
{
  "operation": "apply",
  "resultPath": "/private/temporary-directory/result.json",
  "output": "/absolute/project/artifacts/design",
  "specPath": "/private/temporary-directory/request-spec.json",
  "documentId": "OPEN_DOCUMENT_ID",
  "exportMode": "none"
}
```

This is an illustrative envelope, not a path to use. `exportMode` is `included` by default and `none` for `--no-export`. Large specs stay outside command-line arguments. The command invokes the extracted bundle's `dispatch` identifier with `--context=<json>` and `--without-activating=YES`.

The plugin reads custom values from `context.context || context`, converting bridged native strings into JavaScript values where needed. An empty native NSString is truthy, so ordinary JavaScript boolean assumptions at this boundary have caused errors before. Keep the explicit string handling.

## Response contract

On success, the plugin writes `{ok:true, operation, data}`. Apply data contains `documentId`, `project`, `pageId`, `created`, `updated`, `layers`, `previews`, `saved` and `undoGrouped`. Layer entries include the external node ID, actual native ID, type and name. The CLI attaches a top-level asset report when applicable and writes JSON to stdout.

On a caught plugin exception, the plugin writes `{ok:false, operation, error}`. The CLI turns this into an error and a nonzero exit. The root entry point emits a JSON error object. Process errors, malformed/missing responses and timeouts are also errors. Diagnostic log text may appear inside the error string.

`created` and `updated` describe which nodes were handled; `updated` is not a field-level diff and does not prove a value changed. `saved:false` says the bridge did not explicitly save, not that Sketch has not auto-saved. `undoGrouped:true` says an undo manager was present, not that every side effect can be reversed atomically.

## Validation and mutation boundaries

1. CLI JSON parsing checks syntax, not the complete batch schema.
2. CLI asset preparation can create cache files and activate supplied fonts for native commands.
3. Pure normalization expands and validates the scene graph.
4. In-app preflight checks existing native types, IDs, creation fields, asset availability and specified font families.
5. Apply creates/updates layers, parents and flows.
6. PNG export runs after the document changes and outside the undo group.

A validation failure in step 3 or 4 avoids the planned document mutation but may occur after step 2 side effects. An export failure in step 6 can happen after a successful document update. The current failure envelope does not return a durable phase journal or completed-operation list. Diagnose actual state with inspection; do not infer it from the error text alone.

## Timeout and retry rules

Go's context timeout governs the `sketchtool` process invocation. It does not prove the in-app plugin stopped. Temporary transport files are removed on CLI return, including timeout paths, so an in-flight operation may lose its eventual response destination. There is no persistent result lookup command.

After a timeout:

1. Stop submitting mutations and allow the application to settle.
2. Inspect the known open document by explicit ID when responsive.
3. Compare actual IDs and fields with the intended change.
4. Prepare a minimal repair patch if necessary.
5. Reuse the same document; never retry a creation using `--new-document` automatically.

If creation timed out before returning an ID, inspect the application state and existing document manually. The current bridge has no list-documents command or request-to-document recovery index. Do not create another document just because the CLI result is missing.

Repeated upsert is useful for ordinary updates, but it does not make all operations safely replayable: full specs reapply values, export files can be overwritten, and manual edits may have occurred. There are no request IDs, deduplication records, locks, revision checks or cancellation endpoint. Serialize caller operations and inspect after uncertainty.

## Duplicate IDs and copied content

The engine rejects multiple project pages with matching tags and duplicate stable IDs within the selected project page. Resolve copied metadata deliberately before retrying. It does not auto-delete duplicates or migrate layers between projects. Retagging/migration tooling is future work; do not assume it exists.

## Persistence and cleanup

Save/name the editable document from Sketch. PNGs and the JSON spec are not a saved `.sketch` document. Do not close an unrelated design to clean up a test run. `cleanup-tests` is a mutating maintenance command: it closes only documents with one correctly tagged verification page and no unrelated nonempty page content; it deletes no saved files.

Future protocol work could add retained receipts, richer phase outcomes and deliberate locking, but those features belong in the [Roadmap](ROADMAP.md), not in the current contract.
