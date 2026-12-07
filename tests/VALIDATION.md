# Validation record

Reviewed locally on December 4, 2026. No changes were pushed or deployed.

## Navigation and external links

- Home and `/mathematics/` load directly; local navigation destinations and cross-page anchors passed browser checks.
- Project category filters render the expected project and expose pressed state.
- Rockin Rare Collectibles, SyncSong, and GitHub returned HTTP 200.
- LinkedIn returned HTTP 999 (automated-access restriction). The existing profile URL is retained; its destination could not be independently verified by automated request.
- The unsupported archived Release Sanity live link was removed; the completed project remains accurately labeled archived.

## Desktop and mobile layout

- Chromium at 1440 × 1000 and 390 × 844: screenshots inspected, no horizontal overflow.
- Inspected the homepage, mathematics page, folded cube, and aligned/mobile protractor.
- Fixed a JSXGraph resize interaction that initially collapsed the protractor canvas; a canvas-height assertion now guards against recurrence.
- Reduced mobile protractor number density to every 20 degrees while retaining one-degree tick marks.
- System fonts, visible focus states, native labels/buttons/sliders, individually labeled keyboard-accessible rack beads, dotted starting counters, and labeled cube faces provide alternatives to color-only instructions.
- Reduced-motion mode has no autoplay; manual fold position remains available.

## Interactive demonstrations

- Number rack: direct mouse drag, simulated touch drag, keyboard bead movement, group buttons, correct-answer feedback, and reset passed.
- Ten frame: toggle counters, fill to ten, answer validation, and reset passed.
- Cube: slider, play/pause, reset, and closed-cube rendering passed.
- Protractor: native position/rotation controls, direct center dragging, supplementary-angle feedback, correct measurement, and reset passed.
- Two additional JSXGraph boards initialized concurrently, with unique IDs and independent state, then destroyed successfully.
- No browser page errors or console errors in the completed test run.

## Mathematical correctness

- All four edges of every cube face remain unit length at six fold stages, including intermediate positions.
- Fully folded net has exactly eight distinct vertices. The rendered closed cube shows the expected three visible faces.
- Fold transforms use rigid rotations around actual shared edges; the final flap composes two hinge transforms.
- 1,000 deterministic rack movement scenarios preserve order, minimum spacing, and rack bounds.
- Original challenges use 5 + 2 = 7, 6 + 4 = 10, and a 65-degree angle; the protractor accepts a two-degree reading tolerance.

## Lesson architecture and publication gates

- Test-only lesson data verified required prediction validation, next-step navigation, and restart clearing answers. No test lesson is shipped in the public configuration.
- Original lesson section is hidden because the published lesson list is empty.
- Distribution reporting is disabled and unapproved counts are absent from shipped source.
- Reviewed new source and content for proprietary source, internal company endpoints, credentials, and private information. Only the provided professional claims and pre-existing public contact/project links were used; JSXGraph is separately licensed open-source code.

## Limits and follow-up

- Chromium desktop/mobile emulation and simulated touch were tested; physical iOS/Android devices, Safari, Firefox, and a screen-reader audit were not performed.
- Small protractor scales remain intrinsically dense; verify on a physical phone during personal review.
- Future original lessons need content design and review before publication. The modeling collection describes professional work but has no additional demo in this initial four-demo release.
- Distribution counts require disclosure confirmation before being added.
- No external project functionality, checkout, music authentication, or mail sending was exercised.

## Reproduce

Run `node tests/browser.cjs` with Playwright installed for development (or set `PLAYWRIGHT_PATH` to an existing installation). The test owns a loopback server on port 8877 and closes it when complete. `PLAYWRIGHT_BROWSERS_PATH` may be needed if installed browsers are outside the default cache. There is no production npm dependency or build step.

For personal review, run `node preview.cjs` and visit `http://127.0.0.1:8878/` and `http://127.0.0.1:8878/mathematics/`. Stop the server with Ctrl+C when finished. To regenerate the social preview from its SVG source, run `node tests/render-preview.cjs` with the same Playwright environment.

## Number rack refinement

