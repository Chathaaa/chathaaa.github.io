# Gurshawn Chatha — personal portfolio



A buildless, data-driven static website for GitHub Pages. The homepage presents mathematics, technology, creative problem solving, and independent product work. `/mathematics/` is a real directory with its own HTML and metadata, not a client-side route.



## Local review



From this directory, run `node preview.cjs`, then open `http://127.0.0.1:8878/` or `http://127.0.0.1:8878/mathematics/`. A Python static HTTP server is also suitable. Use an HTTP server: ES modules do not reliably load through `file://`.



No build, package installation, backend, database, or environment variables are required. Nothing has been pushed or deployed. To publish later, use the existing GitHub Pages branch/root configuration. Relative asset and navigation links also work under a repository subpath; update canonical/social URLs if the public location changes.



## Structure



- `site-data.js`: biography, social links, project descriptions, and homepage metadata. The current homepage renders the two configured projects.

- `app.js`: existing data-driven homepage renderer.

- `index.html`, `styles.css`: static homepage, crawlable metadata, and shared visual system.

- `mathematics/index.html`: directly linkable mathematics page and professional background.

- `mathematics/config.js`: thematic collections, case-study content, demo configuration, publication gates.

- `mathematics/main.js`: collection rendering and instance lifecycle.

- `mathematics/components/`: independent widget modules, shared utilities, registry, and pure cube geometry.

- `mathematics/lessons/player.js`: sequential lesson framework. No lesson content is published.

- `mathematics/vendor/`: pinned JSXGraph 1.14.3 and its MIT license. Served locally so demos do not depend on a CDN at runtime. See https://jsxgraph.org/docs/ for the library API.

- `preview.cjs`: optional dependency-free local preview server; not required by GitHub Pages.

- `preview-card.svg`, `preview-card.png`: editable social preview and rendered image.

- `tests/browser.cjs`: repeatable browser/geometry checks; Playwright is a development-only tool, not a site dependency.



## Add a widget



1. Create `mathematics/components/my-widget.js`. Export `mount(root, options)` returning `{ reset(), getState(), destroy() }`. Keep all state in that mount closure. Use `uid()` for necessary IDs and `scope(root)` for event cleanup.

2. Add the mount function to `registry` in `components/index.js`.

3. Add `{ type: 'my-widget', title: 'A clear heading', options: {} }` to a collection's `demos` array in `config.js`.

4. Provide direct instructions, keyboard alternatives, readable feedback, and responsive sizing. Use `textContent` for untrusted content. Current template strings only interpolate internal numeric configuration.

5. Cancel animation frames, disconnect observers, and free JSXGraph boards in `destroy()`. The registry cleans up an existing instance before remounting the same host.

6. Verify two instances coexist with independent state and unique IDs; check reset, touch, keyboard, and mobile sizes.



### Initial demonstrations



- **Number rack:** JSXGraph with five red and five white beads, initially at integer coordinates 11-20. Dragging snaps to integer positions on the rail (0-20), pushes adjacent beads without overlap, and preserves intermediate positions on release. Fast pointer movements are constrained directly rather than rejected. Arrow keys move one position; Home/End move the selected bead to its limit. Group buttons explicitly arrange beads at the two ends. The challenge counts the contiguous group gathered against the left end. Optional `target`, `initialPositions`, `disabled`, and `onChange(positions)` support embedding. The rack instance exposes `restoreInput(positions)` and validates saved state before changing it. Callbacks and getters return copies. No Derivita runtime, persistence API, or KaTeX dependency is used. The standalone implementation follows the bead behavior supplied during review; the original platform code is not included.
- **Decimal blocks:** JSXGraph rectangles in three place-value columns with native add/remove buttons and counts from 0-9. `target` is an integer number of thousandths (246 means 0.246), avoiding floating-point comparisons. `initialCounts` defaults to `[1,1,1]`; `disabled` and `onChange(counts)` support embedding. The module exposes `restoreInput(counts)` with validation and defensive state copies. Relative areas are exactly 100:10:1, correcting the reference's oversized thousandth height. The responsive canvas grows with the largest column. No platform code, Material Icons, external CSS, or original curriculum prompt is included.
- **Ten frame:** native toggle buttons arranged in two rows of five. Dots identify the starting counters independently of color. `initial` is 0–9; the challenge asks how many more make ten.

