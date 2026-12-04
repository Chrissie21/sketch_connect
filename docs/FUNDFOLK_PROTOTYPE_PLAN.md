# Fundfolk: onboarding to homepage

Status: the five introduction slides and current welcome screen have now been generated and structurally verified; see [FUNDFOLK_OPENING.md](FUNDFOLK_OPENING.md). The full onboarding-to-home flow below remains incomplete. Fundfolk's Flutter source is unchanged.

## Design source

Use `/Users/weirdoo/Documents/Code/Fundfolk/Docs/HANDOFF.md`, actual frontend code, approved artwork, design constants, and user references as the authority. Read that repository's instructions before exploring it; prefer its codebase graph. The 2026-10-29 historical notes describe splash → five introduction slides → welcome → signup/sign-in sheet → phone entry → verification UI. They may be stale; reconfirm current routes and the steps leading to the homepage. Do not invent profile, consent, or financial onboarding requirements.

## What we can represent now

| Part | Sketch Connect now | Boundary |
| --- | --- | --- |
| Splash and introduction screens | Artboards, typography, indicators, next/back links | Exact artwork needs asset import; animation/swipe behavior is not implemented |
| Welcome and authentication choices | Separate visual states with linked buttons | A sheet can be drawn as a state; interactive dragging/spring motion is not implemented |
| Phone entry | Empty, filled, invalid and disabled states on separate artboards | No live keyboard, input formatting or actual validation |
| Verification | Empty, partial, invalid, resend and success states | No OTP delivery, live input, real timer or authentication |
| Any confirmed intermediate setup | Compose from primitives and link branches explicitly | Source flow must determine which steps actually exist |
| Homepage | Nested groups, text, cards, reusable templates, navigation targets | Exact icons/artwork/effects need additional format support |

Visual complexity is possible through composition; fidelity and interactive complexity depend on implemented primitives. The current schema is coordinate-based and does not create responsive auto-layout behavior.

## Recommended sequence

1. Map the current Fundfolk routes and approved states, with stable IDs and explicit branch destinations. Verify where onboarding ends and homepage begins.
2. Implemented: local bitmap/SVG import, alpha-preserving monochrome preparation, local session font activation, condensed text and kerning. The opening uses actual current source assets. Extend styling only as required by later screens; avoid approximate substitutes for approved assets.
3. Define reusable Fundfolk buttons, headings, inputs, code cells, cards and navigation elements. Preserve brand colors, measured positions and reference composition.
4. Create one Fundfolk document with separate pages for introduction, authentication states, and home where practical. The current batch model owns one page per `project`; use distinct project IDs in the same document for multiple pages. Cross-project flow targets are not supported by the current batch validator, so a connected end-to-end flow should initially use one project/page.
5. Generate a small confirmed portion first, review its PNGs, then extend the same document in batches. Avoid generating numerous copies or repeatedly rendering every screen for minor changes.
6. Connect screens and explicitly label simulated states. Only user-run playback proves the clickable path behaves as intended.
7. Use the actual Flutter application to evaluate precise gestures, spring timing, typing/keyboard behavior, responsive layouts, conditional validation and real authentication. Sketch is useful for visual/flow review but does not prove these behaviors.

## Definition of done

- Current Fundfolk flow and approved references are mapped.
- Screens and required error/empty/loading states are editable and visually reviewed.
- Intended prototype links are verified, with user confirmation of the main path.
- One reusable design document is maintained; no duplicate-document test loop.
- Simulated interactions are clearly distinguished from functioning application behavior.
- Missing native prototype features and fidelity gaps are listed rather than silently approximated.