The rack now uses JSXGraph directly, matching the supplied reference behavior: five red and five white beads, initial coordinates 11-20, integer snapping, neighbor pushing, and persistent intermediate positions. Platform-specific code was not copied into the repository. A linear constraint pass replaces the nested collision loops, and fast drags are clamped rather than rejected.

The updated regression suite passes mouse and simulated touch dragging, single-position keyboard movement, Home/End limits, answer feedback, reset, 1,000 snapped constraint scenarios, independent/read-only instances, saved-state validation, and defensive state copies. Touch hit areas are sized to avoid accidentally selecting neighboring beads on mobile. Two simultaneous touches are ignored until all pointers are released. Desktop and mobile rack screenshots were reviewed. No console errors remained.

## Bead focus and highlighting regression

Fixed disabled hover highlighting and JSXGraph's prevented pointer-focus default. Clicking a bead now focuses it explicitly after JSXGraph handles the event. Both mouse-selected and keyboard-focused beads retain a visible focus stroke. Focusability is configured on the JSXGraph point as well as the rendered element.

`node tests/rack-focus.cjs` verifies hover color changes, actual click-to-focus, Left/Right/Home/End movement, a persistent indicator after the pointer leaves, normal Tab traversal through all ten beads, and exit into the group controls. This corrects the earlier coverage gap: programmatic bead focus alone did not test the user's click-to-focus path. The focused test and the full browser regression suite pass without page errors.

## Decimal blocks

Added a standalone JSXGraph decimal model to Number Sense, using an original 0.246 challenge. Three native control groups add/remove tenths, hundredths, and thousandths; counts are limited to 0-9. The initial model is 0.111. The thousandth geometry uses one-tenth of a hundredth's area (the reference used one-fifth). The canvas grows with the number of blocks, and numeric column labels avoid crowding on mobile.

`node tests/decimal-blocks.cjs` passed native button, Enter/Space/Tab, touch tap, lower/upper bounds, incorrect/correct feedback, reset, all 1,000 value combinations, exact geometry ratios, independent/read-only instances, state restoration validation, defensive callbacks, stable object counts, and board cleanup. Desktop and 390px mobile screenshots were inspected, with no horizontal overflow or console errors. The existing browser regression suite also passed. Physical-device and cross-browser verification remain outstanding.

## Decimal-value visibility

Removed per-block decimal values above the controls and inside the diagram, plus the live equation and computed total from the accessible diagram description. Place names, block counts, the target challenge, and feedback after checking remain. The decimal browser test checks that value labels and live totals are absent while controls and validation still work.

## December 4 expansion: reflection, dilation, layout, and lesson framework

This section records the current implementation; earlier entries describe earlier passes. The homepage now has two projects and no category filters, as manually edited by the owner. Tests were updated to match it, without restoring older homepage content.

### Mathematical correctness

- Reflection: 1,000 deterministic examples check involution, perpendicular correspondence, and midpoints on arbitrary mirror lines. Configured examples include an oblique lattice-compatible mirror and a source vertex on the mirror.
- Dilation: 1,000 examples at each of four factors check inverse transformation and distance scaling. Configured examples cover expansion, contraction, negative factors, and a translated center.
- Incompatible grids, zero-length reflection lines, zero scale factors, out-of-grid answers, and a self-crossing source polygon are rejected before a board mounts.
- Learner answers compare labeled Cartesian coordinates with a numerical epsilon; they do not compare screenshots or approximate polygon overlap.

### Interaction and lifecycle

- Both new activities: actual mouse drags construct the correct image with slight pointer offsets, confirming snapping and correct feedback. Incorrect feedback, native keyboard buttons, focused-vertex arrows, feedback invalidation, and reset pass.
- Both new activities: simulated touchscreen drags move vertices on a 390px viewport.
- Multiple instances have independent state and unique IDs; getters return copies; destroy restores the JSXGraph board count.
- Existing rack-focus and decimal suites pass, including touch, keyboard, count bounds, all 1,000 decimal combinations, state restoration, and cleanup.
- Main browser regression passes existing rack, ten-frame, cube animation/reset, protractor translation and direct rotation-handle dragging, answer checks, homepage rendering, and local navigation/anchors.