- **Cube net:** six rigid unit squares, using rotations about shared hinges and a fixed orthographic projection. The far flap composes two hinge rotations. Folding never stretches the faces. `duration` sets play time in milliseconds. No autoplay; the slider always permits motion-free exploration. Hidden tabs pause playback.

- **Protractor:** JSXGraph with an independently translated and rotated instrument, center cross, drag handle, one-degree ticks, and dual scales. Native position and rotation sliders provide a keyboard alternative. `angle` is 10–170 degrees; `tolerance` is 0–5 degrees (default 2). Validation checks the entered angle, not whether a particular alignment method was used.



## Add an original lesson



Keep unpublished lesson drafts outside the publicly deployed directory. A visibility flag hides UI, but is not access control for static files.



When an original lesson is complete and reviewed, add its data to `lessons` in `config.js`. The section appears only for `published: true`. A lesson has `title`, `published`, `completionMessage`, and a nonempty `steps` array. Each step has:



```js

{

  title: 'Step title',

  explanation: 'A short mathematical explanation.',

  widget: { type: 'ten-frame', options: { initial: 6 } }, // optional

  question: 'A prediction question', // optional

  validate(answer, widgetState) {

    return { correct: false, feedback: 'Specific explanatory feedback.' };

  }

}

```



The player handles previous/next navigation, progress, required validation, feedback, completion, and restart. Answers persist between steps; interactive widgets reset when revisiting a step. Author progressive difficulty in the content, and do not mark a lesson published until its full learning sequence has been reviewed. The empty lesson list currently produces no public placeholder or claim of a completed lesson.



## Accuracy and attribution



Professional accomplishments are separate from independently recreated demonstrations. No proprietary source, internal APIs, curriculum questions, or company assets are included. The rack and decimal-block behavior was refined using the user-supplied reference and implemented independently without its platform hooks. Professional contribution copy avoids claiming sole ownership of co-developed systems.



Question-to-book distribution is disabled via `settings.showDistribution: false`, and `distribution` is empty. Unapproved figures are deliberately absent from shipped source. After disclosure permission is confirmed, add approved `{ label, books }` entries and enable the flag. The rendered qualifier explicitly says these are question-to-book counts, not verified student usage or total widget/question counts. Remove entries or disable the flag at any time.



## Validation



Run `node tests/browser.cjs` with Playwright available, or set `PLAYWRIGHT_PATH` to an existing Playwright installation. If needed, set `PLAYWRIGHT_BROWSERS_PATH` to the installed browser directory. The test starts and closes its own local server on port 8877. Screenshots are written under `tests/` and ignored by Git.



The test exercises homepage rendering, demo answers and resets, keyboard bead movement, folding and pause, protractor alignment/feedback, independent JSXGraph boards and cleanup, hidden lessons, mobile overflow, and console errors. It also verifies unit face edges throughout folding, eight vertices at closure, and 1,000 rack collision scenarios. See `tests/VALIDATION.md` for the review record and limitations.

## Mathematics collection expansion — December 4, 2026

This pass adds two independently written demonstrations: `isometric-reflection` and `radial-dilation`. The quadratic, selectable-region, and ruler activities remain future work. Existing homepage files and their manual edits were preserved.

### Configuration and geometry

`mathematics/components/transformation-geometry.js` contains the pure mathematical models; `transformations.js` mounts both JSXGraph activities. Both expose `reset()`, `getState()`, `check()`, and `destroy()` directly; the registry retains its standard lifecycle interface. State is local and getters return copies. JSXGraph stays pinned at 1.14.3. No production dependencies were added.

Reflection options:

```js
{
  vertices: [[0, -2], [3, -2], [3, 0], [0, 0]],
  // initial defaults to vertices: the movable polygon overlays the original.
  line: [[0, -1], [0, 1]],
  extent: 5,
  gridAngle: 30,
  showLabels: false
}
```

