# Fundfolk opening: built from current source

Built on 30 October 2026 from `/Users/weirdoo/Documents/Code/Fundfolk/frontend`. Source checkout HEAD observed: `0ffabd4752d2bd661c9cde0640d26f9a9438a862`. Fundfolk source, assets and dependencies were not changed. No Flutter tests, analyzer, builds or app launches were run.

## Result

One design document was created only after checking that the previous Pocket document and any active document were no longer open. No disposable native-test documents were created. All subsequent corrections targeted the same ID:

`7E0BD306-C6AD-4ED0-ACBD-F422A71E2096`

Page: **Fundfolk · Opening from Flutter source**.

The five introductions preserve current source copy and order:

1. Save with your people.
2. Every contribution counts.
3. Borrow with a clear plan.
4. Your group. On the same page.
5. More than a group. A community.

Continue links advance through the first four; Get Started on the fifth opens the current asset-free welcome. The welcome contains the greeting, dominant two-line slogan, supporting copy, styled Community attribution and both account buttons. Account buttons are visual only in this increment. Authentication, questionnaires and homepage are not built yet.

The original five WebPs are embedded as alpha-preserving monochrome PNGs, with original image dimensions retained (four 804 × 1748; the fifth 1206 × 2622). All artboards are 390 × 844. Native Px Grotesk and condensed Helvetica Now Display fonts are active for the current login session. Typography, colors and layout anchors were taken from the current code. The old welcome collage was deliberately not restored because the current Flutter welcome no longer uses it.

## Files and reuse

- `examples/fundfolk-opening.json`: 81-node repeatable design specification.
- `examples/fundfolk-opening.sources.json`: source-file hashes and explicit fidelity limits.
- `scripts/build-fundfolk-opening.py`: regenerates the spec from the five actual slide declarations and selected numeric design constants; no app launches.
- `artifacts/fundfolk/*.png`: six exported previews.
- `artifacts/fundfolk-result.json`: initial generation and asset/font report.
- `artifacts/fundfolk-inspect.json` and `fundfolk-verification.json`: final structural evidence.

```sh
cd /Users/weirdoo/Documents/Code/sketch_connect
./bin/sketch-connect inspect --document 7E0BD306-C6AD-4ED0-ACBD-F422A71E2096
./bin/sketch-connect apply --document 7E0BD306-C6AD-4ED0-ACBD-F422A71E2096 --file examples/fundfolk-opening.json --output artifacts/fundfolk
```

IDs are session evidence, not a guarantee that a document is still open. If closed, reopen the saved design rather than regenerating copies. Sketch may auto-save new designs to its iCloud folder; save/name the document explicitly from Sketch for a stable user-facing location.

## Evidence and limits

Verified: six artboards, five correct flow target IDs, five embedded image dimensions matching prepared assets, actual source display-family names, six 390 × 844 PNGs, and single-line Community text. Intro 1 and welcome previews were visually inspected. One legacy incorrect SVG is hidden in the document after a targeted correction; the spec contains the corrected version only.

The composition is derived from source anchors, not a Flutter-render comparison or a pixel-perfect/device-tested recreation. It does not reproduce timed splash progression, horizontal swipe gestures, sheet spring motion, live inputs or backend behavior. The existing source artwork includes extracted third-party reference imagery; this prototype preserves what the current app uses and does not establish publication rights or new original Fundfolk artwork.

Font activation is session-scoped and source files stay in Fundfolk. Use `prepare` for offline metadata/conversion, and keep source paths stable. The renderer imports local SVG groups; custom Currency C strokes remain vector-editable, and all surrounding text/buttons/indicators remain normal editable Sketch layers.