### Layout and initialization

- New diagrams checked at 390, 768, 1024, and 1440px widths: no horizontal page overflow; JSXGraph x/y unit scales remain equal after resizing.
- Desktop and mobile screenshots reviewed for reflection, dilation, cube, protractor, and the mathematics page. Serif headings, green palette, and professional background metrics remain.
- New grid lines stop at usable intersections, so margin intersections do not imply unreachable answer positions.
- The protractor resizes from its diagram container, including the desktop split layout. Its small-screen numbering remains every 20 degrees with one-degree ticks.
- All demos are attached before initialization and remain visible in document flow; no hidden-tab initialization is introduced.

### Lesson framework and publication gates

- Test-only choice and numeric questions verify required-answer gating, string choice values, numeric validator arguments, answer restoration, previous/next navigation, diagram invalidation, revisiting a reset diagram, and restart.
- No lesson was published; `lessons` remains empty and the near-top lesson area stays hidden.
- Distribution remains disabled and contains no figures. Optional demo notes do not invent professional contributions or results.

### Source review and limits

- New code is independently written and uses original geometry and prompts. No new external endpoints, credentials, private data, company assets, or proprietary source were introduced. Existing public professional background copy was retained.
- JSXGraph remains at 1.14.3; no new runtime dependency, build tool, backend, push, or deployment.
- All four browser scripts passed with no collected page/console errors. Local Chromium tests required running outside the sandbox because it blocked loopback HTTP access; the existing installed Playwright and browser were used.
- Physical devices, Safari/Firefox, and a full screen-reader audit remain untested. Seven demos initialize eagerly; larger future collections may benefit from lazy mounting.
- Quadratics, selectable mathematical regions, and the ruler remain unimplemented in this pass. Reference screenshots and public-safe interaction specifications would help refine the professional-widget recreations. Original lesson content and any distribution figures still require the owner's input.

### Files changed in this pass

Created: `mathematics/components/transformation-geometry.js`, `mathematics/components/transformations.js`, `tests/transformations.cjs`.

Updated: `mathematics/config.js`, `mathematics/main.js`, `mathematics/index.html`, `mathematics/mathematics.css`, `mathematics/components/index.js`, `mathematics/components/protractor.js`, `mathematics/lessons/player.js`, `tests/browser.cjs`, `tests/rack-focus.cjs`, `README.md`, and this validation record. Test screenshots are ignored local artifacts. Homepage source files were not edited in this pass.

## Reflection reference refinement

Reviewed the user-provided screenshot and implementation as behavioral references. Independently updated the portfolio model to use a 30°-rotated equilateral lattice, an original four-vertex example, initial overlap of the movable and fixed polygons, and reset to that initial overlap. The mirror is solid, vertex labels are optional, and keyboard controls expand separately. Exact Euclidean snapping and answer checking remain. No reference source, Derivita APIs, platform persistence payloads, or KaTeX dependency were copied into the public project.

`node tests/transformations.cjs` passed: default overlap, two invariant mirror-line vertices, rotated grid coordinates, correct/incorrect reflection, mouse and simulated-touch dragging, keyboard movement, reset, responsive/equal-scale boards at four widths, and no console errors. Dilation and lesson regressions in that suite also passed. Desktop and mobile reflection screenshots were inspected. Physical-device and cross-browser testing remain outstanding.

## Radial dilation reference refinement

Used the supplied screenshot and code as behavioral references. Independently implemented overlapping initial triangles, reset to the original, an unfilled diagram with center P, emphasized third-unit circles/cardinal directions, and separate polar rounding in half-unit/15-degree increments. Added faint intermediate guides so every allowed snap position is visible. Retained original portfolio geometry and the scale-factor-2 challenge; the reference assessment geometry, platform APIs, persistence payloads, and KaTeX integration were not copied.

The transformation suite passed mouse/touch dragging, keyboard, feedback, reset, initial overlap, polar rounding thresholds, negative-angle wrapping, center snapping, radius bounds, shifted-center snapping, configuration checks, responsive layouts at four widths, isolation/cleanup, and reflection/lesson regressions. No collected browser errors. Desktop/mobile dilation screenshots inspected. Physical devices and other browser engines remain untested.