`vertices` and optional `initial` use triangular-lattice coordinates `[q, r]`. With the default `gridAngle: 30`, Cartesian coordinates are `(sqrt(3)*q/2, q/2 + r)`, producing vertical and ±30° grid lines. `gridAngle: 0` retains the earlier horizontal orientation `(q + r/2, sqrt(3)*r/2)`. The reflection `line` uses two distinct **Cartesian** points. `extent` is a Cartesian half-width/height from 3 to 10. Reflection uses perpendicular projection, not a horizontal-flip shortcut. Any configured line is supported when all target vertices land on visible lattice intersections; incompatible configurations throw before mounting. The default original parallelogram has two vertices on the mirror. Reset restores the initial overlap. Labels are hidden by default; opening keyboard controls labels the selected movable vertex. Set `showLabels: true` to label all vertices.

Dilation options:

```js
{
  vertices: [[2, 3], [3, 7], [2.5, 11]],
  // initial defaults to vertices, overlaying the original.
  center: [0, 0], factor: 2,
  rings: 8, spokes: 12, ringStep: 1,
  radialSubdivisions: 2, angularSubdivisions: 2
}
```

Vertices use `[ring, spoke]`, with spoke 0 pointing right and increasing counterclockwise. The center uses Cartesian coordinates. A ring has radius `ring * ringStep`; spoke angles are `spoke * 360 / spokes` degrees. Nonzero positive and negative factors are supported, including contractions, provided the image lands on the displayed grid. Change source geometry or ring spacing for fractional factors; unsupported answers are rejected instead of rounded. `rings` supports 2–12 and `spokes` 4–36. Keep source vertices in boundary order; degenerate or self-intersecting source polygons are rejected. Supply an initial vertex for each source vertex.

Reflection snaps to the nearest displayed grid intersection in Euclidean distance. Dilation rounds radius and angle independently about the configured center, following the supplied reference behavior. Its subdivision options each support 1 or 2; defaults produce half-unit and 15° steps. Faint guides show intermediate positions; every third unit circle and the cardinal directions are emphasized. Radius is bounded by the displayed outer ring. At the center, turning is disabled until the vertex moves outward. The center is labeled P; original vertices retain their labels and image labels appear after movement. Reset restores overlap by default. Both activities retain exact validation with a 1e-7 numerical epsilon, allow temporarily crossed learner polygons, and provide native keyboard controls. Dilation keyboard steps match its configured snap increments. Source/initial coordinates may use fractional ring/spoke indices when compatible with those increments.

### Browsing and notes

The introduction is shorter; all professional metrics and collection background disclosures remain. Each collection has direct demo links. Set a unique `id` on each demo when adding multiple demos of one type; otherwise its anchor is `collection-id-widget-type`. Seven demos are currently mounted while visible in document flow, after attachment; they are not hidden in tabs. Resize observers preserve dimensions and equal axis scales. Lazy mounting can be added when collection size warrants it.

Optional demo fields: `challenge`, `instructions`, `idea`, `designNotes`, `contribution`, and `distribution: {label, books}`. Title/challenge/instructions appear above the widget, and other supplied notes appear in a disclosure. Widgets retain their built-in activity prompts, so use header prompts only for additional context. Do not add professional claims or distribution figures without approval; the global distribution gate remains off. No new contribution or usage claims were added.

Cube and protractor use a diagram/control split at desktop widths. Transformation diagrams use a square board with a side panel, falling back to a single column on small screens. The number rack remains full width. The protractor now measures its own container width when resizing rather than its entire widget width.

### Original lesson authoring

The unpublished lesson section now precedes the collections and remains hidden with an empty `lessons` array. In addition to the existing text question, a step supports:

- `answerType: 'number'`: validator receives a JavaScript number, with decimal inputs allowed.
- `answerType: 'choice'`, `choices: [{value: 'a', label: 'First option'}, ...]`: validator receives a string value; native radio buttons are grouped under the question.
- Omitted `answerType`: validator receives text, preserving the existing contract.

A question requires `validate(answer, widgetState)` returning `{correct, feedback}`. Previous/next, progress, completion, and restart remain available. Checked answers persist, but widgets reset on revisit and require validation again. Interacting with a diagram invalidates the previous check. Initial mount does not steal page focus; step navigation focuses the new step heading. No placeholder or completed lesson content was published.

### Validation commands

Run `node tests/browser.cjs`, `node tests/rack-focus.cjs`, `node tests/decimal-blocks.cjs`, and `node tests/transformations.cjs` with Playwright available. The existing homepage test now reflects the current two-project homepage without category filters. The transformation suite uses loopback port 8879; the older suites use 8877 and should run sequentially. See `tests/VALIDATION.md` for results and limits.

