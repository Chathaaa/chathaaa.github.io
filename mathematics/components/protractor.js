import { scope, uid, clamp, svgElement } from "./shared.js";
export function mount(root, { angle = 65, tolerance = 2, quadrilateral = false } = {}) {
  if (!window.JXG)
    throw new Error("The local JSXGraph library could not be loaded.");
  angle = clamp(Number(angle), 10, 170);
  tolerance = clamp(Number(tolerance), 0, 5);
  const life = scope(root),
    id = uid("protractor");
  let state = { x: 7, y: 2.5, rotation: 0 },
    syncing = false;
  const initial = { x: 7, y: quadrilateral ? 0 : 2.5, rotation: 0 };
  state = { ...initial };
  const vertices = [[3, 10], [7, 10], [10, 7], [3, 5]];
  const targets = quadrilateral ? vertices.map((v, i) => {
    const a = vertices[(i + 3) % 4], b = vertices[(i + 1) % 4];
    const u = [a[0] - v[0], a[1] - v[1]], w = [b[0] - v[0], b[1] - v[1]];
    return Math.round(Math.atan2(Math.abs(u[0]*w[1]-u[1]*w[0]), u[0]*w[0]+u[1]*w[1])*180/Math.PI);
  }) : [angle];
  root.innerHTML = `<p><strong>Your challenge:</strong> Measure the smaller angle at V. Give your answer to the nearest degree.</p><p class="instructions">Drag the center cross onto V. Drag the round handle to align the baseline with one ray, then read the other ray from zero. The sliders provide the same movement with a keyboard. The inner scale reads from the right; the outer scale reads from the left. Small ticks mark 1°; on narrow screens, numbers are shown every 20°.</p><div id="${id}" class="protractor-board" role="img" aria-label="An angle and a movable protractor. Use the labeled position and rotation sliders as a keyboard alternative."></div><div class="instrument-controls"><label>Horizontal position <input data-x aria-label="Protractor horizontal position" type="range" min="1" max="11" step="0.1" value="7"></label><label>Vertical position <input data-y aria-label="Protractor vertical position" type="range" min="0" max="5" step="0.1" value="2.5"></label><label>Rotation <input data-rotation aria-label="Protractor rotation" type="range" min="-180" max="180" step="1" value="0"><output>0°</output></label></div><form class="controls"><label>Angle in degrees <input type="number" min="0" max="180" step="1" required aria-label="Angle in degrees"></label><button class="primary">Check measurement</button><button type="button" data-reset>Reset</button></form><p class="feedback" role="status"></p>`;
  if (quadrilateral) {
    root.querySelector('p').innerHTML = '<strong>Your challenge:</strong> Measure all four interior angles of quadrilateral ABCD, to the nearest degree.';
    root.querySelector('form label').outerHTML = targets.map((_, i) => `<label>Angle ${'ABCD'[i]} <input type="number" min="0" max="180" step="1" required aria-label="Angle ${'ABCD'[i]} in degrees"></label>`).join('');
    root.querySelector('.protractor-board').setAttribute('aria-label', 'Quadrilateral ABCD and a movable protractor. Position and rotation sliders provide keyboard controls.');
  }
  root.querySelector('.instructions').textContent = 'Drag anywhere inside the protractor to move its center cross onto a vertex. Drag the round handle to rotate the baseline onto one side. Read the other side using the scale that starts at zero. The sliders provide keyboard controls. Small ticks mark 1\u00b0; on narrow screens, numbers are shown every 20\u00b0.';
  const yMax = quadrilateral ? 11 : 5;
  root.querySelector('[data-y]').max = yMax;
  const board = JXG.JSXGraph.initBoard(id, {
    boundingbox: quadrilateral ? [-2, 13, 14, -3] : [-2, 9, 14, -3],
    axis: false,
    resize: { enabled: false },
    showCopyright: false,
    showNavigation: false,
    keepaspectratio: true,
    pan: { enabled: false },
    zoom: { enabled: false },
    keyboard: { enabled: false },
  });
  const fixed = { fixed: true, highlight: false };
  const rad = (d) => (d * Math.PI) / 180;
  function xy(r, d) {
    return [
      state.x + r * Math.cos(rad(d + state.rotation)),
      state.y + r * Math.sin(rad(d + state.rotation)),
    ];
  }
  const vertex = [5, 2],
    base = 20;
  if (quadrilateral) {
    const points = vertices.map((v, i) => board.create('point', v, { ...fixed, name: 'ABCD'[i], size: 2, fillColor: '#263e33', strokeColor: '#263e33' }));
    board.create('polygon', points, { ...fixed, fillOpacity: 0, borders: { ...fixed, strokeColor: '#263e33', strokeWidth: 2 } });
  } else {
  board.create("point", vertex, {
    ...fixed,
    name: "V",
    size: 3,
    fillColor: "#263e33",
    strokeColor: "#263e33",
    label: { offset: [-18, -18] },
  });
  for (const a of [base, base + angle])
    board.create(
      "segment",
      [
        vertex,
        [vertex[0] + 5 * Math.cos(rad(a)), vertex[1] + 5 * Math.sin(rad(a))],
      ],
      { ...fixed, strokeColor: "#a64e32", strokeWidth: 3 },
    );
  }
  // Build the instrument once. Dragging changes only its parent transform;
  // JSXGraph retains the static question and two interactive control points.
  const container = root.querySelector('.protractor-board');
  container.style.position = 'relative';
  const overlay = svgElement('svg', { 'aria-hidden': 'true', 'data-protractor-scale': '' });
  Object.assign(overlay.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden' });
  const instrument = svgElement('g');
  overlay.append(instrument);
  container.append(overlay);
  instrument.append(svgElement('path', {
    d: 'M -400 0 A 400 400 0 0 1 400 0 Z',
    fill: 'none', stroke: '#256454', 'stroke-width': 7,
  }));
  const extraLabels = [];
  const tickPaths = ['', '', ''];
  const polar = (r, d) => [r * Math.cos(rad(d)), -r * Math.sin(rad(d))];
  for (let d = 0; d <= 180; d++) {
    const kind = d % 10 === 0 ? 2 : d % 5 === 0 ? 1 : 0;
    const inner = kind === 2 ? 365 : kind === 1 ? 378 : 388;
    tickPaths[kind] += `M ${polar(inner, d).join(' ')} L ${polar(400, d).join(' ')} `;
    if (d % 10 === 0) for (const [r, value, color] of [[335, d, '#214b3b'], [430, 180-d, '#52635c']]) {
      const [x, y] = polar(r, d);
      const label = svgElement('text', { x, y, fill: color, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
      label.textContent = value;
      instrument.append(label);
      if (d % 20 !== 0) extraLabels.push(label);
    }
  }
  tickPaths.forEach((d, i) => instrument.append(svgElement('path', {
    d, fill: 'none', stroke: '#54776a', 'stroke-width': i === 2 ? 5 : 2.5,
  })));
  function drawInstrument() {
    const x = board.origin.scrCoords[1] + state.x * board.unitX;
    const y = board.origin.scrCoords[2] - state.y * board.unitY;
    instrument.setAttribute('transform', `translate(${x} ${y}) scale(${board.unitX / 100} ${board.unitY / 100}) rotate(${-state.rotation})`);
  }
  function resizeInstrument() {
    instrument.setAttribute('font-size', 1100 / board.unitX);
    extraLabels.forEach(label => label.style.display = container.clientWidth > 450 ? '' : 'none');
    drawInstrument();
  }
  const center = board.create("point", [state.x, state.y], {
    name: "",
    face: "+",
    size: 8,
    strokeWidth: 3,
    strokeColor: "#256454",
    highlightStrokeColor: "#a64e32",
    showInfobox: false,
  });
  const handle = board.create("point", xy(4, 0), {
    name: "",
    size: 7,
    fillColor: "#fff",
    strokeColor: "#256454",
    strokeWidth: 2,
    showInfobox: false,
  });
  const controls = Object.fromEntries(['x', 'y', 'rotation'].map(key => [key, root.querySelector(`[data-${key}]`)]));
  const rotationOutput = root.querySelector('output');
  let frame = null;
  function scheduleSync() {
    if (frame === null) frame = requestAnimationFrame(() => { frame = null; sync(); });
  }
  function sync() {
    if (frame !== null) { cancelAnimationFrame(frame); frame = null; }
    if (syncing) return;
    syncing = true;
    center.setPosition(JXG.COORDS_BY_USER, [state.x, state.y]);
    handle.setPosition(JXG.COORDS_BY_USER, xy(4, 0));
    for (const key of ["x", "y", "rotation"])
      controls[key].value = state[key];
    rotationOutput.textContent = `${Math.round(state.rotation)}°`;
    board.update();
    drawInstrument();
    syncing = false;
  }
  center.on("drag", () => {
    state.x = clamp(center.X(), 1, 11);
    state.y = clamp(center.Y(), 0, yMax);
    sync();
  });
  handle.on("drag", () => {
    state.rotation =
      (Math.atan2(handle.Y() - state.y, handle.X() - state.x) * 180) / Math.PI;
    sync();
  });
  for (const key of ["x", "y", "rotation"])
    life.on(root.querySelector(`[data-${key}]`), "input", (e) => {
      state[key] = Number(e.target.value);
      sync();
    });
  const feedback = root.querySelector(".feedback"),
    answer = root.querySelector("input[type=number]");
  life.on(root.querySelector("form"), "submit", (e) => {
    e.preventDefault();
    if (quadrilateral) {
      const inputs = [...root.querySelectorAll('input[type=number]')];
      const misses = inputs.flatMap((input, i) => Math.abs(Number(input.value)-targets[i]) > tolerance ? ['ABCD'[i]] : []);
      feedback.textContent = misses.length ? `Recheck angle${misses.length > 1 ? 's' : ''} ${misses.join(', ')}. Place the cross exactly on the vertex and start reading from zero on the aligned side.` : `Good measurements. All four angles are within ${tolerance}\u00b0 of the nearest-degree measurements.`;
      return;
    }
    const n = Number(answer.value);
    feedback.textContent =
      Math.abs(n - angle) <= tolerance
        ? `Good measurement. The angle is ${angle}°. A difference of up to ${tolerance}° is accepted for reading the scale.`
        : Math.abs(n - (180 - angle)) <= tolerance
          ? "Check which scale starts at zero on your aligned ray. The other scale measures the supplementary angle."
          : "Try aligning the center cross with V and the zero line with one ray. Read where the second ray crosses the scale.";
  });
  function reset() {
    state = { ...initial };
    root.querySelectorAll("input[type=number]").forEach(input => input.value = "");
    feedback.textContent = "";
    sync();
  }
  life.on(root.querySelector("[data-reset]"), "click", reset);
  // Capture body gestures before JSXGraph handles points; the round handle and
  // center retain their existing point-drag behavior.
  const gestures = new AbortController();
  let drag = null;
  function userPoint(e) {
    const rect = container.getBoundingClientRect();
    return [(e.clientX-rect.left-board.origin.scrCoords[1])/board.unitX,
      (board.origin.scrCoords[2]-e.clientY+rect.top)/board.unitY];
  }
  container.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag) return;
    const p = userPoint(e), dx = p[0]-state.x, dy = p[1]-state.y;
    const r = rad(state.rotation), localY = -dx*Math.sin(r)+dy*Math.cos(r);
    const h = xy(4, 0), near = (q) => Math.hypot((p[0]-q[0])*board.unitX, (p[1]-q[1])*board.unitY) < 18;
    if (near(h) || near([state.x, state.y]) || localY < 0 || Math.hypot(dx,dy) > 4) return;
    e.preventDefault(); e.stopImmediatePropagation();
    drag = { id: e.pointerId, p, x: state.x, y: state.y };
    container.setPointerCapture(e.pointerId);
  }, { capture: true, signal: gestures.signal });
  container.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const p = userPoint(e);
    state.x = clamp(drag.x+p[0]-drag.p[0], 1, 11);
    state.y = clamp(drag.y+p[1]-drag.p[1], 0, yMax);
    scheduleSync();
  }, { capture: true, signal: gestures.signal });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    container.addEventListener(event, e => {
      if (!drag || drag.id !== e.pointerId) return;
      drag = null;
      sync();
      if (container.hasPointerCapture(e.pointerId)) container.releasePointerCapture(e.pointerId);
    }, { signal: gestures.signal });
  const resize = new ResizeObserver(() => {
    const height = window.innerWidth <= 650 ? 340 : 420;
    if (container.clientWidth) board.resizeContainer(container.clientWidth, height, true);
    resizeInstrument();
  });
  resize.observe(container);
  resizeInstrument();
  sync();
  return {
    reset,
    getState: () => ({ ...state }),
    destroy: () => {
      if (frame !== null) cancelAnimationFrame(frame);
      gestures.abort();
      resize.disconnect();
      JXG.JSXGraph.freeBoard(board);
      life.destroy();
    },
  };
}