## Quadratic demonstration

Added an independently written five-handle quadratic activity with original arch dimensions, live vertex-form equation, explicit degenerate states, boundary clipping, keyboard controls, and reset. The shape handle stays two units right of the vertex; this deliberately prevents the reference interaction's zero-denominator case. Tests cover 1,000 symmetry/vertex scenarios, exact arch endpoints, upward/downward clipping, tangency, disjoint/no-crossing boundaries, a = 0, invalid input rejection, all five actual mouse drags, answer validation, keyboard movement, simulated touch, reset, independent state/cleanup, and responsive equal-axis scaling at 390/768/1440px. Desktop/mobile screenshots inspected. Physical devices and Safari/Firefox remain untested. No reference source or platform APIs were copied, and no lesson was published.

## Free quadratic shape-point movement — December 5

Removed the fixed horizontal offset of S at the owner's request. V and S now move independently in both directions; a is derived from their coordinates without an opening clamp. S defaults to (4, 4), supports horizontal/vertical arrow keys and numerical coordinate controls, and resets with the rest of the graph. Vertically aligned points temporarily hide the curve and provide explanatory feedback instead of producing an invalid parabola. Moving out of that position restores the curve.

The quadratic browser suite passed, including actual horizontal mouse dragging to the left of V, independent vertex movement, recalculated coefficients, same-x rejection and recovery, all five handles, answer checking, keyboard, simulated touch, reset, responsive sizing, instance isolation, and cleanup. No collected browser errors. Documentation updated to supersede the earlier fixed-offset design. Nothing pushed or deployed.

## Selectable regions — December 5

Added an independent recreation of the supplied region-selection interaction with original inequalities and an exactly-two-constraints task. Region geometry is computed from half-plane intersections; all six default cells have independent red selection overlays. Preserved pan/zoom and separate Reset Window behavior, and added answer checking, Clear selection, numeric region labels, and keyboard toggle buttons.

`tests/regions.cjs` passed: 12,000 membership/partition samples with no overlap or gaps, coincident/nested constraints, all six actual mouse targets, boundary/outside clicks, correct and incorrect answers, keyboard toggles, simulated touch tap, Shift-drag pan, Shift-scroll/button zoom, two-finger gesture selection suppression, reset-window selection preservation, validated restoration, callback copies, independent/read-only instances, and cleanup. Desktop and 390px mobile screenshots inspected; no horizontal overflow or collected browser errors. Small mobile regions can be reached with zoom or the numbered buttons. Physical devices, screen-reader review, and other browser engines remain untested.

New files: `mathematics/components/regions-geometry.js`, `mathematics/components/regions.js`, `tests/regions.cjs`. Updated the component registry, mathematics configuration/styles, README, and this record. No reference source, proprietary APIs, original assessment content, or new runtime dependency was introduced. No push or deployment.

## Interactive ruler — December 5

Created an independent rigid SVG ruler and original vector map, preserving body dragging and center-pivot corner rotation from the reference. Added length/perimeter estimates with configurable scale and a 3% default tolerance, keyboard controls, reset, larger mobile labels, and an expanded mobile handle hit area. No automatic measurement readout is displayed.

`tests/ruler.cjs` checks rigid ruler length and tick spacing at 361 angles, map-derived dimensions, actual body and corner mouse drags, center invariance during rotation, keyboard movement/rotation, simulated touch gestures, answer feedback and tolerance boundaries, reset, state isolation/copies, cleanup, mobile overflow, and browser errors. Desktop/mobile and rotated screenshots inspected. Existing browser regressions also run after registration. Physical devices and other browser engines remain untested. Ruler ends can clip when rotated near the diagram edge; the center remains reachable and Reset restores the full view.

Created `mathematics/components/ruler.js` and `tests/ruler.cjs`; updated registry, mathematics configuration/styles, README, and this record. No supplied remote image, embedded ruler asset, token, proprietary implementation, or new dependency was introduced. Nothing pushed or deployed.

## Double ten-frame — December 5