## Quadratic functions: parabolic arch

Added `mathematics/components/quadratic.js`, registered as `quadratic`, with the directly linked `#quadratic-functions` demo in Graphs & Mathematical Visualization. This is an original activity inspired by the supplied five-handle interaction, not the reference assessment question or platform code. The example asks for endpoints (−2, 0), (6, 0) and maximum height 4, giving y = −0.25(x − 2)² + 4.

V and S move independently in both directions, following the supplied interaction. The opening is derived from a = (S.y − k)/(S.x − h)². Moving V leaves S fixed. When their x-coordinates coincide, the curve is hidden and an explanation asks the learner to move S horizontally; moving either point to a valid position restores the curve. L/R define ordered vertical boundaries; B defines a horizontal boundary. The faint full graph distinguishes the quadratic from its bold restricted arc. The arc is the intersection of [left, right] with the interval between crossings of the horizontal boundary. No crossing, disjoint restrictions, tangency, and a = 0 are explicit states; the flat case is labeled as a line. At extreme settings the viewport expands to keep S visible.

Options: `initial` and `target` are complete `{a, h, k, left, right, baseline}` objects. `challenge` is required when overriding the default target. Bounds: h ∈ [−6, 6], k ∈ [−8, 8], boundaries ∈ [−9, 9], with at least 0.25 between vertical boundaries. S moves freely on the quarter-unit grid; its movement derives a without clamping the opening. Optional `initialPoint: [x, y]` sets S; otherwise it starts four units right of V on the initial parabola. Native controls include both S coordinates. Editing a adjusts S vertically at its current x-coordinate and is unavailable while V and S share an x-coordinate. `getState()` includes sx/sy and a (null in the undefined case). Native numerical controls allow other finite values within these bounds. State getters return copies; each instance provides reset/check/destroy. No KaTeX, platform persistence, proprietary helper functions, or new dependencies were introduced.

Run `node tests/quadratic.cjs` with the same Playwright environment as the other browser checks. The suite owns loopback port 8880. The original lesson area remains unpublished. Selectable regions and the ruler are the next unimplemented widget types.

## Selectable constraint regions

Added `mathematics/components/regions-geometry.js` (half-plane clipping and membership), `mathematics/components/regions.js` (JSXGraph interaction), and `tests/regions.cjs`. The registered `regions` widget appears at `#selectable-regions` in Graphs & Mathematical Visualization. It follows the reference's independent region toggles, red selection overlay, pan/zoom, and Reset Window behavior, with independently written code and original constraints/challenge.

Defaults: A is 3x + y ≤ 12, B is x + 3y ≤ 15, and C is x + y ≤ 5.5; all are restricted to x ≥ 0 and y ≥ 0. The task selects areas whose interiors satisfy exactly two constraints. Six nonempty regions are calculated by intersecting each combination of half-planes, not by tracing the screenshot or approximating overlap areas. Selection uses algebraic membership at the pointer release. Clicks directly on boundaries are ignored with a prompt to select an interior; boundary lines are included in the stated inequalities. Numbered labels and native toggle buttons provide alternatives to color and pointer input.

Options: `constraints` accepts exactly three positive finite `[a,b,c]` arrays for ax + by ≤ c (coefficients at most 100, overall intercept extent 0.1–100). `targetMasks` accepts available region masks; A=1, B=2, C=4, so A and B only is 3 and exactly two constraints is [3,5,6] when those cells exist. A custom target requires `challenge`. The default target derives every nonempty exactly-two region from the configured geometry. Coincident, parallel, or nested boundaries can produce fewer cells. An empty or unavailable target is rejected.

`disabled` prevents learner selection. `onChange(masks)` receives a copy. Direct instances expose `restoreInput(masks)`, `getState()`, `check()`, `reset()`, and `destroy()`. Restore validates unique existing masks before changing state. Clear selection preserves the view; Reset Window preserves selection; lifecycle `reset()` resets both. Shift-drag/Shift-scroll and two-finger pan/pinch are supported, with native zoom buttons. Gesture movement suppresses selection toggling. Resize preserves the current view. No additional production dependency or platform API is used.

