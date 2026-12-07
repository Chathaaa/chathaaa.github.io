import { scope, uid } from "./shared.js";
import { reflectionProblem, dilationProblem, nearest, close } from "./transformation-geometry.js";

export const mountReflection = (root, options) => mount(root, reflectionProblem(options));
export const mountDilation = (root, options) => mount(root, dilationProblem(options));

function mount(root, model) {
  const life = scope(root), id = uid(model.kind), reflection = model.kind === "reflection";
  const tilted = reflection && model.gridAngle === 30;
  const labels = model.source.map((_, i) => String.fromCharCode(65 + i));
  let positions = model.initial.map(p => [...p]), syncing = false;
  root.innerHTML = `<div class="transformation-layout"><div id="${id}" class="transformation-board" aria-label="${reflection ? "Isometric reflection" : "Radial dilation"} diagram"></div><div class="transformation-panel"><p class="challenge"></p><p class="instructions"></p><p class="diagram-key">Solid green: original. Dashed rust: your image. Match each primed vertex to its original letter.</p><div class="vertex-editor"><label>Move vertex <select aria-label="Move vertex"></select></label><div class="vertex-buttons"></div><output class="vertex-readout" aria-live="polite"></output></div><div class="controls"><button data-check class="primary">Check transformation</button><button data-reset>Reset</button></div><p class="feedback" role="status"></p></div></div>`;
  root.querySelector(".challenge").textContent = reflection
    ? "Move the vertices to reflect the polygon across line ℓ. Which vertices can stay where they are?"
    : `Dilate ${model.source.length === 3 ? "triangle ABC" : "the green polygon"} about P with scale factor ${model.factor}. Where should each vertex go?`;
  root.querySelector(".instructions").textContent = reflection
    ? "The movable polygon starts on top of the green original. Drag its rust-colored vertices to grid intersections. Reset places them back on the original."
    : `The movable triangle starts on top of the original. Drag its rust-colored vertices; they snap in steps of ${model.ringStep / model.radialSubdivisions} units and ${360 / (model.spokes * model.angularSubdivisions)}°. Reset places them back on the original.`;
  const container = root.querySelector(".transformation-board"), feedback = root.querySelector(".feedback");
  {
    root.querySelector(".diagram-key").textContent = reflection
      ? "Green: original. Dashed rust: your reflection. The original stays in place as you move the vertices."
      : `Green: original. Dashed rust: your image. Dark circles mark every ${3 * model.ringStep} units. Faint guides mark the intermediate snap positions.`;
    const editor = root.querySelector(".vertex-editor");
    const details = document.createElement("details");
    details.className = reflection ? "reflection-keyboard" : "dilation-keyboard";
    const summary = document.createElement("summary");
    summary.textContent = "Keyboard controls";
    const help = document.createElement("p");
    help.className = "instructions";
    help.textContent = !reflection
      ? "Choose a vertex and use the distance and turn buttons. On a focused point, Left/Right move inward/outward; Down/Up turn clockwise/counterclockwise."
      : tilted
      ? "Choose a vertex, then move it along the diagonal or vertical grid lines. On a focused vertex, Left/Right move down-left/up-right; Down/Up move vertically."
      : "Choose a vertex, then move it along the horizontal or diagonal grid lines. On a focused vertex, Left/Right move horizontally; Down/Up move down-left/up-right.";
    editor.before(details); details.append(summary, help, editor);
  }
  const board = JXG.JSXGraph.initBoard(id, {
    boundingbox: model.bounds, keepaspectratio: true, axis: false, grid: false,
    showCopyright: false, showNavigation: false, pan: { enabled: false }, zoom: { enabled: false },
    resize: { enabled: false }, keyboard: { enabled: false },
    point: { showInfobox: false },
  });
  const fixed = { fixed: true, highlight: false, showInfobox: false };
  const grid = { ...fixed, strokeColor: "#d0dbd4", strokeWidth: 1, layer: 1 };
  if (reflection) {
    // Stop each grid line at usable nodes, so the margin never suggests
    // intersections that a learner cannot reach.
    for (const family of [([q]) => q, ([, r]) => r, ([q, r]) => q + r]) {
      const lines = new Map();
      for (const node of model.nodes) {
        const key = family(node.coordinates);
        if (!lines.has(key)) lines.set(key, []);
        lines.get(key).push(node);
      }
      for (const line of lines.values()) {
        // Sort exact lattice indices, not almost-equal rotated x values.
        line.sort((a, b) => a.coordinates[0] - b.coordinates[0] || a.coordinates[1] - b.coordinates[1]);
        if (line.length > 1) board.create("segment", [line[0].xy, line[line.length - 1].xy], grid);
      }
    }
    board.create("line", model.line, { ...fixed, strokeColor: "#263e33", strokeWidth: 2, name: "ℓ", withLabel: true });
  } else {
    for (let n = 1; n <= model.rings * model.radialSubdivisions; n++) {
      const r = n / model.radialSubdivisions;
      board.create("circle", [model.center, r * model.ringStep], {
        ...grid, strokeColor: r % 3 === 0 ? "#85988d" : Number.isInteger(r) ? "#bac6bf" : "#e2e8e4",
        strokeWidth: r % 3 === 0 ? 1.8 : 0.8,
      });
    }
    for (let n = 0; n < model.spokes * model.angularSubdivisions; n++) {
      const s = n / model.angularSubdivisions;
      const end = model.nodes.find(n => n.coordinates[0] === model.rings && n.coordinates[1] === s).xy;
      const cardinal = Math.abs(s * 4 / model.spokes - Math.round(s * 4 / model.spokes)) < 1e-9;
      board.create("segment", [model.center, end], { ...grid,
        strokeColor: cardinal ? "#85988d" : Number.isInteger(s) ? "#bac6bf" : "#e2e8e4",
        strokeWidth: cardinal ? 1.8 : 0.8,
      });
    }
    board.create("point", model.center, { ...fixed, name: "P", size: 3, strokeColor: "#263e33", fillColor: "#263e33", label: { offset: [7, -12] } });
  }
  function drawPolygon(points, color, movable) {
    return board.create("polygon", points, { ...fixed, hasInnerPoints: false, fillColor: color, fillOpacity: reflection ? 0.18 : 0,
      borders: { ...fixed, strokeColor: color, strokeWidth: 2, dash: movable ? 2 : 0 },
      vertices: { ...fixed, visible: false } });
  }
  const source = model.source.map((p, i) => board.create("point", p, {
    ...fixed, name: labels[i], withLabel: !reflection || model.showLabels, size: 2, fillColor: "#256454", strokeColor: "#256454", label: { offset: [8, 12] },
  }));
  drawPolygon(source, "#256454", false);
  const points = positions.map((p, i) => board.create("point", p, {
    name: `${labels[i]}′`, withLabel: !reflection || model.showLabels, size: 6, strokeWidth: 2, strokeColor: "#a64e32", fillColor: reflection ? "#a64e32" : "#fff",
    highlightFillColor: "#e7c7b6", showInfobox: false, tabindex: 0,
    label: { offset: [9, -14] }, precision: { mouse: 8, touch: 16, pen: 8 },
  }));
  drawPolygon(points, "#a64e32", true);
  const select = root.querySelector("select");
  labels.forEach((label, i) => {
    const option = document.createElement("option");
    option.value = i; option.textContent = `${label}′`; select.append(option);
  });
  const directions = reflection
    ? tilted ? [["↙ Down-left", -1, 0], ["Up-right ↗", 1, 0], ["↓ Down", 0, -1], ["Up ↑", 0, 1]]
      : [["← Left", -1, 0], ["Right →", 1, 0], ["↙ Down-left", 0, -1], ["Up-right ↗", 0, 1]]
    : [[`In ${model.ringStep / model.radialSubdivisions} units`, -1, 0], [`Out ${model.ringStep / model.radialSubdivisions} units`, 1, 0], ["Clockwise ↻", 0, -1], ["Counterclockwise ↺", 0, 1]];
  function neighbor(i, da, db) {
    const [a, b] = nearest(positions[i], model.nodes).coordinates;
    if (!reflection) {
      if (a === 0 && db !== 0) return undefined;
      da /= model.radialSubdivisions;
      db /= model.angularSubdivisions;
    }
    const nextB = reflection ? b + db : (b + db + model.spokes) % model.spokes;
    return model.nodes.find(n => n.coordinates[0] === a + da && (a + da === 0 && !reflection || n.coordinates[1] === nextB));
  }
  const buttons = directions.map(([label, da, db]) => {
    const button = document.createElement("button"); button.textContent = label; button.type = "button";
    life.on(button, "click", () => step(Number(select.value), da, db));
    root.querySelector(".vertex-buttons").append(button);
    return { button, da, db };
  });
  function sync() {
    if (syncing) return;
    syncing = true;
    points.forEach((point, i) => point.setPosition(JXG.COORDS_BY_USER, positions[i]));
    board.update(); syncing = false;
    const i = Number(select.value), [a, b] = nearest(positions[i], model.nodes).coordinates;
    root.querySelector(".vertex-readout").textContent = reflection
      ? `${labels[i]}′: ${a} ${tilted ? "up-right" : "horizontal"} steps, ${b} ${tilted ? "up" : "up-right"} steps from the grid center.`
      : `${labels[i]}′: distance ${a * model.ringStep} from P, direction ${b * 360 / model.spokes}° counterclockwise from the right.`;
    points.forEach((p, j) => p.rendNode.setAttribute("aria-label", `Vertex ${labels[j]} prime. Use arrow keys to move on the grid.`));
    if (reflection && !model.showLabels) points.forEach((p, j) => p.setAttribute({ withLabel: j === i && root.querySelector(".reflection-keyboard").open }));
    if (!reflection) points.forEach((p, j) => p.setAttribute({ withLabel: !close(positions[j], model.source[j]) }));
    buttons.forEach(({ button, da, db }) => button.disabled = !neighbor(i, da, db));
  }
  function move(i, xy) {
    positions[i] = model.snap ? model.snap(xy) : [...nearest(xy, model.nodes).xy];
    select.value = i; feedback.textContent = ""; sync();
  }
  function step(i, da, db) { const node = neighbor(i, da, db); if (node) move(i, node.xy); }
  points.forEach((point, i) => {
    point.rendNode.setAttribute("role", "button");
    point.rendNode.setAttribute("tabindex", "0");
    point.on("down", () => {
      select.value = i; sync();
      queueMicrotask(() => { if (point.rendNode.isConnected) point.rendNode.focus({ preventScroll: true }); });
    });
    point.on("drag", () => { if (!syncing) move(i, [point.X(), point.Y()]); });
    life.on(point.rendNode, "keydown", e => {
      const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] }[e.key];
      if (delta) { e.preventDefault(); e.stopPropagation(); step(i, ...delta); }
    });
  });
  life.on(select, "change", sync);
  if (reflection) life.on(root.querySelector(".reflection-keyboard"), "toggle", sync);
  function check() {
    const wrong = positions.findIndex((p, i) => !close(p, model.answer[i]));
    feedback.textContent = wrong < 0
      ? reflection ? "Yes. Vertices on ℓ stay fixed. Every other vertex moves to the opposite side at the same perpendicular distance from ℓ. The reflection preserves lengths."
        : `Yes. Every image vector from P is ${model.factor} times its original vector. All side lengths scale by ${Math.abs(model.factor)}.`
      : reflection ? "Not quite. Vertices on ℓ stay fixed. For each other vertex, count the perpendicular distance to ℓ and place its image that same distance on the opposite side."
        : `Look at ${labels[wrong]} and its image. The image's distance from P should be ${Math.abs(model.factor)} times the original distance, on the ${model.factor > 0 ? "same" : "opposite"} ray from P.`;
    return wrong < 0;
  }
  function reset() { positions = model.initial.map(p => [...p]); select.value = "0"; feedback.textContent = ""; sync(); }
  life.on(root.querySelector("[data-check]"), "click", check);
  life.on(root.querySelector("[data-reset]"), "click", reset);
  const resize = new ResizeObserver(() => {
    if (container.clientWidth && container.clientHeight) {
      board.resizeContainer(container.clientWidth, container.clientHeight, true);
      board.setBoundingBox(model.bounds, true);
    }
  });
  resize.observe(container); sync();
  return { reset, check, getState: () => ({ positions: positions.map(p => [...p]) }),
    destroy() { resize.disconnect(); JXG.JSXGraph.freeBoard(board); life.destroy(); } };
}
