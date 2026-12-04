# Sketch Connect documentation

[Project home](../README.md) · [AI handoff](AI_START_HERE.md)

Sketch Connect is an implemented local Go CLI and in-process JavaScript plugin for editable Sketch screens and click-through prototypes. This documentation describes the current implementation and its boundaries, then separates future work. Documentation expanded on **31 October 2026** without launching Sketch or changing a design.

![Architecture overview](illustrations/architecture.svg)

## Reading routes

For orientation: [Architecture](ARCHITECTURE.md) → [Operations](OPERATIONS.md) → [Status](STATUS.md).

For implementation: [AI handoff](AI_START_HERE.md) → [Protocol and recovery](PROTOCOL.md) → [Batch format](BATCH_FORMAT.md) → [Assets](ASSETS.md) → [Roadmap](ROADMAP.md).

For Fundfolk: [Opening evidence](FUNDFOLK_OPENING.md) → [Full prototype plan](FUNDFOLK_PROTOTYPE_PLAN.md). The opening exists; the complete onboarding-to-home prototype does not.

| Document | Scope |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Current components, source map, data flow and decisions |
| [Protocol and recovery](PROTOCOL.md) | Request transport, targeting, response handling and failures |
| [Batch format](BATCH_FORMAT.md) | Version 1 schema, templates, styles and patch rules |
| [Assets](ASSETS.md) | Raster preparation, SVG, fonts, paths and cache |
| [Operations](OPERATIONS.md) | Build/use workflow, side effects, preview/save and troubleshooting |
| [Roadmap](ROADMAP.md) | Evidence-backed baseline and proposed next increments |
| [Status](STATUS.md) | Historical checks, runtime evidence and latest documentation review |
| [AI handoff](AI_START_HERE.md) | Resume instructions, safeguards and next actions |
| [Fundfolk opening](FUNDFOLK_OPENING.md) | Six built screens, source provenance and fidelity limits |
| [Fundfolk prototype plan](FUNDFOLK_PROTOTYPE_PLAN.md) | Remaining flow and representation limits |
| [References](REFERENCES.md) | Local source and official API documentation |

## Terms

| Term | Meaning |
| --- | --- |
| Document ID | Native Sketch identity of an open document; explicit target for updates |
| Project | Batch namespace owning one tagged page in a document |
| External ID | Generated metadata combining project and stable node ID |
| Native layer ID | Sketch's actual layer identity; returned by apply/inspect |
| Spec | JSON description of nodes, assets, styles and templates |
| Normalization | Pure validation, expansion and dependency ordering |
| Preflight | In-app checks against existing layers, assets and fonts |
| Patch | Smaller version 1 spec applying only supplied properties |
| Preview | PNG export, distinct from a saved editable Sketch document |

Mermaid blocks render in compatible Markdown viewers. The [standalone SVG](illustrations/architecture.svg) opens directly in a browser. The separate [Blender Connect proposal](../../blender_connect/README.md) adapts the bridge concept to another host; its proposed queue and session protocol are not features of Sketch Connect.
