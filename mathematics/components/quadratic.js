import { scope, uid, clamp } from "./shared.js";

export const valueAt = ({ a, h, k }, x) => a * (x - h) ** 2 + k;
// The finite arc lies between the vertical boundaries and between the vertex
// and the horizontal boundary. Null means there is no such arc.
export function arcInterval({ a, h, k, left, right, baseline }) {
  if (!Number.isFinite(a) || a === 0) return null;
  const square = (baseline - k) / a;
  if (square < 0) return null;
  const radius = Math.sqrt(square);
  const lo = Math.max(left, h - radius), hi = Math.min(right, h + radius);
  return lo <= hi ? [lo, hi] : null;
}
const defaults = { a: 0.25, h: 0, k: 0, left: -3, right: 5, baseline: 4 };
const limits = { a: [-2, 2], h: [-6, 6], k: [-8, 8], left: [-9, 9], right: [-9, 9], baseline: [-9, 9] };
export function validateState(input) {
  for (const [key, [lo, hi]] of Object.entries(limits))
    if (!Number.isFinite(input[key]) || (key !== "a" && (input[key] < lo || input[key] > hi)))
      throw new RangeError(`${key} must be between ${lo} and ${hi}.`);
  if (input.right - input.left < 0.25) throw new RangeError("Keep the vertical boundaries at least 0.25 units apart.");
  return Object.fromEntries(Object.keys(limits).map(key => [key, input[key]]));
}
const number = n => Number(n.toPrecision(12)).toString();
export function equation({a, h, k}) {
  if (!Number.isFinite(a)) return "No unique parabola: V and S have the same x-coordinate.";
  const x = h === 0 ? "x²" : `(x ${h < 0 ? "+" : "−"} ${number(Math.abs(h))})²`;
  if (a === 0) return `y = ${number(k)} (a line, not a parabola)`;
  return `y = ${a === 1 ? "" : a === -1 ? "−" : number(a)}${x}${k === 0 ? "" : ` ${k < 0 ? "−" : "+"} ${number(Math.abs(k))}`}`;
}
export function mount(root, { initial = defaults, target = { a: -0.25, h: 2, k: 4, left: -2, right: 6, baseline: 0 }, challenge, initialPoint } = {}) {
  const start = validateState(initial), goal = validateState(target);
  if (goal.a === 0 || !arcInterval(goal) || arcInterval(goal)[0] === arcInterval(goal)[1])
    throw new RangeError("The target must have a nonzero parabolic arc.");
  if (!challenge && JSON.stringify(goal) !== JSON.stringify(validateState({ a: -0.25, h: 2, k: 4, left: -2, right: 6, baseline: 0 })))
    throw new Error("Supply a challenge when configuring a different target.");
  const startPoint = initialPoint || [start.h + 4, start.k + 16 * start.a];
  if (!Array.isArray(startPoint) || startPoint.length !== 2 || !startPoint.every(Number.isFinite)) throw new RangeError("Supply two finite coordinates for S.");
  let state = {...start, sx: startPoint[0], sy: startPoint[1]}, syncing = false;
  function derive() {
    const dx = state.sx - state.h;
    state.a = Math.abs(dx) < 1e-10 ? null : (state.sy - state.k) / (dx * dx);
  }
  derive();
  const life = scope(root), id = uid("quadratic");
  root.innerHTML = `<div class="transformation-layout"><div id="${id}" class="transformation-board quadratic-board" aria-label="Coordinate plane with a draggable parabola and three boundaries"></div><div><p class="challenge"></p><p class="instructions">Drag V to move the vertex and S to place another point on the parabola. Both points move independently in any direction. Drag L and R along the x-axis and B along the y-axis to place the boundaries.</p><p class="quadratic-equation" aria-live="polite"></p><p class="quadratic-description"></p><p class="instructions">The faint curve shows the full parabola. The bold arc lies between L and R, on the vertex side of the horizontal boundary.</p><details class="dilation-keyboard"><summary>Keyboard controls</summary><div class="quadratic-inputs"></div></details><div class="controls"><button data-check class="primary">Check graph</button><button data-reset>Reset</button></div><p class="feedback" role="status"></p></div></div>`;
  root.querySelector(".challenge").textContent = challenge || "Build a parabolic arch with endpoints (−2, 0) and (6, 0) and a maximum height of 4. Place the vertical boundaries at the endpoints and the horizontal boundary at y = 0.";
  const container = root.querySelector(".quadratic-board"), feedback = root.querySelector(".feedback");
  const bounds = [-10, 11, 10, -10];
  const board = JXG.JSXGraph.initBoard(id, { boundingbox: bounds, keepaspectratio: true, axis: true, grid: true,
    showCopyright: false, showNavigation: false, pan: {enabled: false}, zoom: {enabled: false}, resize: {enabled: false}, keyboard: {enabled: false},
    defaultAxes: { x: {name: "x", withLabel: true}, y: {name: "y", withLabel: true} },
  });
  const fixed = {fixed: true, highlight: false};
  board.create("functiongraph", [x => valueAt(state, x)], {...fixed, strokeColor: "#a9c4b5", strokeWidth: 1.5, visible: () => Number.isFinite(state.a)});
  board.create("functiongraph", [x => valueAt(state, x), () => arcInterval(state)?.[0] ?? 0, () => arcInterval(state)?.[1] ?? 0], {
    ...fixed, strokeColor: "#256454", strokeWidth: 3, visible: () => !!arcInterval(state) && arcInterval(state)[0] < arcInterval(state)[1],
  });
  board.create("point", [() => arcInterval(state)?.[0] ?? state.h, () => valueAt(state, arcInterval(state)?.[0] ?? state.h)], {...fixed, name: "", size: 3, strokeColor: "#256454", fillColor: "#256454",
    visible: () => {const arc = arcInterval(state); return !!arc && arc[0] === arc[1];} });
  for (const key of ["left", "right"])
    board.create("line", [[() => state[key], 0], [() => state[key], 1]], {...fixed, strokeColor: "#a64e32", dash: 2, strokeWidth: 1.5});
  board.create("line", [[0, () => state.baseline], [1, () => state.baseline]], {...fixed, strokeColor: "#a64e32", dash: 2, strokeWidth: 1.5});
  const xy = name => name === "V" ? [state.h, state.k] : name === "S" ? [state.sx, state.sy]
    : name === "B" ? [0, state.baseline] : [state[name === "L" ? "left" : "right"], 0];
  const points = Object.fromEntries(["V", "S", "L", "R", "B"].map(name => [name, board.create("point", xy(name), {
    name, size: 5, face: name === "V" ? "[]" : "o", fillColor: ["V", "S"].includes(name) ? "#256454" : "#a64e32", strokeColor: "#fff", strokeWidth: 1.5,
    showInfobox: false, tabindex: 0, label: {offset: [9, 12]}, precision: {mouse: 8, touch: 16, pen: 8},
  })]));
  const inputs = {};
  const names = {sx: "Point S x", sy: "Point S y", a: "Opening a", h: "Vertex x (h)", k: "Vertex y (k)", left: "Left boundary x", right: "Right boundary x", baseline: "Horizontal boundary y"};
  for (const [key, labelText] of Object.entries(names)) {
    const label = document.createElement("label"); label.textContent = labelText;
    const input = document.createElement("input"); input.type = "number"; input.step = "any"; if (limits[key] && key !== "a") {input.min = limits[key][0]; input.max = limits[key][1];}
    input.setAttribute("aria-label", labelText); label.append(input); root.querySelector(".quadratic-inputs").append(label); inputs[key] = input;
    life.on(input, "change", () => {
      try {
        const n = input.valueAsNumber;
        if (!Number.isFinite(n)) throw new RangeError("Enter a finite number.");
        if (key === "a") {
          if (Math.abs(state.sx - state.h) < 1e-10) throw new RangeError("Move S horizontally away from V first.");
          const y = state.k + n * (state.sx - state.h) ** 2;
          if (!Number.isFinite(y)) throw new RangeError("That opening is too large.");
          state.sy = y;
        } else if (key === "sx" || key === "sy") state[key] = n;
        else { validateState({...state, a: 0, [key]: n}); state[key] = n; }
        derive(); feedback.textContent = ""; sync();
      }
      catch (error) { sync(); feedback.textContent = error.message; }
    });
  }
  function sync() {
    if (syncing) return;
    syncing = true;
    for (const [name, point] of Object.entries(points)) {
      point.setPosition(JXG.COORDS_BY_USER, xy(name));
      point.rendNode.setAttribute("aria-label", `${name}: (${xy(name).map(number).join(", ")}). Use arrow keys to move.`);
    }
    for (const key of Object.keys(inputs)) inputs[key].value = state[key] ?? "";
    board.setBoundingBox([Math.min(bounds[0], state.sx - 1), Math.max(bounds[1], state.sy + 1), Math.max(bounds[2], state.sx + 1), Math.min(bounds[3], state.sy - 1)], true);
    root.querySelector(".quadratic-equation").textContent = equation(state);
    const arc = arcInterval(state);
    root.querySelector(".quadratic-description").textContent = !Number.isFinite(state.a) ? "Move S left or right of V to define a unique parabola." : state.a === 0 ? "Move S above or below V to make a parabola."
      : `${state.a < 0 ? "Opens downward; maximum" : "Opens upward; minimum"} at (${number(state.h)}, ${number(state.k)}). ${!arc ? "These boundaries enclose no arc." : arc[0] === arc[1] ? "The boundaries meet the curve at just one point." : ""}`;
    board.update(); syncing = false;
  }
  const round = x => Math.round(x * 4) / 4;
  function drag(name, x, y) {
    if (syncing) return;
    if (name === "V") { state.h = clamp(round(x), -6, 6); state.k = clamp(round(y), -8, 8); }
    if (name === "S") { state.sx = round(x); state.sy = round(y); }
    if (name === "L") state.left = clamp(round(x), -9, state.right - 0.25);
    if (name === "R") state.right = clamp(round(x), state.left + 0.25, 9);
    if (name === "B") state.baseline = clamp(round(y), -9, 9);
    derive(); feedback.textContent = ""; sync();
  }
  for (const [name, point] of Object.entries(points)) {
    point.rendNode.setAttribute("role", "button"); point.rendNode.setAttribute("tabindex", "0");
    point.on("drag", () => drag(name, point.X(), point.Y()));
    point.on("down", () => queueMicrotask(() => {if(point.rendNode.isConnected) point.rendNode.focus({preventScroll:true});}));
    life.on(point.rendNode, "keydown", event => {
      const delta = {ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowDown: [0, -0.25], ArrowUp: [0, 0.25]}[event.key];
      if (!delta) return;
      event.preventDefault(); event.stopPropagation();
      const [x, y] = xy(name); drag(name, x + delta[0], y + delta[1]);
    });
  }
  function check() {
    const correct = Number.isFinite(state.a) && Object.keys(goal).every(key => Math.abs(state[key] - goal[key]) < 1e-8);
    feedback.textContent = correct ? "Yes. The vertex, opening, and all three boundaries match the requested graph. Substitute the endpoint x-values into your equation to check their heights."
      : !Number.isFinite(state.a) ? "Move S horizontally away from V so the two points define a unique parabola."
      : state.a === 0 ? "This is a line. Move S away from the vertex's height to create a parabola."
      : state.h !== goal.h || state.k !== goal.k ? (challenge ? "Check the vertex coordinates against the challenge." : "Check the vertex first. It lies halfway between the arch's endpoints, at the maximum height.")
      : Math.abs(state.a - goal.a) >= 1e-8 ? `The vertex is in place. Adjust S to match the required opening; the parabola should open ${goal.a < 0 ? "downward" : "upward"}.`
      : "The parabola matches. Check the two vertical boundaries and the horizontal boundary.";
    return correct;
  }
  function reset() {state = {...start, sx: startPoint[0], sy: startPoint[1]}; derive(); feedback.textContent = ""; sync();}
  life.on(root.querySelector("[data-check]"), "click", check); life.on(root.querySelector("[data-reset]"), "click", reset);
  const resize = new ResizeObserver(() => {if(container.clientWidth && container.clientHeight) {board.resizeContainer(container.clientWidth, container.clientHeight, true); sync();}});
  resize.observe(container); sync();
  return { reset, check, getState: () => ({...state}), destroy() {resize.disconnect(); JXG.JSXGraph.freeBoard(board); life.destroy();} };
}
