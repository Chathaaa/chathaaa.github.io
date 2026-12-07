import { scope, uid } from "./shared.js";
import { createRegions, membership } from "./regions-geometry.js";

export function mount(root, { constraints, targetMasks, challenge, disabled = false, onChange } = {}) {
  const model = createRegions(constraints), available = new Set(model.cells.map(c => c.mask));
  const target = targetMasks || model.cells.filter(c => [3, 5, 6].includes(c.mask)).map(c => c.mask);
  if (!target.length || target.some(m => !available.has(m)) || new Set(target).size !== target.length)
    throw new RangeError("Targets must identify distinct nonempty regions.");
  if (targetMasks && !challenge) throw new Error("Supply a challenge for a custom target.");
  const life = scope(root), id = uid("regions");
  let selected = new Set();
  root.innerHTML = `<div class="transformation-layout"><div id="${id}" class="transformation-board regions-board" aria-label="Three overlapping constraint regions; numbered region buttons provide a keyboard alternative"></div><div><p class="challenge"></p><ul class="constraint-key"></ul><p class="instructions">Click inside a shaded area to select it; click again to clear it. Selected areas turn red and their numbers gain a check mark. Boundary lines are included in the inequalities; this question asks about the interiors of the numbered areas.</p><p class="instructions">Shift-drag to pan and Shift-scroll to zoom. On touchscreens, use two fingers to pan or pinch to zoom.</p><div class="controls"><button data-zoom-in aria-label="Zoom in">+</button><button data-zoom-out aria-label="Zoom out">−</button><button data-window>Reset Window</button></div><details class="dilation-keyboard"><summary>Keyboard selection</summary><div class="region-buttons"></div></details><div class="controls"><button data-check class="primary">Check regions</button><button data-clear>Clear selection</button></div><p class="region-readout" aria-live="polite"></p><p class="feedback" role="status"></p></div></div>`;
  root.querySelector(".challenge").textContent = challenge || "Select every area whose interior points satisfy exactly two of constraints A, B, and C.";
  const colors = ["#2b74cb", "#008037", "#845da5"];
  const labels = ["A", "B", "C"];
  model.constraints.forEach(([a, b, c], i) => {
    const li = document.createElement("li"); li.textContent = `${labels[i]}: ${a === 1 ? "" : a}x + ${b === 1 ? "" : b}y ≤ ${c}`;
    li.style.color = colors[i]; root.querySelector(".constraint-key").append(li);
  });
  const domain = document.createElement("li"); domain.textContent = "All three also require x ≥ 0 and y ≥ 0."; root.querySelector(".constraint-key").append(domain);
  const container = root.querySelector(".regions-board"), feedback = root.querySelector(".feedback");
  const board = JXG.JSXGraph.initBoard(id, {boundingbox: model.bounds, keepaspectratio: true, axis: true, grid: true,
    showCopyright: false, showNavigation: false, resize: {enabled: false}, keyboard: {enabled: false},
    pan: {enabled: true, needShift: true, needTwoFingers: true}, zoom: {enabled: true, needShift: true, pinchHorizontal: false, pinchVertical: false},
  });
  const fixed = {fixed: true, highlight: false};
  model.constraints.forEach(([a, b, c], i) => {
    board.create("polygon", [[0, 0], [c / a, 0], [0, c / b]], {...fixed, hasInnerPoints: false,
      fillColor: colors[i], fillOpacity: 0.18, vertices: {visible: false, fixed: true},
      borders: {...fixed, strokeColor: colors[i], strokeWidth: 2},
    });
    board.create("text", [c / a * 0.55, c / b * 0.45 + (model.bounds[1] / 40), labels[i]], {...fixed, strokeColor: colors[i], fontSize: 17});
  });
  const buttons = [];
  const overlays = model.cells.map((cell, i) => {
    const poly = board.create("polygon", cell.polygon, {...fixed, hasInnerPoints: false, fillColor: "#c0392b", fillOpacity: 0,
      vertices: {visible: false, fixed: true}, borders: {visible: false, fixed: true}, layer: 5});
    board.create("text", [...cell.center, () => `${i + 1}${selected.has(cell.mask) ? " ✓" : ""}`], {
      ...fixed, fontSize: 13, anchorX: "middle", anchorY: "middle", layer: 9,
      strokeColor: "#202e2a", cssStyle: "background:rgba(255,255,255,.85);padding:1px 3px;border-radius:3px;pointer-events:none;",
    });
    const button = document.createElement("button"); button.type = "button"; button.textContent = `Region ${i + 1}`; button.disabled = disabled;
    life.on(button, "click", () => toggle(cell.mask)); root.querySelector(".region-buttons").append(button); buttons.push(button);
    return poly;
  });
  function paint() {
    model.cells.forEach((cell, i) => {
      overlays[i].setAttribute({fillOpacity: selected.has(cell.mask) ? 0.7 : 0});
      buttons[i].setAttribute("aria-pressed", String(selected.has(cell.mask)));
    });
    root.querySelector(".region-readout").textContent = `${selected.size} area${selected.size === 1 ? "" : "s"} selected.`;
    board.update();
  }
  function toggle(mask) {
    if (disabled) return;
    if (selected.has(mask)) selected.delete(mask); else selected.add(mask);
    feedback.textContent = ""; paint(); onChange?.([...selected]);
  }
  // Classify the release coordinate algebraically, rather than relying on
  // overlapping SVG hit targets. A drag/pinch must never toggle a region.
  const pointers = new Map(); let gesture = false;
  life.on(container, "pointerdown", e => {pointers.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (pointers.size > 1 || e.shiftKey) gesture = true;});
  life.on(container, "pointermove", e => {const start = pointers.get(e.pointerId); if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) gesture = true;});
  life.on(window, "pointerup", e => {
    const start = pointers.get(e.pointerId), wasGesture = gesture;
    pointers.delete(e.pointerId); if (!pointers.size) gesture = false;
    if (!start || wasGesture || disabled || e.shiftKey || e.button !== 0) return;
    const rect = container.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
    const p = [(e.clientX - rect.left - board.origin.scrCoords[1]) / board.unitX,
      (board.origin.scrCoords[2] - e.clientY + rect.top) / board.unitY];
    if (Math.abs(p[0]) < 1e-7 || Math.abs(p[1]) < 1e-7 || model.constraints.some(([a,b,c]) => Math.abs(a*p[0]+b*p[1]-c)/Math.hypot(a,b) < 1e-7)) {
      feedback.textContent = "Click inside a numbered area, away from a boundary."; return;
    }
    const mask = membership(p, model.constraints); if (available.has(mask)) toggle(mask);
  });
  life.on(window, "pointercancel", e => {pointers.delete(e.pointerId); if (!pointers.size) gesture = false;});
  life.on(window, "blur", () => {pointers.clear(); gesture = false;});
  function resetWindow() {board.setBoundingBox(model.bounds, true);}
  function clear() {selected.clear(); feedback.textContent = ""; paint(); onChange?.([]);}
  function reset() {clear(); resetWindow();}
  function check() {
    const correct = selected.size === target.length && target.every(mask => selected.has(mask));
    feedback.textContent = correct ? "Yes. You selected all and only the requested areas. Each area keeps the same constraint membership throughout its interior."
      : "Not quite. Choose a point inside each area and test it against A, B, and C. Check both the areas you selected and any you left out.";
    return correct;
  }
  life.on(root.querySelector("[data-window]"), "click", resetWindow);
  life.on(root.querySelector("[data-zoom-in]"), "click", () => board.zoomIn());
  life.on(root.querySelector("[data-zoom-out]"), "click", () => board.zoomOut());
  life.on(root.querySelector("[data-clear]"), "click", clear); root.querySelector("[data-clear]").disabled = disabled;
  life.on(root.querySelector("[data-check]"), "click", check);
  const resize = new ResizeObserver(() => {
    if (container.clientWidth && container.clientHeight) {
      const view = board.getBoundingBox(); board.resizeContainer(container.clientWidth, container.clientHeight, true); board.setBoundingBox(view, true);
    }
  });
  resize.observe(container); paint();
  function restoreInput(masks) {
    if (!Array.isArray(masks) || masks.some(mask => !available.has(mask)) || new Set(masks).size !== masks.length) throw new RangeError("Supply unique available region masks.");
    selected = new Set(masks); feedback.textContent = ""; paint(); onChange?.([...selected]);
  }
  return {reset, check, restoreInput, getState: () => ({selected: [...selected]}), destroy() {resize.disconnect(); JXG.JSXGraph.freeBoard(board); life.destroy();}};
}