Run `node tests/regions.cjs` with the same Playwright environment as the other tests; it uses loopback port 8881. The interactive ruler remains the next unimplemented widget.

## Movable ruler and map scale

Added `mathematics/components/ruler.js`, registered as `ruler`, with the `#interactive-ruler` demonstration under Interactive Measurement Tools. The reference informed body dragging, a corner rotation handle about the center, and map-scale measurement. The portfolio uses independent SVG ruler geometry and original vector map artwork; no reference image URL, access token, encoded ruler asset, platform API, or curriculum content is included.

The activity estimates the length and perimeter of Meadow Reserve. Defaults are width 6.5 diagram units, height 3, and a one-unit scale bar representing 400 feet. The ruler has ten units with tenth-unit ticks. Map, ruler, and scale share one SVG coordinate system, maintaining scale on resize and rotation. Labels refer to diagram units, not physical screen inches. No dimensions or computed estimates appear before checking.

Options: `width` (2–9), `height` (1–4), `scale` (positive, up to 100000 feet per diagram unit), and `tolerance` (0–0.1, default 0.03 relative error per answer). Answers are derived from geometry, not stored separately. The body translates and the corner handle rotates a rigid group around its center; rotation never resizes the ruler. Native sliders and focusable body/handle keyboard controls offer alternatives. Reset clears answers and restores the instrument. The center remains inside the diagram; rotating near its edge can clip the ruler ends, as with the reference, so move the body inward or reset. On mobile, the corner's transparent hit area is enlarged.

The widget uses native SVG rather than a JSXGraph board for rigid instrument manipulation; it adds no dependency. It returns independent state copies and supports reset/destroy. Run `node tests/ruler.cjs` (loopback port 8882). All five originally requested additional widget types now have standalone demonstrations; original lesson content remains unpublished.

## Double ten-frame reference refinement

The `ten-frame` widget now follows the supplied two-frame interaction: two vertically stacked 2×5 frames, twenty independently toggled plain red dots, and an initially empty state. The portfolio prompt uses an original target of 14, with ten in the top frame and four below. Checking validates the arrangement as well as the total; any four bottom-frame positions are accepted. No live total or separate numerical answer is shown before checking.

Options: `target` is an integer from 10 through 20 (default 14); `initialValues` is a twenty-element array of 0/1 or boolean values (default empty); `disabled` prevents learner changes; `onChange(values)` receives a defensive copy of twenty binary values. `restoreInput(values)` validates before changing state, and `getState().selected` returns a copy. Reset restores the configured initial state. The older single-frame `initial` count option has been replaced by `initialValues`.

Native HTML buttons preserve tap, Tab, Space, and Enter behavior without needing a JSXGraph board for fixed cells. Arrow keys navigate between adjacent cells and between frames. No proprietary implementation or platform persistence calls are included. The demo title is now Ten and More. Run `node tests/ten-frame.cjs` with the existing Playwright environment; it owns loopback port 8883.

## Protractor reference refinement

The portfolio protractor uses an original quadrilateral with four independently checked interior-angle answers. Drag anywhere inside the semicircle to translate it; the round handle rotates it about the center cross. Position and rotation sliders remain available for keyboard use. Reset restores the instrument and clears all answers. The vector scale remains transparent so the sides of the shape remain visible underneath.

The portfolio enables `quadrilateral: true`, with a two-degree reading tolerance. Existing single-angle activities remain supported through `angle` when quadrilateral mode is disabled. The instrument uses the local JSXGraph library without the reference's embedded image or platform APIs. `tests/protractor.cjs` runs the focused interaction checks on port 8884.

Protractor rendering groups all one-degree ticks into three curve paths and batches body-drag redraws to animation frames. This reduces graph bookkeeping without reducing scale precision. Run `tests/protractor-performance.cjs` for a local synchronous rotation benchmark.

The protractor scale now uses a single native SVG group: the outline, all ticks, and both sets of numbers are built once and translated/rotated together. JSXGraph retains only the question geometry and two interactive controls. Labels rotate with the instrument, and body dragging remains frame-batched.

The mathematics page includes return links to its collection navigation, larger slider/disclosure touch areas, and responsive rack bounds that keep all ten beads visible. `tests/usability.cjs` checks all ten demos at desktop, tablet, and narrow-phone widths, including expanded controls and resize transitions.