Replaced the previous seeded single-frame exercise with the reference's two empty frames and twenty independent red-dot toggles, using an original 14-dot ten-and-more prompt. Validation requires ten on top and four below, not just fourteen anywhere. Native buttons support mouse, touch, keyboard toggle, and arrow-key navigation. Added validated saved-state restoration, read-only configuration, callback/state copies, and reset to configurable initial values.

The new ten-frame test passed all twenty independent toggles, correct-total/wrong-arrangement feedback, 1,331 target/top-count/bottom-count combinations, reset, keyboard, mobile touch, invalid restore rejection, independent/read-only instances, defensive copies, cleanup, mobile overflow, and console checks. Desktop/mobile screenshots inspected. Existing browser and transformation/lesson suites were also run following the update. Physical-device and other-browser verification remain outstanding. No proprietary source, platform API, or new dependency was introduced; nothing pushed or deployed.

## Protractor reference refinement - December 6

Enabled an original quadrilateral task with four numerical answers, geometric angle calculation, per-angle retry feedback, and a two-degree reading tolerance. Added body translation using captured pointer gestures while retaining the center and rotation-handle interactions. Extended vertical positioning to reach every vertex and retained the single-angle configuration for reusable activities.

`tests/protractor.cjs` passed correct answers, tolerance boundary and individual-angle feedback, mouse body translation, translation after rotation without changing orientation, slider access to every vertex, reset, simulated mobile touch translation, mobile overflow, and page-error checks. `tests/browser.cjs` also passed the broader portfolio regression, including direct center/rotation-handle drags and independent instance cleanup. Desktop and mobile screenshots were inspected. Physical devices and other browser engines remain untested. Nothing pushed or deployed.

## Protractor responsiveness - December 6

Combined 181 separate tick segments into three disconnected curve paths, cached label-width and control lookups, and batched body pointer redraws using requestAnimationFrame with a final release flush and cleanup cancellation. All one-degree ticks remain. The outline and ticks use numeric curve data refreshed on board updates.

Local Chromium synchronous rotation benchmark (150 input events) reduced graph objects from 605 to 65 and median event/redraw time from 6.9 ms to 3.6 ms (p95 7.9 ms to 4.0 ms). This measures local handler/redraw cost, not end-to-end physical-device latency. Focused protractor and full browser regressions passed; desktop scale rendering inspected. Benchmark: tests/protractor-performance.cjs, port 8885.

## Single-group SVG protractor - December 6

Replaced dynamic curve/text scale objects with a native SVG overlay containing one transformed group. Tick paths and labels remain unchanged during movement; JSXGraph retains static question geometry and two control points. The overlay is pointer-transparent so existing drag, rotation, and keyboard behavior remains available. Resize updates the group mapping and label density.

Focused and broad browser tests passed. Added six-rotation checks for unchanged scale geometry and SVG alignment with center/handle coordinates. Desktop, mobile, and rotated screenshots inspected. Local 150-event rotation benchmark reports 20 graph objects, median 0.6 ms and p95 0.9 ms versus the preceding 65-object version at 3.6/4.0 ms. These are local handler/update measurements, not physical-device latency. Nothing pushed or deployed.

## Full-page usability pass - December 6

Reviewed all ten mounted demos at 1440, 768, 390, and 320 CSS pixels. Fixed a number-rack resize bug that clipped the last beads after changing viewport size by explicitly restoring the full horizontal range with a matching vertical range. Increased slider and disclosure hit areas to 44px, kept numerical inputs at readable text size, preserved 11px protractor scale numbers across resize, and added Back to collections links after each section. No homepage content changed.

The new usability check verifies all ten beads remain inside the rack through desktop-to-phone-to-desktop resizing, navigation anchors resolve, sliders/disclosures meet the chosen height, expanded and collapsed panels do not overflow, and return navigation reaches the collection links. Desktop/mobile widget screenshots were reviewed. Browser, protractor, decimal-blocks, transformations, quadratic, regions, ruler, and ten-frame regressions were run. One initial parallel decimal test encountered a shared-port collision; it was rerun after the browser test completed. Physical-device testing, non-Chromium engines, and a complete screen-reader audit remain outstanding.
